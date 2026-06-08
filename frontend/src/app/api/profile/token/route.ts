import { NextRequest, NextResponse } from 'next/server';
import { proxyBackendJson } from '@/utils/apiProxy';

const validateOpenAIToken = (token: string): { valid: boolean; error?: string } => {
  if (!token) return { valid: false, error: 'Token is required' };
  if (token.length < 20) return { valid: false, error: 'Token is too short' };
  if (token.length > 200) return { valid: false, error: 'Token is too long' };
  return { valid: true };
};

export async function POST(req: NextRequest) {
  try {
    const { openaiToken } = await req.json();
    const validation = validateOpenAIToken(openaiToken);

    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const authHeader = req.headers.get('authorization') || '';

    return proxyBackendJson('/api/profile/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(authHeader ? { Authorization: authHeader } : {}),
      },
      body: JSON.stringify({ openaiToken }),
    });
  } catch (error) {
    console.warn('AI token proxy failed:', error);
    return NextResponse.json({ error: 'Failed to save AI token' }, { status: 500 });
  }
}
