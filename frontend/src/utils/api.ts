import type { User, AuthResponse, Passage, AnswerSubmission, SubmissionResult, Progress } from '@/types';

const fallbackApiUrl = 'http://localhost:3001/api';

const normalizeApiUrl = (url: string) => {
  try {
    const parsedUrl = new URL(url);
    if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
      return fallbackApiUrl;
    }

    return parsedUrl.toString().replace(/\/$/, '');
  } catch {
    return fallbackApiUrl;
  }
};

const getBaseURL = () => {
  const configuredUrl = process.env.NEXT_PUBLIC_API_URL || fallbackApiUrl;

  if (typeof window === 'undefined') {
    return normalizeApiUrl(configuredUrl);
  }

  try {
    const browserUrl = new URL(configuredUrl);
    if (browserUrl.protocol !== 'http:' && browserUrl.protocol !== 'https:') {
      return fallbackApiUrl;
    }

    if (browserUrl.hostname === 'backend') {
      browserUrl.hostname = window.location.hostname || 'localhost';
    }
    return normalizeApiUrl(browserUrl.toString());
  } catch {
    return fallbackApiUrl;
  }
};

const getAuthHeaders = () => {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export const apiClient = {
  async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const baseURL = getBaseURL();
    if (!baseURL) {
      throw new Error('API base URL not configured');
    }
    if (!endpoint.startsWith('/')) {
      throw new Error('API endpoint must start with /');
    }
    
    const url = `${baseURL}${endpoint}`;
    const authHeaders = getAuthHeaders();
    const config: RequestInit = {
      headers: {
        'Content-Type': 'application/json',
        ...(authHeaders as Record<string, string>),
        ...(options.headers as Record<string, string>)
      },
      ...options
    };
    
    try {
      const response = await fetch(url, config);
      if (!response.ok) {
        const error = await response.json().catch(() => ({ message: 'Network error' }));
        throw new Error(error.error || error.message || `HTTP ${response.status}`);
      }
      if (response.status === 204) {
        return undefined as T;
      }
      return response.json();
    } catch (fetchError) {
      if (fetchError instanceof TypeError && fetchError.message.includes('fetch')) {
        throw new Error('Cannot connect to backend service. Please check that the backend is running on port 3001.');
      }
      throw fetchError;
    }
  },
  
  get: <T>(endpoint: string) => apiClient.request<T>(endpoint),
  post: <T>(endpoint: string, data: unknown) => apiClient.request<T>(endpoint, { method: 'POST', body: JSON.stringify(data) }),
  put: <T>(endpoint: string, data: unknown) => apiClient.request<T>(endpoint, { method: 'PUT', body: JSON.stringify(data) }),
  delete: <T>(endpoint: string) => apiClient.request<T>(endpoint, { method: 'DELETE' })
};

export const authAPI = {
  login: (email: string, password: string) => apiClient.post<AuthResponse>('/auth/login', { email, password }),
  register: (data: { firstName: string; lastName: string; email: string; password: string }) => 
    apiClient.post<AuthResponse>('/auth/register', data),
  logout: () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('token');
    }
  },
  getProfile: () => apiClient.get<User>('/auth/profile'),
  updateProfile: (data: { firstName: string; lastName: string; email: string }) => 
    apiClient.put<User>('/auth/profile', data)
};

export const passageAPI = {
  getAll: () => apiClient.get<Passage[]>('/passages'),
  getById: (id: string) => apiClient.get<Passage>(`/passages/${id}`),
  submitAnswer: (id: string, answer: AnswerSubmission) => 
    apiClient.post<SubmissionResult>(`/passages/${id}/submit`, answer),
  getProgress: () => apiClient.get<Progress>('/passages/progress')
};
