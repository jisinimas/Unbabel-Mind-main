import { NextRequest, NextResponse } from 'next/server';
import { proxyBackendJson } from '@/utils/apiProxy';

export async function POST(req: NextRequest) {
  try {
    const data = await req.json();
    return proxyBackendJson('/api/answers/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
  } catch {
    return NextResponse.json({ message: 'Network error' }, { status: 500 });
  }
} 
