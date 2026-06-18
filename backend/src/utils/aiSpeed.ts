/**
 * AI 任务限速与输入裁剪，降低讯飞 MaaS 首 token 延迟与总耗时。
 */
export type AiTaskLimits = {
  systemMax: number;
  userMax: number;
  maxTokens: number;
  temperature: number;
  timeoutMs: number;
};

export const compactText = (value: string, maxLength: number) => value.replace(/\s+/g, ' ').trim().slice(0, maxLength);

/** 各 task 的输入/输出上限（偏保守，优先速度） */
export const AI_TASK_LIMITS: Record<string, AiTaskLimits> = {
  'ielts-reading-followup-tutor': {
    systemMax: 420,
    userMax: 1200,
    maxTokens: 512,
    temperature: 0.2,
    timeoutMs: 45000
  },
  'vocabulary-composition': {
    systemMax: 360,
    userMax: 2400,
    maxTokens: 900,
    temperature: 0.35,
    timeoutMs: 55000
  },
  'ielts-reading-mistake-review': {
    systemMax: 400,
    userMax: 2200,
    maxTokens: 640,
    temperature: 0.2,
    timeoutMs: 55000
  },
  'pre-study-diagnostic': {
    systemMax: 420,
    userMax: 1400,
    maxTokens: 560,
    temperature: 0.15,
    timeoutMs: 22000
  },
  'learning-profile': {
    systemMax: 500,
    userMax: 2000,
    maxTokens: 640,
    temperature: 0.15,
    timeoutMs: 22000
  },
  'profile-adjustment': {
    systemMax: 450,
    userMax: 1600,
    maxTokens: 520,
    temperature: 0.15,
    timeoutMs: 22000
  },
  'conversational-profile': {
    systemMax: 550,
    userMax: 2200,
    maxTokens: 640,
    temperature: 0.15,
    timeoutMs: 24000
  },
  'study-path-planning': {
    systemMax: 500,
    userMax: 2400,
    maxTokens: 900,
    temperature: 0.25,
    timeoutMs: 32000
  },
  'resource-pack': {
    systemMax: 420,
    userMax: 2800,
    maxTokens: 1200,
    temperature: 0.25,
    timeoutMs: 40000
  },
  'safety-review': {
    systemMax: 360,
    userMax: 1800,
    maxTokens: 360,
    temperature: 0.05,
    timeoutMs: 18000
  },
  'daily-task-recommendation': {
    systemMax: 400,
    userMax: 1600,
    maxTokens: 520,
    temperature: 0.15,
    timeoutMs: 22000
  },
  'personalized-practice-generation': {
    systemMax: 460,
    userMax: 2200,
    maxTokens: 1700,
    temperature: 0.2,
    timeoutMs: 42000
  },
  'ai-reading-drill-generation': {
    systemMax: 620,
    userMax: 5200,
    maxTokens: 4200,
    temperature: 0.2,
    timeoutMs: 85000
  },
  'global-english-assistant': {
    systemMax: 520,
    userMax: 1800,
    maxTokens: 1600,
    temperature: 0.2,
    timeoutMs: 36000
  },
  'writing-rating': {
    systemMax: 420,
    userMax: 2600,
    maxTokens: 640,
    temperature: 0.2,
    timeoutMs: 28000
  },
  'translation-rating': {
    systemMax: 480,
    userMax: 2400,
    maxTokens: 640,
    temperature: 0.15,
    timeoutMs: 28000
  },
  'translation-reference': {
    systemMax: 380,
    userMax: 1200,
    maxTokens: 420,
    temperature: 0.12,
    timeoutMs: 28000
  },
  'reading-review': {
    systemMax: 280,
    userMax: 1000,
    maxTokens: 360,
    temperature: 0.2,
    timeoutMs: 45000
  },
  'listening-review': {
    systemMax: 280,
    userMax: 1000,
    maxTokens: 360,
    temperature: 0.2,
    timeoutMs: 45000
  },
  general: {
    systemMax: 600,
    userMax: 2400,
    maxTokens: 720,
    temperature: 0.25,
    timeoutMs: 28000
  }
};

