const fallbackBackendUrl = 'http://localhost:3001';

const normalizeBackendUrl = (value: string) => {
  try {
    const url = new URL(value);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return fallbackBackendUrl;
    url.pathname = url.pathname.replace(/\/api\/?$/, '');
    return url.toString().replace(/\/$/, '');
  } catch {
    return fallbackBackendUrl;
  }
};

export const getBackendUrl = () =>
  normalizeBackendUrl(
    typeof window !== 'undefined'
      ? fallbackBackendUrl
      : process.env.NEXT_PUBLIC_API_URL || `${fallbackBackendUrl}/api`
  );
