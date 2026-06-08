const dotenv = require('dotenv');
const crypto = require('crypto');
const WebSocket = require('ws');

dotenv.config({ path: process.env.ENV_FILE || '.env', quiet: true });

const provider = process.env.LLM_PROVIDER || 'openai-compatible';
const apiKey = process.env.LLM_API_KEY || process.env.OPENAI_API_KEY;
const baseUrl = (process.env.LLM_API_BASE_URL || process.env.OPENAI_API_BASE_URL || '').replace(/\/$/, '');
const model = process.env.LLM_MODEL || process.env.OPENAI_MODEL || 'gpt-3.5-turbo';
const maxTokens = Number(process.env.LLM_MAX_TOKENS || 80);
const resourceId = process.env.LLM_RESOURCE_ID || process.env.LLM_LORA_ID || '';

const createXunfeiAuthorizedUrl = (wsUrl, wsApiKey, apiSecret) => {
  const parsedUrl = new URL(wsUrl);
  const date = new Date().toUTCString();
  const signatureOrigin = `host: ${parsedUrl.host}\ndate: ${date}\nGET ${parsedUrl.pathname} HTTP/1.1`;
  const signature = crypto
    .createHmac('sha256', apiSecret)
    .update(signatureOrigin)
    .digest('base64');
  const authorizationOrigin =
    `api_key="${wsApiKey}", algorithm="hmac-sha256", headers="host date request-line", signature="${signature}"`;

  parsedUrl.searchParams.set('authorization', Buffer.from(authorizationOrigin).toString('base64'));
  parsedUrl.searchParams.set('date', date);
  parsedUrl.searchParams.set('host', parsedUrl.host);

  return parsedUrl.toString();
};

const testXunfeiWebSocket = () =>
  new Promise((resolve, reject) => {
    const appId = process.env.XUNFEI_APP_ID;
    const wsApiKey = process.env.XUNFEI_API_KEY;
    const apiSecret = process.env.XUNFEI_API_SECRET;
    const wsUrl = process.env.XUNFEI_WS_URL || 'wss://maas-api.cn-huabei-1.xf-yun.com/v1.1/chat';
    const uid = process.env.XUNFEI_UID || 'english-atlas';
    const patchIds = (process.env.XUNFEI_PATCH_IDS || '')
      .split(',')
      .map(item => item.trim())
      .filter(Boolean);

    if (!appId || !wsApiKey || !apiSecret) {
      reject(new Error('XUNFEI_APP_ID, XUNFEI_API_KEY, and XUNFEI_API_SECRET are required'));
      return;
    }

    const socket = new WebSocket(createXunfeiAuthorizedUrl(wsUrl, wsApiKey, apiSecret));
    let output = '';
    let settled = false;

    const finish = error => {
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
      resolve({ url: wsUrl, output: output.trim() });
    };

    const timeout = setTimeout(() => finish(new Error('Xunfei WebSocket request timed out')), 45000);

    socket.on('open', () => {
      socket.send(JSON.stringify({
        header: {
          app_id: appId,
          uid,
          ...(patchIds.length > 0 ? { patch_id: patchIds } : {})
        },
        parameter: {
          chat: {
            domain: model,
            temperature: 0.2,
            max_tokens: Number.isFinite(maxTokens) ? Math.min(maxTokens, 120) : 80
          }
        },
        payload: {
          message: {
            text: [
              { role: 'system', content: '你是一个接口连通性测试助手。' },
              { role: 'user', content: '请只用一句中文回复：接口测试成功。' }
            ]
          }
        }
      }));
    });

    socket.on('message', data => {
      try {
        const parsed = JSON.parse(data.toString());
        const code = parsed.header?.code;

        if (typeof code === 'number' && code !== 0) {
          finish(new Error(parsed.header?.message || `Xunfei API error: ${code}`));
          return;
        }

        const chunks = parsed.payload?.choices?.text || [];
        for (const chunk of chunks) {
          output += chunk.content || '';
        }

        if (parsed.header?.status === 2 || parsed.payload?.choices?.status === 2) {
          finish();
        }
      } catch (error) {
        finish(error);
      }
    });

    socket.on('error', error => finish(error));
    socket.on('close', () => {
      if (!settled && output) finish();
    });
  });

if (provider !== 'xunfei-ws' && (!apiKey || !baseUrl)) {
  console.error(JSON.stringify({ ok: false, error: 'LLM_API_KEY and LLM_API_BASE_URL are required' }, null, 2));
  process.exit(1);
}

const url = /\/v\d+$/i.test(baseUrl)
  ? `${baseUrl}/chat/completions`
  : `${baseUrl}/v1/chat/completions`;

const headers = {
  Authorization: `Bearer ${apiKey}`,
  'Content-Type': 'application/json'
};

if (resourceId) {
  headers.lora_id = resourceId;
}

const body = {
  model,
  messages: [
    { role: 'system', content: '你是一个接口连通性测试助手。' },
    { role: 'user', content: '请只用一句中文回复：接口测试成功。' }
  ],
  max_tokens: Number.isFinite(maxTokens) ? Math.min(maxTokens, 120) : 80,
  temperature: 0.2
};

(async () => {
  if (provider === 'xunfei-ws') {
    const result = await testXunfeiWebSocket();
    console.log(JSON.stringify({
      ok: true,
      provider,
      url: result.url,
      model,
      output: result.output
    }, null, 2));
    return;
  }

  const response = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(body)
  });

  const responseText = await response.text();

  if (!response.ok) {
    console.error(JSON.stringify({
      ok: false,
      status: response.status,
      url,
      model,
      error: responseText.slice(0, 300)
    }, null, 2));
    process.exit(1);
  }

  const data = JSON.parse(responseText);
  console.log(JSON.stringify({
    ok: true,
    status: response.status,
    url,
    model,
    output: data.choices?.[0]?.message?.content || ''
  }, null, 2));
})().catch(error => {
  console.error(JSON.stringify({ ok: false, error: error.message }, null, 2));
  process.exit(1);
});