export const getAiTaskLimits = (task: unknown): AiTaskLimits => {
  const taskName = typeof task === 'string' ? task : 'general';
  return AI_TASK_LIMITS[taskName] ?? AI_TASK_LIMITS.general;
};

/**
 * 按 task 裁剪 system/user 提示词，避免超长上下文拖慢推理。
 */
export const prepareAiPrompts = (
  task: unknown,
  systemPrompt: string,
  userPrompt: string
): { systemPrompt: string; userPrompt: string } => {
  const limits = getAiTaskLimits(task);
  return {
    systemPrompt: compactText(systemPrompt, limits.systemMax),
    userPrompt: compactText(userPrompt, limits.userMax)
  };
};

/** 阅读追问输出档位：translation 允许更长完整译文 */
export type FollowupOutputProfile = 'short' | 'translation';

const FOLLOWUP_OUTPUT_MAX: Record<FollowupOutputProfile, number> = {
  short: 380,
  translation: 960
};

const normalizeEssayBlock = (value: string) => value.replace(/[“”"]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();

const cleanCompositionOutput = (value: string) => {
  const seen = new Set<string>();
  return value
    .replace(/[#*`>|]/g, '')
    .split('\n')
    .filter((line) => {
      const trimmed = line.trim().replace(/^[-*]\s*/, '');
      if (!trimmed) return true;
      if (/^#{1,6}\s*/.test(trimmed)) return false;
      if (
        /^(yes|sure|certainly|of course|here'?s|here is|this question is related|下面|以下|当然|好的)[\s!！,，:：]/i.test(
          trimmed
        )
      ) {
        return false;
      }
      if (/^(yes,?\s*)?this is related to english learning/i.test(trimmed)) return false;
      if (
        /^(title|word count|words|english version|english|study action|english learning focus|learning focus|sample essay|essay sample|recent cet|latest cet|字数|词数|标题|英文版|学习建议|范文|作文)\s*[:：]/i.test(
          trimmed
        )
      ) {
        return false;
      }
      if (/^(let me know|if you need|hope this helps|would you like|feel free to ask)/i.test(trimmed)) return false;
      if (/^(如需|如果你还需要|希望这能|你还可以继续问)/i.test(trimmed)) return false;
      return true;
    })
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter((block) => {
      if (!block) return false;
      const normalized = normalizeEssayBlock(block);
      if (seen.has(normalized)) return false;
      seen.add(normalized);
      return true;
    })
    .join('\n\n')
    .trim();
};

/**
 * 对短回答类 task 做输出截断，防止模型啰嗦导致超时。
 * @param outputProfile - 追问场景：`translation` 保留完整译文，默认 `short`
 */
export const postProcessAiOutput = (task: unknown, text: string, outputProfile?: string): string => {
  const trimmed = text.trim();
  if (!trimmed) return trimmed;

  if (task === 'global-english-assistant' && outputProfile === 'composition') {
    return cleanCompositionOutput(trimmed);
  }

  if (task === 'ielts-reading-followup-tutor') {
    const profile: FollowupOutputProfile = outputProfile === 'translation' ? 'translation' : 'short';
    const maxChars = FOLLOWUP_OUTPUT_MAX[profile];
    const cleaned =
      profile === 'translation'
        ? trimmed
            .replace(/[#*`>|]/g, '')
            .replace(/\s*---+\s*/g, '\n')
            .replace(/[ \t]+\n/g, '\n')
            .replace(/\n{3,}/g, '\n\n')
            .trim()
        : trimmed
            .replace(/[#*`>|]/g, '')
            .replace(/\s*---+\s*/g, ' ')
            .replace(/\n+/g, ' ')
            .replace(/\s{2,}/g, ' ')
            .trim();
    return cleaned.length > maxChars ? `${cleaned.slice(0, maxChars)}…` : cleaned;
  }

  return trimmed;
};
