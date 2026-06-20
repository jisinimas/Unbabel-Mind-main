const fallbackBackendUrl = 'http://localhost:3001';

const isLoopbackHost = (hostname: string) =>
  hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]' || hostname === '::1';

const makeBrowserReachableUrl = (value: string, fallback: string) => {
  try {
    const url = new URL(value);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return fallback;

    if (typeof window !== 'undefined') {
      const browserHost = window.location.hostname || 'localhost';
      const shouldUseBrowserHost = url.hostname === 'backend' || (isLoopbackHost(url.hostname) && !isLoopbackHost(browserHost));

      if (shouldUseBrowserHost) {
        url.hostname = browserHost;
      }
    }

    return url.toString();
  } catch {
    return fallback;
  }
};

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

export const getBackendUrl = () => {
  const configuredUrl = process.env.NEXT_PUBLIC_API_URL || `${fallbackBackendUrl}/api`;
  return normalizeBackendUrl(makeBrowserReachableUrl(configuredUrl, fallbackBackendUrl));
};

export const getApiUrl = () => `${getBackendUrl()}/api`;
