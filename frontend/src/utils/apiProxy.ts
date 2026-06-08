import { NextResponse } from 'next/server';
import { getBackendUrl } from '@/utils/config';

const NUMERIC_PATH_PARAM_PATTERN = /^\d+$/;

export const validateNumericPathParams = (params: Record<string, string>) =>
  Object.entries(params).every(([, value]) => NUMERIC_PATH_PARAM_PATTERN.test(value));

const readJsonOrMessage = async (response: Response) => {
  const text = await response.text();
  if (!text.trim()) return { message: response.ok ? 'OK' : 'Backend error' };

  try {
    return JSON.parse(text);
  } catch {
    return { message: text.slice(0, 300) };
  }
};

export const forwardJsonResponse = async (response: Response) => {
  const data = await readJsonOrMessage(response);
  return NextResponse.json(data, { status: response.status });
};

export const proxyBackendJson = async (path: string, init: RequestInit = {}) => {
  if (!path.startsWith('/api/')) {
    return NextResponse.json({ message: 'Invalid backend path' }, { status: 400 });
  }

  const response = await fetch(`${getBackendUrl()}${path}`, init);
  return forwardJsonResponse(response);
};
