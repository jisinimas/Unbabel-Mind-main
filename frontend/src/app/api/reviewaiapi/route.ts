import { NextRequest, NextResponse } from 'next/server';
import { getBackendUrl } from '@/utils/config';

const getBackendErrorMessage = async (response: Response) => {
  const errorText = await response.text();
  if (!errorText.trim()) return `AI backend request failed with HTTP ${response.status}`;

  try {
    const data = JSON.parse(errorText);
    if (typeof data?.error === 'string' && data.error.trim()) return data.error;
    if (typeof data?.message === 'string' && data.message.trim()) return data.message;
  } catch {
    // Fall back to a short plain-text error below.
  }

  return errorText.trim().slice(0, 300);
};

export async function POST(req: NextRequest) {
  try {
    const { prompt, systemPrompt, task, responseFormat, maxTokens, temperature, timeoutMs, outputProfile } =
      await req.json();
    
    if (!prompt) {
      return NextResponse.json({ error: 'Prompt is required' }, { status: 400 });
    }
    
    const authHeader = req.headers.get('authorization');
    if (!authHeader) {
      return NextResponse.json({ error: 'Authorization header required' }, { status: 401 });
    }
    
    const backendUrl = getBackendUrl();
    const proxyTimeoutMs =
      typeof timeoutMs === 'number' && Number.isFinite(timeoutMs)
        ? Math.max(10000, Math.min(timeoutMs + 5000, 90000))
        : 65000;
    const controller = new AbortController();
    const proxyTimeout = setTimeout(() => controller.abort(), proxyTimeoutMs);

    let response: Response;
    try {
      response = await fetch(`${backendUrl}/api/reviewaiapi`, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': authHeader
        },
        body: JSON.stringify({
          prompt,
          systemPrompt,
          task,
          responseFormat,
          maxTokens,
          temperature,
          timeoutMs,
          outputProfile
        })
      });
    } finally {
      clearTimeout(proxyTimeout);
    }
    
    if (!response.ok) {
      const errorMessage = await getBackendErrorMessage(response);
      console.warn('Backend AI request failed:', response.status, errorMessage);
      return NextResponse.json({ error: errorMessage }, { status: response.status });
    }
    
    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.warn('AI proxy request failed:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
