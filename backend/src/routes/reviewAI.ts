import { Router } from 'express';
import crypto from 'crypto';
import WebSocket from 'ws';
import { authenticateToken } from '../middleware/auth';
import { getAiTaskLimits, postProcessAiOutput, prepareAiPrompts } from '../utils/aiSpeed';

const router = Router();

type ChatMessage = {
  role: 'system' | 'user' | 'assistant';
  content: string;
};

type AiTaskSettings = {
  maxTokens: number;
  temperature: number;
  timeoutMs: number;
};

const clampNumber = (value: unknown, min: number, max: number, fallback: number) => {
  const numberValue = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numberValue)) return fallback;
  return Math.max(min, Math.min(max, numberValue));
};

const getTaskSettings = (
  task: unknown,
  responseFormat: unknown,
  requestedMaxTokens: unknown,
  requestedTemperature: unknown,
  requestedTimeoutMs: unknown
): AiTaskSettings => {
  const limits = getAiTaskLimits(task);
  const allowLargeJson = task === 'personalized-practice-generation' || task === 'ai-reading-drill-generation';
  const jsonCap = responseFormat === 'json' && !allowLargeJson ? Math.min(limits.maxTokens, 900) : limits.maxTokens;

  return {
    maxTokens: clampNumber(requestedMaxTokens, 64, jsonCap, limits.maxTokens),
    temperature: clampNumber(requestedTemperature, 0, 1, limits.temperature),
    timeoutMs: clampNumber(requestedTimeoutMs, 5000, 90000, limits.timeoutMs)
  };
};

const redactSecrets = (message: string, secrets: Array<string | undefined>) =>
  secrets.reduce<string>((safeMessage, secret) => {
    if (!secret) return safeMessage;
    return safeMessage.split(secret).join('[redacted]');
  }, message);

const getProviderErrorMessage = (responseText: string) => {
  if (!responseText.trim()) return 'AI service returned an empty error response';

  try {
    const data = JSON.parse(responseText);
    const message = data?.error?.message || data?.error || data?.message || data?.detail;
    if (typeof message === 'string' && message.trim()) return message.trim();
  } catch {
    // Fall back to the raw text below.
  }

  return responseText.trim().slice(0, 300);
};

const getClientErrorMessage = (error: unknown) => {
  if (!(error instanceof Error)) return 'AI service is temporarily unavailable';

  const cause = (error as Error & { cause?: unknown }).cause as { code?: unknown; message?: unknown } | undefined;
  const causeCode = typeof cause?.code === 'string' ? cause.code : '';
  const causeMessage = typeof cause?.message === 'string' ? cause.message : '';
  const combinedMessage = `${error.message} ${causeCode} ${causeMessage}`;

  if (/not configured/i.test(error.message)) return error.message;
  if (/timed out|headers timeout|UND_ERR_HEADERS_TIMEOUT/i.test(combinedMessage)) return 'AI service request timed out';
  if (/LLM API error|Xunfei API error|WebSocket/i.test(error.message)) return error.message;
  if (/Failed to parse/i.test(error.message)) return 'AI service returned an invalid response';

  return 'AI service is temporarily unavailable';
};

