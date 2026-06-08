import { buildDailyTaskRecommendationPrompt } from '@/data/aiPrompts';
import { getQuestionBankForMode } from '@/data/questionBank';
import { getSortedLearningDimensions, getTrackByMode } from '@/data/englishLearning';
import type {
  ExamModeId,
  LearningPathStep,
  LearningProfile,
  SprintAdvice,
  StudyPathPlan,
  StudyPlanPhase
} from '@/types/learning';
import type {
  DailyTaskRecommendation,
  DailyTaskRecommendationEntry,
  SelectedPathItem
} from '@/types/dailyStudyTask';
import type { QuestionBankItem } from '@/types/questionBank';
import { generateAiText } from '@/utils/aiClient';
import { parseAiJson } from '@/utils/parseAiJson';

type ScoredBankItem = {
  item: QuestionBankItem;
  score: number;
  reason: string;
};

/**
 * 从冲刺建议构建可点击路径项。
 */
export const buildPathItemFromSprint = (advice: SprintAdvice, index: number): SelectedPathItem => ({
  id: `sprint-${index}`,
  kind: 'sprint',
  title: advice.focus,
  goal: advice.dailyAction,
  keywords: [advice.focus, advice.dailyAction, advice.avoid].join(' ').split(/[\s,，、。；;]+/).filter(Boolean)
});

/**
 * 从阶段计划构建可点击路径项。
 */
export const buildPathItemFromPhase = (phase: StudyPlanPhase, index: number): SelectedPathItem => ({
  id: `phase-${index}`,
  kind: 'phase',
  title: phase.phase,
  goal: phase.goal,
  keywords: [...phase.weeklyFocus, phase.goal, ...phase.recommendedResourceTypes]
});

/**
 * 从默认蓝图路径构建可点击路径项。
 */
export const buildPathItemFromBlueprint = (step: LearningPathStep, index: number): SelectedPathItem => ({
  id: `blueprint-${index}`,
  kind: 'blueprint',
  title: step.title,
  goal: step.detail,
  keywords: [step.title, step.detail, step.time]
});

const difficultyBonus = (difficulty: QuestionBankItem['difficulty'], weakestScore: number) => {
  if (weakestScore < 50) {
    return difficulty === 'foundation' ? 3 : difficulty === 'standard' ? 1 : -1;
  }
  if (weakestScore < 75) {
    return difficulty === 'standard' ? 3 : difficulty === 'foundation' ? 1 : 2;
  }
  return difficulty === 'advanced' ? 3 : difficulty === 'standard' ? 2 : 0;
};

const keywordHits = (haystack: string, keywords: string[]) => {
  const lower = haystack.toLowerCase();
  return keywords.filter(keyword => keyword.length > 1 && lower.includes(keyword.toLowerCase())).length;
};

/**
 * 为题库条目打分，用于当日推荐排序。
 */
export const scoreBankItemForPath = (
  item: QuestionBankItem,
  profile: LearningProfile,
  pathItem: SelectedPathItem,
  plan?: StudyPathPlan | null
): ScoredBankItem => {
  const sorted = getSortedLearningDimensions(profile.mode, profile.dimensions);
  const weakest = sorted[0];
  const weakestScore = weakest ? profile.dimensions[weakest.key] : 50;
  const haystack = [item.title, item.section, ...item.skills, item.passage ?? '', item.prompt ?? ''].join(' ');

  let score = 0;
  const reasons: string[] = [];

  score += keywordHits(haystack, pathItem.keywords) * 2;
  if (pathItem.keywords.length > 0 && keywordHits(haystack, pathItem.keywords) > 0) {
    reasons.push('匹配当前路径目标');
  }

  score += keywordHits(haystack, profile.weaknesses) * 3;
  if (profile.weaknesses.some(weakness => haystack.includes(weakness))) {
    reasons.push(`针对薄弱项：${profile.weaknesses[0]}`);
  }

  score += difficultyBonus(item.difficulty, weakestScore);
  reasons.push(`难度 ${item.difficulty} 适配当前水平`);

  if (plan?.weakPriorities?.length) {
    const highPriority = plan.weakPriorities.filter(entry => entry.priority === 'high');
    score += keywordHits(
      haystack,
      highPriority.map(entry => entry.dimension)
    );
  }

  return {
    item,
    score,
    reason: reasons.slice(0, 2).join('；') || '综合推荐'
  };
};

/**
 * 本地规则：在时长预算内贪心选取 1–3 套题库。
 */
