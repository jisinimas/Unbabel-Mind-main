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

const normalizeEssayBlock = (value: string) =>
  value
    .replace(/[“”"]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

const cleanCompositionOutput = (value: string) => {
  const seen = new Set<string>();
  return value
    .replace(/[#*`>|]/g, '')
    .split('\n')
    .filter(line => {
      const trimmed = line.trim().replace(/^[-*]\s*/, '');
      if (!trimmed) return true;
      if (/^#{1,6}\s*/.test(trimmed)) return false;
      if (
        /^(yes|sure|certainly|of course|here'?s|here is|this question is related|下面|以下|当然|好的)[\s!！,，:：]/i.test(
          trimmed
        )
      ) {
        return false;
      }
      if (/^(yes,?\s*)?this is related to english learning/i.test(trimmed)) return false;
      if (
        /^(title|word count|words|english version|english|study action|english learning focus|learning focus|sample essay|essay sample|recent cet|latest cet|字数|词数|标题|英文版|学习建议|范文|作文)\s*[:：]/i.test(
          trimmed
        )
      ) {
        return false;
      }
      if (/^(let me know|if you need|hope this helps|would you like|feel free to ask)/i.test(trimmed)) return false;
      if (/^(如需|如果你还需要|希望这能|你还可以继续问)/i.test(trimmed)) return false;
      return true;
    })
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .split(/\n{2,}/)
    .map(block => block.trim())
    .filter(block => {
      if (!block) return false;
      const normalized = normalizeEssayBlock(block);
      if (seen.has(normalized)) return false;
      seen.add(normalized);
      return true;
    })
    .join('\n\n')
    .trim();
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
    if (task === 'global-english-assistant' && outputProfile === 'composition') {
      const generatedText =
        typeof data?.generated_text === 'string'
          ? data.generated_text
          : typeof data?.text === 'string'
            ? data.text
            : '';
      const cleaned = cleanCompositionOutput(generatedText);
      data.generated_text = cleaned || generatedText;
      data.text = data.generated_text;
    }
    return NextResponse.json(data);
  } catch (error) {
    console.warn('AI proxy request failed:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