const getLlmConfig = () => {
  const provider = process.env.LLM_PROVIDER || 'openai-compatible';
  const apiKey = process.env.LLM_API_KEY || process.env.OPENAI_API_KEY;
  const baseUrl = (process.env.LLM_API_BASE_URL || process.env.OPENAI_API_BASE_URL || 'https://api.openai.com').replace(
    /\/$/,
    ''
  );
  const model = process.env.LLM_MODEL || process.env.OPENAI_MODEL || 'gpt-3.5-turbo';
  const maxTokens = Number(process.env.LLM_MAX_TOKENS || 1000);
  const resourceId = process.env.LLM_RESOURCE_ID || process.env.LLM_LORA_ID || '';
  const isXunfeiHttp = /xf-yun\.com/i.test(baseUrl);
  const jsonModeEnabled = process.env.LLM_JSON_MODE_ENABLED === 'true';
  const chatCompletionsUrl = /\/v\d+$/i.test(baseUrl)
    ? `${baseUrl}/chat/completions`
    : `${baseUrl}/v1/chat/completions`;

  return {
    provider,
    apiKey,
    chatCompletionsUrl,
    model,
    maxTokens: Number.isFinite(maxTokens) ? maxTokens : 1000,
    resourceId,
    isXunfeiHttp,
    jsonModeEnabled,
    xunfei: {
      appId: process.env.XUNFEI_APP_ID || '',
      apiKey: process.env.XUNFEI_API_KEY || '',
      apiSecret: process.env.XUNFEI_API_SECRET || '',
      wsUrl: process.env.XUNFEI_WS_URL || 'wss://maas-api.cn-huabei-1.xf-yun.com/v1.1/chat',
      uid: process.env.XUNFEI_UID || 'english-atlas',
      patchIds: (process.env.XUNFEI_PATCH_IDS || '')
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean)
    }
  };
};

const createXunfeiAuthorizedUrl = (wsUrl: string, apiKey: string, apiSecret: string) => {
  const parsedUrl = new URL(wsUrl);
  const date = new Date().toUTCString();
  const signatureOrigin = `host: ${parsedUrl.host}\ndate: ${date}\nGET ${parsedUrl.pathname} HTTP/1.1`;
  const signature = crypto.createHmac('sha256', apiSecret).update(signatureOrigin).digest('base64');
  const authorizationOrigin = `api_key="${apiKey}", algorithm="hmac-sha256", headers="host date request-line", signature="${signature}"`;

  parsedUrl.searchParams.set('authorization', Buffer.from(authorizationOrigin).toString('base64'));
  parsedUrl.searchParams.set('date', date);
  parsedUrl.searchParams.set('host', parsedUrl.host);

  return parsedUrl.toString();
};

const callXunfeiWebSocket = (
  config: ReturnType<typeof getLlmConfig>,
  messages: ChatMessage[],
  settings: AiTaskSettings
) =>
  new Promise<string>((resolve, reject) => {
    const { appId, apiKey, apiSecret, wsUrl, uid, patchIds } = config.xunfei;

    if (!appId || !apiKey || !apiSecret) {
      reject(new Error('Xunfei WebSocket credentials are not configured'));
      return;
    }

    const authorizedUrl = createXunfeiAuthorizedUrl(wsUrl, apiKey, apiSecret);
    const socket = new WebSocket(authorizedUrl);
    let generatedText = '';
    let settled = false;

    const finish = (error?: Error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      if (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING) {
        socket.close();
      }
      if (error) {
        reject(error);
        return;
      }
      resolve(generatedText.trim());
    };

    const timeout = setTimeout(() => {
      finish(new Error('Xunfei WebSocket request timed out'));
    }, settings.timeoutMs);

    socket.on('open', () => {
      socket.send(
        JSON.stringify({
          header: {
            app_id: appId,
            uid,
            ...(patchIds.length > 0 ? { patch_id: patchIds } : {})
          },
          parameter: {
            chat: {
              domain: config.model,
              temperature: settings.temperature,
              max_tokens: settings.maxTokens
            }
          },
          payload: {
            message: {
              text: messages
            }
          }
        })
      );
    });

    socket.on('message', (data) => {
      try {
        const parsed = JSON.parse(data.toString());
        const code = parsed.header?.code;

        if (typeof code === 'number' && code !== 0) {
          finish(new Error(parsed.header?.message || `Xunfei API error: ${code}`));
          return;
        }

        const chunks = parsed.payload?.choices?.text || [];
        for (const chunk of chunks) {
          generatedText += chunk.content || '';
        }

        if (parsed.header?.status === 2 || parsed.payload?.choices?.status === 2) {
          finish();
        }
      } catch (error) {
        finish(error instanceof Error ? error : new Error('Failed to parse Xunfei response'));
      }
    });

    socket.on('error', (error) => {
      finish(error);
    });

    socket.on('close', () => {
      if (!settled && generatedText) finish();
    });
  });