export const buildLocalDailyTaskRecommendation = ({
  mode,
  profile,
  pathItem,
  minutesBudget,
  plan
}: {
  mode: ExamModeId;
  profile: LearningProfile;
  pathItem: SelectedPathItem;
  minutesBudget: number;
  plan?: StudyPathPlan | null;
}): DailyTaskRecommendation => {
  const bankItems = getQuestionBankForMode(mode);
  const scored = bankItems
    .map(item => scoreBankItemForPath(item, profile, pathItem, plan))
    .sort((a, b) => b.score - a.score || a.item.estimatedMinutes - b.item.estimatedMinutes);

  const selected: DailyTaskRecommendationEntry[] = [];
  let totalMinutes = 0;
  let totalQuestions = 0;

  for (const entry of scored) {
    if (selected.length >= 3) break;
    if (selected.length > 0 && totalMinutes + entry.item.estimatedMinutes > minutesBudget) continue;

    selected.push({
      bankItemId: entry.item.id,
      priority: selected.length === 0 ? 'high' : selected.length === 1 ? 'medium' : 'low',
      reason: entry.reason,
      item: entry.item
    });
    totalMinutes += entry.item.estimatedMinutes;
    totalQuestions += entry.item.questions.length;
  }

  if (selected.length === 0 && scored[0]) {
    const fallback = scored[0];
    selected.push({
      bankItemId: fallback.item.id,
      priority: 'high',
      reason: fallback.reason,
      item: fallback.item
    });
    totalMinutes = fallback.item.estimatedMinutes;
    totalQuestions = fallback.item.questions.length;
  }

  const weakLabel = profile.weaknesses[0] ?? '当前短板';

  return {
    minutesBudget,
    totalQuestions,
    totalMinutes,
    rationale: `围绕「${pathItem.title}」优先补强 ${weakLabel}，在 ${minutesBudget} 分钟内安排 ${selected.length} 套练习。`,
    items: selected,
    generatedBy: 'local'
  };
};

type AiRecommendationPayload = {
  minutesBudget?: number;
  totalQuestions?: number;
  totalMinutes?: number;
  rationale?: string;
  items?: Array<{ bankItemId?: string; priority?: 'high' | 'medium' | 'low'; reason?: string }>;
};

/**
 * 生成当日题库推荐：AI 优先，失败回退本地规则。
 */
export const getDailyTaskRecommendations = async ({
  mode,
  profile,
  pathItem,
  minutesBudget,
  plan,
  language,
  useAi = true
}: {
  mode: ExamModeId;
  profile: LearningProfile;
  pathItem: SelectedPathItem;
  minutesBudget: number;
  plan?: StudyPathPlan | null;
  language: 'zh' | 'en';
  useAi?: boolean;
}): Promise<DailyTaskRecommendation> => {
  const fallback = buildLocalDailyTaskRecommendation({
    mode,
    profile,
    pathItem,
    minutesBudget,
    plan
  });

  if (!useAi) return fallback;

  try {
    const track = getTrackByMode(mode);
    const bankItems = getQuestionBankForMode(mode).map(item => ({
      id: item.id,
      section: item.section,
      difficulty: item.difficulty,
      estimatedMinutes: item.estimatedMinutes,
      skills: item.skills,
      title: item.title
    }));

    const prompt = buildDailyTaskRecommendationPrompt({
      modeId: mode,
      modeName: track.name,
      minutesToday: minutesBudget,
      pathItem,
      profile,
      weakPriorities: plan?.weakPriorities ?? [],
      bankItems,
      fallbackPlan: fallback,
      language
    });

    const generatedText = await generateAiText(prompt.userPrompt, {
      task: 'daily-task-recommendation',
      systemPrompt: prompt.systemPrompt,
      responseFormat: 'json',
      maxTokens: 700,
      temperature: 0.2,
      timeoutMs: 25000
    });

    const parsed = parseAiJson<AiRecommendationPayload>(generatedText);
    const bankById = new Map(getQuestionBankForMode(mode).map(item => [item.id, item]));
    const items: DailyTaskRecommendationEntry[] = (parsed.items ?? [])
      .map(entry => {
        const item = entry.bankItemId ? bankById.get(entry.bankItemId) : undefined;
        if (!item) return null;
        return {
          bankItemId: item.id,
          priority: entry.priority ?? 'medium',
          reason: entry.reason || 'AI 推荐',
          item
        };
      })
      .filter((entry): entry is DailyTaskRecommendationEntry => Boolean(entry))
      .slice(0, 3);

    if (items.length === 0) return fallback;

    const totalMinutes = items.reduce((sum, entry) => sum + entry.item.estimatedMinutes, 0);
    if (totalMinutes > minutesBudget) return fallback;

    return {
      minutesBudget: parsed.minutesBudget ?? minutesBudget,
      totalQuestions: items.reduce((sum, entry) => sum + entry.item.questions.length, 0),
      totalMinutes,
      rationale: parsed.rationale?.trim() || fallback.rationale,
      items,
      generatedBy: 'ai'
    };
  } catch {
    return fallback;
  }
};

/**
 * 难易程度展示文案。
 */
export const getDifficultyLabel = (difficulty: QuestionBankItem['difficulty'], language: 'zh' | 'en') => {
  if (language === 'zh') {
    if (difficulty === 'foundation') return '基础';
    if (difficulty === 'advanced') return '进阶';
    return '标准';
  }
  if (difficulty === 'foundation') return 'Foundation';
  if (difficulty === 'advanced') return 'Advanced';
  return 'Standard';
};
