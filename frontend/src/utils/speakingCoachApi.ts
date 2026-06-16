import { apiClient } from '@/utils/api';
import type { SpeakingCoachMode, SpeakingCoachRoleId } from '@/data/aiSpeakingCoach';

export type SpeakingCoachConfig = {
  available: boolean;
  qpsHint: number;
  mode: string;
  baseUrl: string;
};

export type SpeakingCoachSession = {
  sessionId: string;
  mode: SpeakingCoachMode;
  roleId: SpeakingCoachRoleId;
  createdAt: string;
};

export type SpeakingCoachMessageResponse = {
  text: string;
  usage?: unknown;
};

export const speakingCoachAPI = {
  getConfig: () => apiClient.get<SpeakingCoachConfig>('/speaking-coach/config'),
  createSession: (data: { mode: SpeakingCoachMode; roleId: SpeakingCoachRoleId }) =>
    apiClient.post<SpeakingCoachSession>('/speaking-coach/session', data),
  sendMessage: (data: { sessionId: string; content: string }) =>
    apiClient.post<SpeakingCoachMessageResponse>('/speaking-coach/message', data),
  reanswer: (data: { sessionId: string }) =>
    apiClient.post<SpeakingCoachMessageResponse>('/speaking-coach/reanswer', data)
};
