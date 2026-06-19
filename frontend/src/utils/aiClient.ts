import { getAiTaskDefaults } from '@/utils/aiTaskDefaults';

type GenerateTextOptions = {
  task?: string;
  responseFormat?: 'text' | 'json';
  systemPrompt?: string;
  maxTokens?: number;
  temperature?: number;
  timeoutMs?: number;
  /** 阅读追问输出档位：`translation` 保留完整译文 */
  outputProfile?: 'short' | 'translation' | 'composition';
};

const normalizeClientError = (error: unknown, fallbackMessage: string) => {
  if (error instanceof Error) {
    return error.message === '[object Event]' ? new Error(fallbackMessage) : error;
  }

  if (
    error &&
    typeof error === 'object' &&
    (Object.prototype.toString.call(error) === '[object Event]' || 'type' in error)
  ) {
    const type = 'type' in error && typeof error.type === 'string' ? error.type : 'browser event';
    return new Error(`${fallbackMessage}: ${type}`);
  }

  return new Error(typeof error === 'string' ? error : fallbackMessage);
};

export const getStoredAuthToken = () =>
  typeof window !== 'undefined' ? window.localStorage.getItem('token') : null;

export const generateAiText = async (
  prompt: string,
  options: GenerateTextOptions = {}
) => {
  const token = getStoredAuthToken();
  if (!token) throw new Error('No authentication token');

  const taskDefaults = getAiTaskDefaults(options.task);
  const maxTokens = options.maxTokens ?? taskDefaults.maxTokens;
  const temperature = options.temperature ?? taskDefaults.temperature;
  const timeoutMs =
    typeof options.timeoutMs === 'number' && Number.isFinite(options.timeoutMs)
      ? Math.max(5000, Math.min(options.timeoutMs, 90000))
      : taskDefaults.timeoutMs;
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), timeoutMs);

  let response: Response;
  try {
    response = await fetch('/api/reviewaiapi', {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        prompt,
        systemPrompt: options.systemPrompt,
        task: options.task,
        responseFormat: options.responseFormat ?? 'text',
        maxTokens,
        temperature,
        timeoutMs,
        outputProfile: options.outputProfile
      })
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new Error('AI request timed out');
    }
    throw normalizeClientError(error, 'AI request failed before reaching the server');
  } finally {
    window.clearTimeout(timeout);
  }

  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new Error(data?.error || `AI request failed with HTTP ${response.status}`);
  }

  const data = await response.json();
  return String(data.generated_text || data.text || '');
};
