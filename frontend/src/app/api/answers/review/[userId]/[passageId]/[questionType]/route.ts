import { NextRequest, NextResponse } from 'next/server';
import { proxyBackendJson, validateNumericPathParams } from '@/utils/apiProxy';

export async function GET(
  req: NextRequest, 
  { params }: { params: Promise<{ userId: string; passageId: string; questionType: string }> }
) {
  try {
    const paramsData = await params;
    if (!validateNumericPathParams(paramsData)) {
      return NextResponse.json({ message: 'Invalid review query' }, { status: 400 });
    }

    return proxyBackendJson(
      `/api/answers/review/${paramsData.userId}/${paramsData.passageId}/${paramsData.questionType}`,
      { method: 'GET' }
    );
  } catch {
    return NextResponse.json({ message: 'Network error' }, { status: 500 });
  }
}
