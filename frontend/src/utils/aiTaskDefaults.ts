/**
 * 前端 AI 调用默认参数（与 backend/src/utils/aiSpeed.ts 对齐，优先速度）。
 */
export type AiTaskCallDefaults = {
  maxTokens: number;
  temperature: number;
  timeoutMs: number;
};

export const AI_TASK_DEFAULTS: Record<string, AiTaskCallDefaults> = {
  'ielts-reading-followup-tutor': {
    maxTokens: 320,
    temperature: 0.2,
    timeoutMs: 45000
  },
  'vocabulary-composition': {
    maxTokens: 900,
    temperature: 0.35,
    timeoutMs: 55000
  },
  'ielts-reading-mistake-review': {
    maxTokens: 640,
    temperature: 0.2,
    timeoutMs: 55000
  },
  'pre-study-diagnostic': {
    maxTokens: 560,
    temperature: 0.15,
    timeoutMs: 22000
  },
  'learning-profile': { maxTokens: 640, temperature: 0.15, timeoutMs: 22000 },
  'profile-adjustment': { maxTokens: 520, temperature: 0.15, timeoutMs: 22000 },
  'conversational-profile': {
    maxTokens: 640,
    temperature: 0.15,
    timeoutMs: 24000
  },
  'study-path-planning': {
    maxTokens: 900,
    temperature: 0.25,
    timeoutMs: 32000
  },
  'resource-pack': { maxTokens: 1200, temperature: 0.25, timeoutMs: 40000 },
  'safety-review': { maxTokens: 360, temperature: 0.05, timeoutMs: 18000 },
  'daily-task-recommendation': {
    maxTokens: 520,
    temperature: 0.15,
    timeoutMs: 22000
  },
  'personalized-practice-generation': {
    maxTokens: 1700,
    temperature: 0.2,
    timeoutMs: 42000
  },
  'ai-reading-drill-generation': {
    maxTokens: 4200,
    temperature: 0.2,
    timeoutMs: 85000
  },
  'personalized-practice-followup': {
    maxTokens: 360,
    temperature: 0.2,
    timeoutMs: 30000
  },
  'global-english-assistant': {
    maxTokens: 1600,
    temperature: 0.2,
    timeoutMs: 36000
  },
  'writing-rating': { maxTokens: 640, temperature: 0.2, timeoutMs: 28000 },
  'translation-rating': { maxTokens: 640, temperature: 0.15, timeoutMs: 28000 },
  'translation-reference': { maxTokens: 420, temperature: 0.12, timeoutMs: 28000 },
  'reading-review': { maxTokens: 360, temperature: 0.2, timeoutMs: 45000 },
  'listening-review': { maxTokens: 360, temperature: 0.2, timeoutMs: 45000 },
  'mistake-notebook-analysis': {
    maxTokens: 700,
    temperature: 0.18,
    timeoutMs: 30000
  },
  general: { maxTokens: 720, temperature: 0.25, timeoutMs: 28000 }
};

/**
 * 读取 task 对应的默认 AI 参数。
 */
export const getAiTaskDefaults = (task?: string): AiTaskCallDefaults =>
  (task && AI_TASK_DEFAULTS[task]) || AI_TASK_DEFAULTS.general;
