import {
  getExamSkillAvailability,
  getResourceTypesForMode,
  getSortedLearningDimensions,
  syncProfileLearningSettings
} from '@/data/englishLearning';
import { analyzeLatestPracticeTrend } from '@/utils/practiceAnalytics';
import type {
  ExamModeId,
  LearningDimensions,
  LearningProfile,
  PracticeRecord,
  PracticeSection,
  SprintAdvice,
  StudyPathPlan,
  StudyPlanMode,
  StudyPlanPhase,
  WeakPriority
} from '@/types/learning';

const STUDY_PLAN_KEY = 'english-atlas-study-path-plan';
const EXAM_DATE_KEY = 'english-atlas-exam-date';
const MS_PER_DAY = 24 * 60 * 60 * 1000;

const clampDimension = (value: number) => Math.max(0, Math.min(100, Math.round(value)));

const dateInputValue = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const parseDateInput = (value: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const parsed = new Date(`${value}T00:00:00`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const startOfToday = () => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
};

const addDays = (date: Date, days: number) => new Date(date.getTime() + days * MS_PER_DAY);

const formatRange = (start: Date, end: Date, language: 'zh' | 'en') => {
  const startText = dateInputValue(start);
  const endText = dateInputValue(end);
  return language === 'zh' ? `${startText} 至 ${endText}` : `${startText} to ${endText}`;
};

export const getTodayDateValue = () => dateInputValue(startOfToday());

export const getStoredExamDate = () => {
  if (typeof window === 'undefined') return '';
  return window.localStorage.getItem(EXAM_DATE_KEY) || '';
};

export const saveStoredExamDate = (examDate: string) => {
  if (typeof window === 'undefined') return;
  if (examDate) {
    window.localStorage.setItem(EXAM_DATE_KEY, examDate);
  } else {
    window.localStorage.removeItem(EXAM_DATE_KEY);
  }
};

export const getDaysUntilExam = (examDate: string) => {
  const parsed = parseDateInput(examDate);
  if (!parsed) return null;
  return Math.ceil((parsed.getTime() - startOfToday().getTime()) / MS_PER_DAY);
};

export const getStudyPlanMode = (daysUntilExam: number): StudyPlanMode => {
  if (daysUntilExam <= 14) return 'short_sprint';
  if (daysUntilExam <= 45) return 'compressed_plan';
  return 'full_plan';
};

export const loadStoredStudyPathPlan = (): StudyPathPlan | null => {
  if (typeof window === 'undefined') return null;

  try {
    const raw = window.localStorage.getItem(STUDY_PLAN_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as StudyPathPlan;
  } catch {
    return null;
  }
};

export const saveStoredStudyPathPlan = (plan: StudyPathPlan) => {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(STUDY_PLAN_KEY, JSON.stringify(plan));
};

const sectionPrimaryDimension = (
  mode: ExamModeId,
  section: PracticeSection
): keyof LearningDimensions | null => {
  const availability = getExamSkillAvailability(mode);

  if (section === 'reading') return 'readingSpeed';
  if (section === 'listening') return availability.listening ? 'listeningAccuracy' : null;
  if (section === 'writing') return 'writingStructure';
  if (section === 'translation') return availability.translation ? 'speakingFluency' : null;
  if (section === 'vocabulary') return 'vocabularyDepth';
  if (section === 'grammar') return 'knowledgeBase';
  if (section === 'speaking') return availability.speaking ? 'speakingFluency' : null;
  if (section === 'quiz' || section === 'mock') return 'readingSpeed';
  return null;
};

const accuracyDelta = (accuracy: number, totalQuestions: number) => {
  const baseDelta =
    accuracy >= 0.85 ? 3 : accuracy >= 0.7 ? 1 : accuracy >= 0.55 ? 0 : accuracy >= 0.4 ? -1 : -2;

  if (totalQuestions < 5 && Math.abs(baseDelta) > 1) {
    return baseDelta > 0 ? 1 : -1;
  }

  return baseDelta;
};

const trendDelta = (record: PracticeRecord, records: PracticeRecord[], profile: LearningProfile) => {
  const analysis = analyzeLatestPracticeTrend(record, records, profile);
  if (!analysis) return accuracyDelta(record.accuracy, record.totalQuestions);

  if (analysis.trend === 'improved') {
    return record.totalQuestions >= 5 && analysis.deltaFromBaseline >= 0.12 ? 2 : 1;
  }
  if (analysis.trend === 'declined') {
    return record.totalQuestions >= 5 && analysis.deltaFromBaseline <= -0.12 ? -2 : -1;
  }
  if (analysis.trend === 'insufficient') {
    if (analysis.deltaFromBaseline >= 0.12) return 1;
    if (analysis.deltaFromBaseline <= -0.12) return -1;
  }
  return 0;
};

export const updateProfileByPracticeRecord = (
  profile: LearningProfile,
  record: PracticeRecord,
  records: PracticeRecord[] = [record]
) => {
  if (record.examType !== profile.mode || record.totalQuestions <= 0) return profile;

  const primaryKey = sectionPrimaryDimension(profile.mode, record.section);
  if (!primaryKey) return profile;

  const analysis = analyzeLatestPracticeTrend(record, records, profile);
  const delta = trendDelta(record, records, profile);
  if (delta === 0) return profile;

  const nextDimensions: LearningDimensions = {
    ...profile.dimensions,
    [primaryKey]: clampDimension(profile.dimensions[primaryKey] + delta)
  };

  if (primaryKey !== 'knowledgeBase' && Math.abs(delta) > 1) {
    nextDimensions.knowledgeBase = clampDimension(profile.dimensions.knowledgeBase + Math.sign(delta));
  }

  const ordered = getSortedLearningDimensions(profile.mode, nextDimensions);

  return syncProfileLearningSettings({
    ...profile,
    dimensions: nextDimensions,
    weaknesses: ordered.slice(0, 2).map(item => item.label),
    strengths: ordered.slice(-2).reverse().map(item => item.label),
    note:
      analysis?.feedbackZh ??
      (delta > 0
        ? `最近 ${record.section} 练习正确率 ${Math.round(record.accuracy * 100)}%，画像已小幅上调。`
        : `最近 ${record.section} 练习正确率 ${Math.round(record.accuracy * 100)}%，画像已保守下调并建议复盘错题。`),
    lastUpdated: new Date().toISOString()
  });
};

export const getWeakDimensions = (profile: LearningProfile, limit = 2) =>
  getSortedLearningDimensions(profile.mode, profile.dimensions).slice(0, limit).map(item => ({
    key: item.key,
    label: item.label,
    value: profile.dimensions[item.key],
    hint: item.hint
  }));

const getResourceLabels = (mode: ExamModeId, language: 'zh' | 'en') =>
  getResourceTypesForMode(mode).map(resource => {
    if (language === 'en') return resource.badge;
    return resource.title;
  });

const buildWeakPriorities = (profile: LearningProfile, language: 'zh' | 'en'): WeakPriority[] =>
  getWeakDimensions(profile, 3).map((dimension, index) => ({
    dimension: dimension.label,
    reason:
      language === 'zh'
        ? `${dimension.hint} 当前为 ${dimension.value}/100，适合作为下一轮训练重点。`
        : `${dimension.hint} is currently ${dimension.value}/100 and should guide the next training cycle.`,
    priority: index === 0 ? 'high' : index === 1 ? 'medium' : 'low'
  }));

const phaseTemplates = (mode: StudyPlanMode, language: 'zh' | 'en') => {
  if (language === 'en') {
    return mode === 'compressed_plan'
      ? [
          ['Foundation repair', 'Stabilize the weakest dimensions before timed practice.'],
          ['Skill breakthrough', 'Use focused sets to turn weak points into repeatable routines.'],
          ['Mock and review', 'Prioritize full-set rhythm, error labels, and final adjustments.']
        ]
      : [
          ['Foundation repair', 'Rebuild vocabulary, grammar, and core question routines.'],
          ['Skill breakthrough', 'Train each active exam section with focused weekly targets.'],
          ['Past-paper rhythm', 'Move from isolated drills to timed mixed practice.'],
          ['Sprint review', 'Review errors, templates, and high-frequency weak points.']
        ];
  }

  return mode === 'compressed_plan'
    ? [
        ['基础补强期', '先稳定最低维度，避免直接刷套题导致错因重复。'],
        ['技能突破期', '用专项训练把薄弱项转成可复用答题动作。'],
        ['真题复盘期', '压缩套题节奏，集中处理错因标签和临考调整。']
      ]
    : [
        ['基础补强期', '重建词汇、语法和核心题型动作。'],
        ['技能突破期', '按考试有效模块设置每周专项目标。'],
        ['真题训练期', '从单项训练过渡到限时混合练习。'],
        ['冲刺复盘期', '回看错题、模板和高频薄弱点。']
      ];
};

const buildPhases = (
  mode: StudyPlanMode,
  examDate: string,
  daysUntilExam: number,
  profile: LearningProfile,
  language: 'zh' | 'en'
): StudyPlanPhase[] => {
  const templates = phaseTemplates(mode, language);
  const today = startOfToday();
  const exam = parseDateInput(examDate) ?? addDays(today, daysUntilExam);
  const weakLabels = getWeakDimensions(profile, 2).map(item => item.label);
  const resources = getResourceLabels(profile.mode, language);

  return templates.map(([phase, goal], index) => {
    const startOffset = Math.floor((daysUntilExam * index) / templates.length);
    const endOffset = Math.max(startOffset, Math.floor((daysUntilExam * (index + 1)) / templates.length) - 1);
    const start = addDays(today, startOffset);
    const end = index === templates.length - 1 ? exam : addDays(today, endOffset);

    return {
      phase,
      dateRange: formatRange(start, end, language),
      goal,
      weeklyFocus:
        language === 'zh'
          ? [`主攻 ${weakLabels[0] ?? '当前短板'}`, `穿插 ${weakLabels[1] ?? '错题复盘'}`, '每周至少一次结果复盘']
          : [`Focus on ${weakLabels[0] ?? 'the weakest area'}`, `Rotate in ${weakLabels[1] ?? 'error review'}`, 'Review outcomes at least once a week'],
      practiceFrequency:
        language === 'zh'
          ? `${profile.targetSettings.studyDaysPerWeek} 天/周，每天 ${profile.targetSettings.minutesPerDay} 分钟`
          : `${profile.targetSettings.studyDaysPerWeek} days/week, ${profile.targetSettings.minutesPerDay} minutes/day`,
      recommendedResourceTypes: resources.slice(0, 4),
      checkpoints:
        language === 'zh'
          ? ['正确率是否稳定上升', '错题是否能复述原因', '学习节奏是否能坚持']
          : ['Accuracy trend improves', 'Wrong answers can be explained', 'Study rhythm remains sustainable']
    };
  });
};

const buildSprintAdvice = (
  profile: LearningProfile,
  language: 'zh' | 'en'
): SprintAdvice[] =>
  getWeakDimensions(profile, 3).map(dimension => ({
    focus: dimension.label,
    dailyAction:
      language === 'zh'
        ? `每天安排 1 组 ${dimension.label} 专项，做完立即标注错因和可复用策略。`
        : `Complete one focused ${dimension.label} set daily, then label the error cause and reusable strategy.`,
    avoid:
      language === 'zh'
        ? '避免临时铺开新资料，优先复盘已做错题和高频题型。'
        : 'Avoid opening too many new materials; prioritize previous errors and high-frequency task types.'
  }));

export const buildLocalStudyPathPlan = ({
  profile,
  examDate,
  daysUntilExam,
  practiceRecords,
  language = 'zh',
  adjustedProfile
}: {
  profile: LearningProfile;
  examDate: string;
  daysUntilExam: number;
  practiceRecords: PracticeRecord[];
  language?: 'zh' | 'en';
  adjustedProfile?: LearningDimensions;
}): StudyPathPlan => {
  const mode = getStudyPlanMode(daysUntilExam);
  const weakPriorities = buildWeakPriorities(profile, language);
  const recentAccuracy = practiceRecords.length
    ? Math.round(
        (practiceRecords.reduce((sum, record) => sum + record.accuracy, 0) / practiceRecords.length) * 100
      )
    : null;

  return {
    mode,
    examType: profile.mode,
    targetScore: profile.targetScore,
    examDate,
    daysUntilExam,
    generatedBy: 'local',
    adjustedProfile: adjustedProfile ?? profile.dimensions,
    adjustmentReason:
      language === 'zh'
        ? [
            practiceRecords.length
              ? `已参考最近 ${Math.min(practiceRecords.length, 10)} 条做题记录，平均正确率约 ${recentAccuracy}%。`
              : '暂无做题记录，先按当前画像最低维度规划。',
            mode === 'short_sprint'
              ? '距离考试较近，系统已切换为薄弱项冲刺建议。'
              : '距离考试尚可分阶段推进，系统已生成阶段路径。'
          ]
        : [
            practiceRecords.length
              ? `Used the latest ${Math.min(practiceRecords.length, 10)} practice records; average accuracy is about ${recentAccuracy}%.`
              : 'No practice records yet, so planning starts from the weakest profile dimensions.',
            mode === 'short_sprint'
              ? 'The exam is close, so the system switched to weak-area sprint advice.'
              : 'There is enough time for a phased preparation path.'
          ],
    weakPriorities,
    studyPlan:
      mode === 'short_sprint'
        ? []
        : buildPhases(mode, examDate, daysUntilExam, profile, language),
    sprintAdvice: mode === 'short_sprint' ? buildSprintAdvice(profile, language) : [],
    riskNotes:
      language === 'zh'
        ? [
            '本地规划不会编造不存在的资源文件。',
            '后续做题记录会继续轻量影响画像，不会一次大幅改动。'
          ]
        : [
            'The local plan does not invent unavailable resource files.',
            'Future practice records will adjust the profile conservatively.'
          ],
    generatedAt: new Date().toISOString()
  };
};

const stringArray = (value: unknown, fallback: string[]) => {
  if (!Array.isArray(value)) return fallback;
  const items = value.map(item => (typeof item === 'string' ? item.trim() : '')).filter(Boolean);
  return items.length ? items.slice(0, 8) : fallback;
};

const sanitizePriority = (value: unknown): 'high' | 'medium' | 'low' => {
  if (value === 'high' || value === 'medium' || value === 'low') return value;
  return 'medium';
};

const sanitizeDimensions = (value: unknown, fallback: LearningDimensions): LearningDimensions => {
  const record = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};

  return {
    knowledgeBase: clampDimension(Number(record.knowledgeBase ?? fallback.knowledgeBase)),
    vocabularyDepth: clampDimension(Number(record.vocabularyDepth ?? fallback.vocabularyDepth)),
    readingSpeed: clampDimension(Number(record.readingSpeed ?? fallback.readingSpeed)),
    listeningAccuracy: clampDimension(Number(record.listeningAccuracy ?? fallback.listeningAccuracy)),
    writingStructure: clampDimension(Number(record.writingStructure ?? fallback.writingStructure)),
    speakingFluency: clampDimension(Number(record.speakingFluency ?? fallback.speakingFluency))
  };
};

export const normalizeStudyPathPlan = (
  raw: unknown,
  fallback: StudyPathPlan
): StudyPathPlan => {
  const source = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const mode = source.mode === 'short_sprint' || source.mode === 'compressed_plan' || source.mode === 'full_plan'
    ? source.mode
    : fallback.mode;

  const weakPriorities = Array.isArray(source.weakPriorities)
    ? source.weakPriorities.slice(0, 4).map(item => {
        const record = item && typeof item === 'object' ? (item as Record<string, unknown>) : {};
        return {
          dimension: typeof record.dimension === 'string' ? record.dimension : fallback.weakPriorities[0]?.dimension ?? '',
          reason: typeof record.reason === 'string' ? record.reason : fallback.weakPriorities[0]?.reason ?? '',
          priority: sanitizePriority(record.priority)
        };
      })
    : fallback.weakPriorities;

  const studyPlan = Array.isArray(source.studyPlan)
    ? source.studyPlan.slice(0, 5).map(item => {
        const record = item && typeof item === 'object' ? (item as Record<string, unknown>) : {};
        return {
          phase: typeof record.phase === 'string' ? record.phase : '',
          dateRange: typeof record.dateRange === 'string' ? record.dateRange : '',
          goal: typeof record.goal === 'string' ? record.goal : '',
          weeklyFocus: stringArray(record.weeklyFocus, []),
          practiceFrequency: typeof record.practiceFrequency === 'string' ? record.practiceFrequency : '',
          recommendedResourceTypes: stringArray(record.recommendedResourceTypes, []),
          checkpoints: stringArray(record.checkpoints, [])
        };
      }).filter(item => item.phase || item.goal)
    : fallback.studyPlan;

  const sprintAdvice = Array.isArray(source.sprintAdvice)
    ? source.sprintAdvice.slice(0, 5).map(item => {
        const record = item && typeof item === 'object' ? (item as Record<string, unknown>) : {};
        return {
          focus: typeof record.focus === 'string' ? record.focus : '',
          dailyAction: typeof record.dailyAction === 'string' ? record.dailyAction : '',
          avoid: typeof record.avoid === 'string' ? record.avoid : ''
        };
      }).filter(item => item.focus || item.dailyAction)
    : fallback.sprintAdvice;

  return {
    ...fallback,
    mode,
    generatedBy: 'ai',
    adjustedProfile: sanitizeDimensions(source.adjustedProfile, fallback.adjustedProfile),
    adjustmentReason: stringArray(source.adjustmentReason, fallback.adjustmentReason),
    weakPriorities: weakPriorities.length ? weakPriorities : fallback.weakPriorities,
    studyPlan: mode === 'short_sprint' ? [] : studyPlan.length ? studyPlan : fallback.studyPlan,
    sprintAdvice: mode === 'short_sprint' ? sprintAdvice.length ? sprintAdvice : fallback.sprintAdvice : [],
    riskNotes: stringArray(source.riskNotes, fallback.riskNotes),
    generatedAt: new Date().toISOString()
  };
};