const callOpenAiCompatible = async (
  config: ReturnType<typeof getLlmConfig>,
  messages: ChatMessage[],
  settings: AiTaskSettings,
  responseFormat?: string
) => {
  if (!config.apiKey) {
    throw new Error('LLM API key not configured');
  }

  const headers: Record<string, string> = {
    Authorization: `Bearer ${config.apiKey}`,
    'Content-Type': 'application/json'
  };

  if (config.resourceId) {
    headers.lora_id = config.resourceId;
  }

  const requestBody: Record<string, unknown> = {
    model: config.model,
    messages,
    max_tokens: settings.maxTokens,
    temperature: settings.temperature
  };

  if (config.isXunfeiHttp) {
    requestBody.search_disable = true;
    requestBody.stream = false;
  }

  if (responseFormat === 'json' && config.jsonModeEnabled) {
    requestBody.response_format = { type: 'json_object' };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), settings.timeoutMs);

  let response: Response;
  try {
    response = await fetch(config.chatCompletionsUrl, {
      method: 'POST',
      headers,
      signal: controller.signal,
      body: JSON.stringify(requestBody)
    });
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('LLM API request timed out');
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }

  const responseText = await response.text();
  if (!response.ok) {
    const providerMessage = getProviderErrorMessage(responseText);
    throw new Error(redactSecrets(`LLM API error: ${response.status} ${providerMessage}`, [config.apiKey]));
  }

  let jsonData: any;
  try {
    jsonData = JSON.parse(responseText);
  } catch {
    throw new Error('Failed to parse LLM API response');
  }

  return jsonData.choices?.[0]?.message?.content || '';
};

router.post('/', authenticateToken, async (req, res) => {
  try {
    const { prompt, systemPrompt, task, responseFormat, maxTokens, temperature, timeoutMs, outputProfile } = req.body;

    if (!prompt) {
      res.status(400).json({ error: 'Prompt is required' });
      return;
    }

    const llmConfig = getLlmConfig();
    if (llmConfig.provider !== 'xunfei-ws' && !llmConfig.apiKey) {
      res.status(400).json({ error: 'LLM API key not configured' });
      return;
    }

    const prepared = prepareAiPrompts(
      task,
      typeof systemPrompt === 'string' && systemPrompt.trim()
        ? systemPrompt.trim()
        : 'You are an English learning assistant. Keep feedback accurate, exam-aligned, safe, and actionable.',
      prompt
    );

    const messages: ChatMessage[] = [
      {
        role: 'system',
        content: prepared.systemPrompt
      },
      { role: 'user', content: prepared.userPrompt }
    ];
    const settings = getTaskSettings(task, responseFormat, maxTokens, temperature, timeoutMs);
    const rawText =
      llmConfig.provider === 'xunfei-ws'
        ? await callXunfeiWebSocket(llmConfig, messages, settings)
        : await callOpenAiCompatible(llmConfig, messages, settings, responseFormat);
    const generatedText = postProcessAiOutput(
      task,
      rawText,
      typeof outputProfile === 'string' ? outputProfile : undefined
    );

    res.json({
      generated_text: generatedText || 'No response from AI',
      model: llmConfig.model,
      task: task || 'general',
      usage_hint: {
        maxTokens: settings.maxTokens,
        temperature: settings.temperature
      }
    });
  } catch (error) {
    console.error('Review AI error:', error);
    const message = getClientErrorMessage(error);
    const status = /not configured/i.test(message) ? 400 : 502;
    res.status(status).json({ error: message });
  }
});

export default router;
