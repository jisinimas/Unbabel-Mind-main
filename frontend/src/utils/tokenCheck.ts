export type AiAvailabilityResult = {
  available: boolean;
  reasonZh?: string;
  reasonEn?: string;
  status?: number;
};

export const checkAiAvailability = async (): Promise<AiAvailabilityResult> => {
  try {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (!token) {
      return {
        available: false,
        reasonZh: '当前未检测到登录凭证，请重新登录后再使用 AI 生成。',
        reasonEn: 'No login token was found. Please sign in again before using AI generation.'
      };
    }

    const headers: Record<string, string> = {};
    headers['Authorization'] = `Bearer ${token}`;

    const response = await fetch('/api/profile/configs', { headers });

    if (response.status === 401 || response.status === 403) {
      return {
        available: false,
        status: response.status,
        reasonZh: '登录状态已失效，请重新登录后再使用 AI 生成。',
        reasonEn: 'Your session has expired. Please sign in again before using AI generation.'
      };
    }

    if (!response.ok) {
      return {
        available: false,
        status: response.status,
        reasonZh: `后端 AI 配置检测失败（HTTP ${response.status}）。`,
        reasonEn: `AI configuration check failed with HTTP ${response.status}.`
      };
    }

    const data = await response.json();
    if (!data.tokenConfigured && (!data.openaiToken || data.openaiToken.length === 0)) {
      return {
        available: false,
        reasonZh: '后端未检测到可用 AI 密钥或讯飞 MaaS 配置。',
        reasonEn: 'No usable AI key or Xunfei MaaS configuration was detected on the backend.'
      };
    }
  } catch {
    return {
      available: false,
      reasonZh: '无法连接后端 AI 配置接口，请确认后端服务正在运行。',
      reasonEn: 'Cannot reach the backend AI configuration endpoint. Please make sure the backend is running.'
    };
  }

  return { available: true };
};

export const checkTokenAndWarn = async () => {
  const result = await checkAiAvailability();
  return result.available;
};
