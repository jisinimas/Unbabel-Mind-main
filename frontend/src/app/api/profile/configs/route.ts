import { NextRequest, NextResponse } from 'next/server';
import { proxyBackendJson } from '@/utils/apiProxy';

export async function GET(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization') || '';

    return proxyBackendJson('/api/profile/configs', {
      method: 'GET',
      headers: authHeader ? { Authorization: authHeader } : {},
    });
  } catch (error) {
    console.warn('Profile config proxy failed:', error);
    return NextResponse.json({ error: 'Failed to load configurations' }, { status: 500 });
  }
}
