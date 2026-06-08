import type { ExamModeId } from '@/types/learning';
import type { AgentPipelineResult } from '@/types/agentPipeline';

const STORAGE_PREFIX = 'english-atlas-generated-pack';

const storageKey = (mode: ExamModeId) => `${STORAGE_PREFIX}-${mode}`;

/**
 * 读取指定考试轨道最近一次智能体生成的资源包。
 */
export const loadGeneratedPack = (mode: ExamModeId): AgentPipelineResult | null => {
  if (typeof window === 'undefined') return null;

  try {
    const raw = window.localStorage.getItem(storageKey(mode));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AgentPipelineResult;
    return parsed?.mode === mode ? parsed : null;
  } catch {
    return null;
  }
};

/**
 * 持久化智能体生成的资源包。
 */
export const saveGeneratedPack = (pack: AgentPipelineResult) => {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(storageKey(pack.mode), JSON.stringify(pack));
};

/**
 * 清除指定轨道的生成缓存。
 */
export const clearGeneratedPack = (mode: ExamModeId) => {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(storageKey(mode));
};
