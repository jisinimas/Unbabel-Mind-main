export const toErrorMessage = (error: unknown, fallback = 'Unknown error') => {
  if (error instanceof Error && error.message.trim()) return error.message.trim();
  if (typeof error === 'string' && error.trim()) return error.trim();

  if (typeof Event !== 'undefined' && error instanceof Event) {
    const target = error.target as Partial<EventTarget> & {
      src?: string;
      href?: string;
      currentSrc?: string;
      error?: { message?: string };
    } | null;
    const source = target?.currentSrc || target?.src || target?.href || '';
    const detail = target?.error?.message || error.type || '';
    return [detail, source].filter(Boolean).join(': ') || fallback;
  }

  try {
    const serialized = JSON.stringify(error);
    if (serialized && serialized !== '{}') return serialized;
  } catch {
    // Fall back below.
  }

  return fallback;
};
