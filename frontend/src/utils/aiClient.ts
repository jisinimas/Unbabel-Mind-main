type GenerateTextOptions = {
  task?: string;
  responseFormat?: 'text' | 'json';
  systemPrompt?: string;
  maxTokens?: number;
  temperature?: number;
  timeoutMs?: number;
};

export const getStoredAuthToken = () =>
  typeof window !== 'undefined' ? window.localStorage.getItem('token') : null;

const DEFAULT_AI_TIMEOUT_MS = 30000;

export const generateAiText = async (
  prompt: string,
  options: GenerateTextOptions = {}
) => {
  const token = getStoredAuthToken();
  if (!token) throw new Error('No authentication token');

  const timeoutMs =
    typeof options.timeoutMs === 'number' && Number.isFinite(options.timeoutMs)
      ? Math.max(5000, Math.min(options.timeoutMs, 60000))
      : DEFAULT_AI_TIMEOUT_MS;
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
        maxTokens: options.maxTokens,
        temperature: options.temperature,
        timeoutMs
      })
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new Error('AI request timed out');
    }
    throw error;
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
