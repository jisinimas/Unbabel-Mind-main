'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, CalendarDays, CheckCircle2, Clock3, Network, Target } from 'lucide-react';
import { DailyStudyTaskPanel } from '@/components/DailyStudyTaskPanel';
import { PersonalizedPracticePanel } from '@/components/PersonalizedPracticePanel';
import {
  getDaysUntilExam,
  getStoredExamDate,
  getStudyPlanMode,
  getTodayDateValue,
  getWeakDimensions,
  saveStoredExamDate
} from '@/utils/studyPlanning';
import type { ExamModeId, LearningDimensions, LearningProfile, StudyPathPlan, StudyPlanMode } from '@/types/learning';
import type { LearningTargetSettings } from '@/types/learning';
import type { SelectedPathItem } from '@/types/dailyStudyTask';
import type { trackBlueprints } from '@/data/englishLearning';
import { localize } from '@/utils/localize';

type LearningPathPanelProps = {
  language: 'zh' | 'en';
  mode: ExamModeId;
  profile: LearningProfile;
  trackChip: string;
  blueprint: (typeof trackBlueprints)[ExamModeId];
  activeStudyPathPlan: StudyPathPlan | null;
  activeStudyPathTitleKey: string;
  checkinStreak: number;
  checkedInToday: boolean;
  targetSettings: LearningTargetSettings;
  selectedPathItem: SelectedPathItem | null;
  onSelectPathItem: (item: SelectedPathItem | null) => void;
  onProfileChange: (profile: LearningProfile) => void;
  onCheckin: () => void;
  isPathCompletedToday: (pathItemId: string) => boolean;
};

const resolvePathTitle = (key: string, blueprintTitle: string, language: 'zh' | 'en') => {
  if (key === 'short_sprint') return language === 'zh' ? '短期冲刺' : 'Short sprint';
  if (key === 'compressed_plan') return language === 'zh' ? '压缩备考' : 'Compressed plan';
  if (key === 'full_plan') return language === 'zh' ? '完整规划' : 'Full plan';
  return localize(blueprintTitle, language);
};

type MindMapBranchSpec = {
  id: string;
  titleZh: string;
  titleEn: string;
  dimension: keyof LearningDimensions;
  weight: number;
  questionTypesZh: string[];
  questionTypesEn: string[];
  focusZh: string;
  focusEn: string;
  dailyActionZh: string;
  dailyActionEn: string;
};

type MindMapBranch = MindMapBranchSpec & {
  minutes: number;
  priority: 'high' | 'medium' | 'low';
  pathItem: SelectedPathItem;
};

const textByLanguage = (zh: string, en: string, language: 'zh' | 'en') => (language === 'zh' ? zh : en);

const roundToFive = (value: number) => Math.max(5, Math.round(value / 5) * 5);

const normalizeMinuteAllocation = (rawMinutes: number[], targetMinutes: number) => {
  const minutes = rawMinutes.map(roundToFive);
  let diff = targetMinutes - minutes.reduce((sum, item) => sum + item, 0);
  let guard = 0;

  while (Math.abs(diff) >= 5 && guard < 40) {
    const index =
      diff > 0
        ? minutes.indexOf(Math.min(...minutes))
        : minutes.indexOf(Math.max(...minutes.filter(item => item > 5)));
    if (index < 0) break;
    minutes[index] += diff > 0 ? 5 : -5;
    diff += diff > 0 ? -5 : 5;
    guard += 1;
  }

  return minutes;
};

const getExamStandardLabel = (mode: ExamModeId, language: 'zh' | 'en') => {
  if (mode === 'ielts') {
    return textByLanguage('雅思标准：题型定位 + 四项能力联动', 'IELTS standard: task types + four-skill balance', language);
  }
  if (mode === 'toefl') {
    return textByLanguage('托福标准：学术输入整合 + 输出组织', 'TOEFL standard: academic input integration + output structure', language);
  }
  return textByLanguage('四六级/考研标准：真题题型 + 基础到输出闭环', 'CET/Postgrad standard: official task types + input-output loop', language);
};

const getPlanModeLabel = (mode: StudyPlanMode, language: 'zh' | 'en') => {
  const labels: Record<StudyPlanMode, { zh: string; en: string }> = {
    short_sprint: { zh: '短期冲刺', en: 'Short sprint' },
    compressed_plan: { zh: '压缩备考', en: 'Compressed plan' },
    full_plan: { zh: '完整规划', en: 'Full plan' }
  };
  return textByLanguage(labels[mode].zh, labels[mode].en, language);
};

const getMindMapBranchSpecs = (mode: ExamModeId): MindMapBranchSpec[] => {
  if (mode === 'ielts') {
    return [
      {
        id: 'ielts-listening',
        titleZh: '听力定位',
        titleEn: 'Listening locating',
        dimension: 'listeningAccuracy',
        weight: 1.15,
        questionTypesZh: ['Section 1-4', '数字拼写', '地图匹配', '同义替换'],
        questionTypesEn: ['Sections 1-4', 'numbers/spelling', 'map matching', 'paraphrase'],
        focusZh: '先练定位词和转折，再做完整 Section 计时。',
        focusEn: 'Train locating words and turns before timed full sections.',
        dailyActionZh: '听写 1 段 + 复盘 3 个漏听点。',
        dailyActionEn: 'Dictate one clip and review three missed cues.'
      },
      {
        id: 'ielts-reading',
        titleZh: '阅读题型',
        titleEn: 'Reading task types',
        dimension: 'readingSpeed',
        weight: 1.25,
        questionTypesZh: ['判断题', '匹配题', '填空题', '段落标题'],
        questionTypesEn: ['T/F/NG', 'matching', 'completion', 'headings'],
        focusZh: '按题型训练定位、同义替换和段落结构。',
        focusEn: 'Train locating, paraphrase, and paragraph structure by task type.',
        dailyActionZh: '精读 2 段 + 限时 1 组题。',
        dailyActionEn: 'Close-read two paragraphs and complete one timed set.'
      },
      {
        id: 'ielts-writing',
        titleZh: '写作任务回应',
        titleEn: 'Writing response',
        dimension: 'writingStructure',
        weight: 1.1,
        questionTypesZh: ['Task 1 图表', 'Task 2 议论文', '段落展开'],
        questionTypesEn: ['Task 1 charts', 'Task 2 essay', 'paragraph development'],
        focusZh: '围绕 TR/CC/LR/GRA 四项标准拆分练习。',
        focusEn: 'Split practice by TR/CC/LR/GRA descriptors.',
        dailyActionZh: '写 1 个提纲 + 改 1 段正文。',
        dailyActionEn: 'Draft one outline and revise one body paragraph.'
      },
      {
        id: 'ielts-speaking',
        titleZh: '口语展开',
        titleEn: 'Speaking expansion',
        dimension: 'speakingFluency',
        weight: 1,
        questionTypesZh: ['Part 1', 'Part 2', 'Part 3', '追问延展'],
        questionTypesEn: ['Part 1', 'Part 2', 'Part 3', 'follow-up expansion'],
        focusZh: '用例子、原因和对比稳定扩展答案。',
        focusEn: 'Use examples, reasons, and contrast to expand answers.',
        dailyActionZh: '录 2 轮回答 + 复盘停顿点。',
        dailyActionEn: 'Record two responses and review pauses.'
      },
      {
        id: 'ielts-vocabulary',
        titleZh: '学术词汇',
        titleEn: 'Academic lexis',
        dimension: 'vocabularyDepth',
        weight: 0.95,
        questionTypesZh: ['同义替换', '主题词块', '搭配'],
        questionTypesEn: ['paraphrase', 'topic phrases', 'collocation'],
        focusZh: '服务听读定位和写作表达，不孤立背词。',
        focusEn: 'Support listening/reading locating and writing output.',
        dailyActionZh: '整理 12 个词块并造 4 句。',
        dailyActionEn: 'Collect 12 chunks and write four sentences.'
      }
    ];
  }

  if (mode === 'toefl') {
    return [
      {
        id: 'toefl-reading',
        titleZh: '阅读推理',
        titleEn: 'Reading inference',
        dimension: 'readingSpeed',
        weight: 1.15,
        questionTypesZh: ['词汇题', '推断题', '句子简化', '总结题'],
        questionTypesEn: ['vocabulary', 'inference', 'sentence simplification', 'summary'],
        focusZh: '按段落功能和选项排除训练。',
        focusEn: 'Train paragraph function and option elimination.',
        dailyActionZh: '精读 1 段 + 复盘 2 个干扰项。',
        dailyActionEn: 'Close-read one paragraph and review two distractors.'
      },
      {
        id: 'toefl-listening',
        titleZh: '讲座听力',
        titleEn: 'Lecture listening',
        dimension: 'listeningAccuracy',
        weight: 1.15,
        questionTypesZh: ['主旨', '态度', '细节', '组织结构'],
        questionTypesEn: ['main idea', 'attitude', 'detail', 'organization'],
        focusZh: '用笔记层级抓观点、例子和转折。',
        focusEn: 'Use note hierarchy for claims, examples, and turns.',
        dailyActionZh: '听 1 段讲座 + 压缩笔记。',
        dailyActionEn: 'Listen to one lecture clip and compress notes.'
      },
      {
        id: 'toefl-speaking',
        titleZh: '口语组织',
        titleEn: 'Speaking structure',
        dimension: 'speakingFluency',
        weight: 1.05,
        questionTypesZh: ['独立题', '综合题', '信息转述'],
        questionTypesEn: ['independent', 'integrated', 'information transfer'],
        focusZh: '稳定 45-60 秒回答结构和信息取舍。',
        focusEn: 'Stabilize 45-60 second structure and information selection.',
        dailyActionZh: '录 1 道独立题 + 1 道综合题。',
        dailyActionEn: 'Record one independent and one integrated response.'
      },
      {
        id: 'toefl-writing',
        titleZh: '综合写作',
        titleEn: 'Integrated writing',
        dimension: 'writingStructure',
        weight: 1.1,
        questionTypesZh: ['综合写作', '学术讨论', '反驳结构'],
        questionTypesEn: ['integrated writing', 'academic discussion', 'counterpoint structure'],
        focusZh: '把阅读观点、听力反驳和句间衔接连起来。',
        focusEn: 'Connect reading claims, lecture counterpoints, and transitions.',
        dailyActionZh: '写 1 个对照表 + 1 段整合。',
        dailyActionEn: 'Write one contrast table and one integrated paragraph.'
      },
      {
        id: 'toefl-note',
        titleZh: '学术笔记',
        titleEn: 'Academic notes',
        dimension: 'knowledgeBase',
        weight: 0.9,
        questionTypesZh: ['缩写符号', '层级笔记', '课堂语块'],
        questionTypesEn: ['symbols', 'hierarchical notes', 'classroom chunks'],
        focusZh: '提升听读输入到口写输出的转换效率。',
        focusEn: 'Improve transfer from input to spoken/written output.',
        dailyActionZh: '复盘 1 页笔记并重写关键词。',
        dailyActionEn: 'Review one page of notes and rewrite keywords.'
      }
    ];
  }

  if (mode === 'postgrad') {
    return [
      {
        id: 'postgrad-vocabulary',
        titleZh: '真题词汇',
        titleEn: 'Past-paper vocabulary',
        dimension: 'vocabularyDepth',
        weight: 1,
        questionTypesZh: ['熟词僻义', '派生词', '学术词块'],
        questionTypesEn: ['polysemy', 'derivatives', 'academic chunks'],
        focusZh: '用真题语境记词，减少孤立背诵。',
        focusEn: 'Learn vocabulary in past-paper contexts.',
        dailyActionZh: '整理 15 个真题词 + 5 个搭配。',
        dailyActionEn: 'Collect 15 past-paper words and five collocations.'
      },
      {
        id: 'postgrad-reading',
        titleZh: '阅读精读',
        titleEn: 'Intensive reading',
        dimension: 'readingSpeed',
        weight: 1.45,
        questionTypesZh: ['主旨题', '细节题', '推断题', '态度题'],
        questionTypesEn: ['main idea', 'detail', 'inference', 'attitude'],
        focusZh: '长难句、观点转折和选项陷阱是主线。',
        focusEn: 'Focus on long sentences, stance shifts, and distractors.',
        dailyActionZh: '精读 1 篇中的 2 段并写错因。',
        dailyActionEn: 'Close-read two paragraphs and label error causes.'
      },
      {
        id: 'postgrad-new-type',
        titleZh: '新题型逻辑',
        titleEn: 'New-format logic',
        dimension: 'listeningAccuracy',
        weight: 1,
        questionTypesZh: ['排序', '匹配', '小标题', '段落衔接'],
        questionTypesEn: ['ordering', 'matching', 'headings', 'cohesion'],
        focusZh: '看衔接词、指代和段落功能。',
        focusEn: 'Track connectors, references, and paragraph function.',
        dailyActionZh: '练 1 组衔接判断并复盘依据。',
        dailyActionEn: 'Do one cohesion set and review evidence.'
      },
      {
        id: 'postgrad-translation',
        titleZh: '翻译拆句',
        titleEn: 'Translation parsing',
        dimension: 'speakingFluency',
        weight: 1,
        questionTypesZh: ['英译汉', '长难句', '语序调整'],
        questionTypesEn: ['E-C translation', 'long sentences', 'word order'],
        focusZh: '先拆主干，再处理修饰和自然中文。',
        focusEn: 'Parse the core first, then modifiers and natural Chinese.',
        dailyActionZh: '翻译 2 句并标出主干。',
        dailyActionEn: 'Translate two sentences and mark sentence cores.'
      },
      {
        id: 'postgrad-writing',
        titleZh: '大小作文',
        titleEn: 'Writing templates',
        dimension: 'writingStructure',
        weight: 0.95,
        questionTypesZh: ['小作文', '大作文', '论证素材'],
        questionTypesEn: ['short writing', 'essay', 'argument material'],
        focusZh: '模板只保留结构，内容靠主题素材填充。',
        focusEn: 'Use templates for structure and topic material for content.',
        dailyActionZh: '写 1 个提纲 + 5 个主题句。',
        dailyActionEn: 'Write one outline and five topic sentences.'
      }
    ];
  }

  return [
    {
      id: `${mode}-vocabulary`,
      titleZh: mode === 'cet6' ? '高阶词汇' : '高频词汇',
      titleEn: mode === 'cet6' ? 'Advanced vocabulary' : 'High-frequency vocabulary',
      dimension: 'vocabularyDepth',
      weight: mode === 'cet6' ? 1.1 : 1,
      questionTypesZh: ['核心词', '词组搭配', '同义替换'],
      questionTypesEn: ['core words', 'collocations', 'paraphrase'],
      focusZh: '服务阅读、听力和写译输出。',
      focusEn: 'Support reading, listening, writing, and translation.',
      dailyActionZh: '记 15 个词块并做 1 组回忆。',
      dailyActionEn: 'Learn 15 chunks and complete one recall set.'
    },
    {
      id: `${mode}-reading`,
      titleZh: '仔细阅读',
      titleEn: 'Careful reading',
      dimension: 'readingSpeed',
      weight: 1.25,
      questionTypesZh: ['主旨题', '细节题', '推断题', '词义题'],
      questionTypesEn: ['main idea', 'detail', 'inference', 'vocabulary-in-context'],
      focusZh: '训练定位、同义替换和长句理解。',
      focusEn: 'Train locating, paraphrase, and long sentence comprehension.',
      dailyActionZh: '限时 1 篇 + 复盘 2 个错因。',
      dailyActionEn: 'Finish one timed passage and review two error causes.'
    },
    {
      id: `${mode}-listening`,
      titleZh: mode === 'cet6' ? '讲座听力' : '听力关键词',
      titleEn: mode === 'cet6' ? 'Lecture listening' : 'Listening keywords',
      dimension: 'listeningAccuracy',
      weight: mode === 'cet6' ? 1.15 : 1,
      questionTypesZh: ['短篇新闻', '长对话', '篇章听力'],
      questionTypesEn: ['news report', 'long conversation', 'passage listening'],
      focusZh: '抓数字、转折、态度和结论信号。',
      focusEn: 'Catch numbers, turns, attitudes, and conclusion signals.',
      dailyActionZh: '听写 1 段 + 标注 5 个信号词。',
      dailyActionEn: 'Dictate one clip and mark five signal words.'
    },
    {
      id: `${mode}-writing`,
      titleZh: '写作表达',
      titleEn: 'Writing output',
      dimension: 'writingStructure',
      weight: 0.95,
      questionTypesZh: ['议论文', '应用文', '段落展开'],
      questionTypesEn: ['essay', 'practical writing', 'paragraph development'],
      focusZh: '稳定审题、观点、例证和衔接。',
      focusEn: 'Stabilize prompt response, claims, examples, and cohesion.',
      dailyActionZh: '写 1 个提纲并润色 1 段。',
      dailyActionEn: 'Draft one outline and polish one paragraph.'
    },
    {
      id: `${mode}-translation`,
      titleZh: '翻译训练',
      titleEn: 'Translation drill',
      dimension: 'speakingFluency',
      weight: 0.95,
      questionTypesZh: ['汉译英', '传统文化', '句式转换'],
      questionTypesEn: ['C-E translation', 'Chinese culture', 'sentence conversion'],
      focusZh: '先保信息完整，再追求自然表达。',
      focusEn: 'Prioritize complete meaning before natural expression.',
      dailyActionZh: '翻译 1 段并替换 3 个中式表达。',
      dailyActionEn: 'Translate one paragraph and replace three Chinglish phrases.'
    }
  ];
};

const allocateBranchMinutes = (
  specs: MindMapBranchSpec[],
  totalMinutes: number,
  weakKeys: Array<keyof LearningDimensions>,
  planMode: StudyPlanMode
) => {
  const safeTotal = Math.max(20, Math.min(180, totalMinutes));
  const weights = specs.map(spec => {
    let weight = spec.weight;
    if (weakKeys.includes(spec.dimension)) weight += planMode === 'short_sprint' ? 0.85 : 0.55;
    if (planMode === 'short_sprint' && ['readingSpeed', 'listeningAccuracy', 'speakingFluency'].includes(spec.dimension)) {
      weight += 0.15;
    }
    return weight;
  });
  const weightSum = weights.reduce((sum, item) => sum + item, 0) || 1;
  return normalizeMinuteAllocation(
    weights.map(weight => (safeTotal * weight) / weightSum),
    safeTotal
  );
};

const buildMindMapBranches = (
  mode: ExamModeId,
  profile: LearningProfile,
  targetSettings: LearningTargetSettings,
  planMode: StudyPlanMode,
  language: 'zh' | 'en'
): MindMapBranch[] => {
  const specs = getMindMapBranchSpecs(mode);
  const weakKeys = getWeakDimensions(profile, 3).map(item => item.key);
  const minutes = allocateBranchMinutes(specs, targetSettings.minutesPerDay, weakKeys, planMode);

  return specs.map((spec, index) => {
    const highPriority = weakKeys.slice(0, 2).includes(spec.dimension);
    const priority: MindMapBranch['priority'] = highPriority ? 'high' : weakKeys.includes(spec.dimension) ? 'medium' : 'low';
    const title = textByLanguage(spec.titleZh, spec.titleEn, language);
    const focus = textByLanguage(spec.focusZh, spec.focusEn, language);
    return {
      ...spec,
      minutes: minutes[index],
      priority,
      pathItem: {
        id: `mindmap-${mode}-${spec.id}`,
        kind: 'blueprint',
        title,
        goal: `${focus} · ${minutes[index]} min/day`,
        keywords: [spec.id, spec.titleZh, spec.titleEn, ...spec.questionTypesZh, ...spec.questionTypesEn, spec.focusZh]
      }
    };
  });
};

/**
 * 学习路径完整展示与打卡面板。
 */
export function LearningPathPanel({
  language,
  mode,
  profile,
  trackChip,
  blueprint,
  activeStudyPathPlan,
  activeStudyPathTitleKey,
  checkinStreak,
  checkedInToday,
  targetSettings,
  selectedPathItem,
  onSelectPathItem,
  onProfileChange,
  onCheckin,
  isPathCompletedToday
}: LearningPathPanelProps) {
  const copy =
    language === 'zh'
      ? {
          eyebrow: '学习路径',
          hint: '点击任一路径步骤，系统会按今日学习时长推荐题库并支持打卡。',
          streakToday: `今日已打卡 · 连续 ${checkinStreak} 天`,
          streak: `连续打卡 ${checkinStreak} 天`,
          planEvidence: '规划依据',
          currentPrompt: '当前提示',
          examDate: '考试日期',
          daysUnset: '未设置临考天数',
          daysLeft: '距离考试',
          daysUnit: '天',
          dailyBudget: '每日学习',
          standard: '规划标准',
          weakFocus: '画像薄弱项',
          mindMapTitle: '题型思维导图',
          mindMapHint: '系统会参考学前画像和临考天数，把每天学习时间分配到各类题型；点击节点可生成今日任务。',
          priorityHigh: '优先补强',
          priorityMedium: '保持强化',
          priorityLow: '稳定维护',
          completed: '已打卡',
          todayAction: '今日动作',
          questionTypes: '题型',
          regenerate: '重新生成路径',
          regenerateHint: '可在这里设置考试日期；需要重新画像时再前往画像页。'
        }
      : {
          eyebrow: 'Learning path',
          hint: 'Click a mind-map node to get today’s recommended tasks and check in when done.',
          streakToday: `Checked in · ${checkinStreak}-day streak`,
          streak: `${checkinStreak}-day streak`,
          planEvidence: 'Plan evidence',
          currentPrompt: 'Current prompt',
          examDate: 'Exam date',
          daysUnset: 'Days left unset',
          daysLeft: 'Days left',
          daysUnit: 'days',
          dailyBudget: 'Daily budget',
          standard: 'Planning standard',
          weakFocus: 'Profile weak points',
          mindMapTitle: 'Question-type mind map',
          mindMapHint: 'The system uses your diagnostic profile and days left to allocate daily time across question types.',
          priorityHigh: 'Top priority',
          priorityMedium: 'Strengthen',
          priorityLow: 'Maintain',
          completed: 'Done today',
          todayAction: 'Today action',
          questionTypes: 'Question types',
          regenerate: 'Regenerate path',
          regenerateHint: 'Set exam date here. Return to profile only when you need a new diagnostic profile.'
        };

  const [examDate, setExamDate] = useState('');

  useEffect(() => {
    setExamDate(getStoredExamDate());
  }, []);

  const rawDaysUntilExam = examDate ? getDaysUntilExam(examDate) : activeStudyPathPlan?.daysUntilExam ?? null;
  const daysUntilExam = rawDaysUntilExam === null ? null : Math.max(0, rawDaysUntilExam);
  const planMode = daysUntilExam === null ? activeStudyPathPlan?.mode ?? 'full_plan' : getStudyPlanMode(daysUntilExam);
  const pathTitle = textByLanguage('学习路径思维导图', 'Learning path mind map', language);
  const sourcePathTitle = resolvePathTitle(activeStudyPathTitleKey, blueprint.pathTitle, language);
  const planModeLabel = getPlanModeLabel(planMode, language);
  const mindMapBranches = useMemo(
    () => buildMindMapBranches(mode, profile, targetSettings, planMode, language),
    [language, mode, planMode, profile, targetSettings]
  );
  const weakLabels = getWeakDimensions(profile, 3).map(item => localize(item.label, language));
  const totalBranchMinutes = mindMapBranches.reduce((sum, item) => sum + item.minutes, 0);

  const handleExamDateChange = (value: string) => {
    setExamDate(value);
    saveStoredExamDate(value);
  };

  return (
    <section className="mt-5 rounded-lg border border-slate-200 bg-white p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-normal text-slate-500">{copy.eyebrow}</p>
          <h2 className="mt-2 text-2xl font-semibold text-slate-950">{pathTitle}</h2>
          <p className="mt-2 text-sm text-slate-600">{copy.hint}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
            {checkedInToday ? copy.streakToday : copy.streak}
          </span>
          <div className="rounded-lg bg-slate-950 px-3 py-2 text-xs font-semibold uppercase tracking-normal text-white">
            {localize(trackChip, language)}
          </div>
        </div>
      </div>

      <div className="mt-5 grid gap-3 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
          <div className="flex flex-wrap items-center gap-3">
            <label className="text-xs font-semibold uppercase tracking-normal text-slate-500" htmlFor={`exam-date-${mode}`}>
              {copy.examDate}
            </label>
            <div className="relative">
              <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id={`exam-date-${mode}`}
                type="date"
                min={getTodayDateValue()}
                value={examDate}
                onChange={event => handleExamDateChange(event.target.value)}
                className="h-10 rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm font-semibold text-slate-800 outline-none transition focus:border-emerald-300 focus:ring-2 focus:ring-emerald-100"
              />
            </div>
            <span className="rounded-full border border-emerald-200 bg-white px-3 py-1 text-xs font-semibold text-emerald-700">
              {daysUntilExam === null ? copy.daysUnset : `${copy.daysLeft} ${daysUntilExam} ${copy.daysUnit}`}
            </span>
            <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600">
              {planModeLabel}
            </span>
          </div>
          <p className="mt-3 text-sm leading-7 text-slate-600">{copy.regenerateHint}</p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-slate-200 bg-white p-3">
            <div className="flex items-center gap-2 text-xs uppercase tracking-normal text-slate-500">
              <Clock3 className="h-4 w-4 text-emerald-600" />
              {copy.dailyBudget}
            </div>
            <p className="mt-2 text-xl font-semibold text-slate-950">{totalBranchMinutes} min</p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-3">
            <div className="flex items-center gap-2 text-xs uppercase tracking-normal text-slate-500">
              <Target className="h-4 w-4 text-sky-600" />
              {copy.weakFocus}
            </div>
            <p className="mt-2 truncate text-sm font-semibold text-slate-950">
              {weakLabels.length ? weakLabels.join(' / ') : textByLanguage('暂无', 'None', language)}
            </p>
          </div>
          <div className="col-span-2 rounded-lg border border-slate-200 bg-white p-3 sm:col-span-1">
            <div className="flex items-center gap-2 text-xs uppercase tracking-normal text-slate-500">
              <Network className="h-4 w-4 text-indigo-600" />
              {copy.standard}
            </div>
            <p className="mt-2 text-sm font-semibold leading-6 text-slate-950">{getExamStandardLabel(mode, language)}</p>
          </div>
        </div>
      </div>

      <div className="mt-5 rounded-lg border border-emerald-100 bg-emerald-50/40 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-normal text-emerald-700">{copy.mindMapTitle}</p>
            <p className="mt-2 text-sm leading-7 text-slate-600">{copy.mindMapHint}</p>
          </div>
          <Link
            href="/profile"
            className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-white px-3 py-2 text-xs font-semibold text-emerald-700 transition hover:border-emerald-300"
          >
            {copy.regenerate}
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-5 grid gap-4 xl:grid-cols-[280px_1fr]">
          <div className="relative rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-slate-950 text-white">
              <Network className="h-5 w-5" />
            </div>
            <p className="mt-5 text-sm font-semibold uppercase tracking-normal text-emerald-700">
              {localize(trackChip, language)}
            </p>
            <h3 className="mt-2 text-2xl font-semibold text-slate-950">{pathTitle}</h3>
            <p className="mt-3 text-sm leading-7 text-slate-600">
              {daysUntilExam === null
                ? textByLanguage('先设置考试日期，系统会自动切换冲刺/压缩/完整规划。', 'Set the exam date to switch between sprint, compressed, and full planning.', language)
                : textByLanguage(
                    `距离考试 ${daysUntilExam} 天，当前采用${planModeLabel}，参考${sourcePathTitle}生成题型节点。`,
                    `${daysUntilExam} days left. Current mode: ${planModeLabel}. Nodes reference ${sourcePathTitle}.`,
                    language
                  )}
            </p>
            <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs font-semibold text-slate-500">{copy.dailyBudget}</p>
              <p className="mt-1 text-2xl font-semibold text-slate-950">{totalBranchMinutes} min</p>
              <p className="mt-2 text-xs leading-5 text-slate-500">
                {textByLanguage('按画像薄弱项动态加权，不平均撒时间。', 'Weighted by weak dimensions instead of splitting time equally.', language)}
              </p>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
            {mindMapBranches.map(branch => {
              const completed = isPathCompletedToday(branch.pathItem.id);
              const active = selectedPathItem?.id === branch.pathItem.id;
              const questionTypes = language === 'zh' ? branch.questionTypesZh : branch.questionTypesEn;
              const priorityLabel =
                branch.priority === 'high' ? copy.priorityHigh : branch.priority === 'medium' ? copy.priorityMedium : copy.priorityLow;

              return (
                <button
                  key={branch.id}
                  type="button"
                  onClick={() => onSelectPathItem(branch.pathItem)}
                  className={`group relative min-h-[220px] rounded-lg border p-4 text-left shadow-sm transition ${
                    active
                      ? 'border-emerald-400 bg-white ring-2 ring-emerald-100'
                      : completed
                        ? 'border-emerald-200 bg-white'
                        : 'border-slate-200 bg-white hover:border-emerald-300 hover:shadow-md'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-slate-950 px-2.5 py-1 text-[11px] font-semibold text-white">
                          {branch.minutes} min/day
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                            branch.priority === 'high'
                              ? 'bg-amber-50 text-amber-700'
                              : branch.priority === 'medium'
                                ? 'bg-sky-50 text-sky-700'
                                : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {priorityLabel}
                        </span>
                      </div>
                      <h4 className="mt-4 text-lg font-semibold text-slate-950">
                        {textByLanguage(branch.titleZh, branch.titleEn, language)}
                      </h4>
                    </div>
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                        completed ? 'bg-emerald-600 text-white' : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {completed ? <CheckCircle2 className="h-4 w-4" /> : <Target className="h-4 w-4" />}
                    </div>
                  </div>

                  <p className="mt-3 text-sm leading-7 text-slate-600">
                    {textByLanguage(branch.focusZh, branch.focusEn, language)}
                  </p>

                  <div className="mt-4">
                    <p className="text-[11px] font-semibold uppercase tracking-normal text-slate-500">{copy.questionTypes}</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {questionTypes.map(item => (
                        <span key={item} className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] text-slate-600">
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <p className="text-[11px] font-semibold uppercase tracking-normal text-slate-500">{copy.todayAction}</p>
                    <p className="mt-1 text-xs leading-5 text-slate-700">
                      {textByLanguage(branch.dailyActionZh, branch.dailyActionEn, language)}
                    </p>
                  </div>

                  {completed && (
                    <span className="absolute right-4 top-4 rounded-full bg-emerald-600 px-2 py-1 text-[11px] font-semibold text-white">
                      {copy.completed}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {selectedPathItem && (
        <>
          <DailyStudyTaskPanel
            language={language}
            mode={mode}
            profile={profile}
            plan={activeStudyPathPlan}
            pathItem={selectedPathItem}
            defaultMinutes={targetSettings.minutesPerDay}
            isCompletedToday={isPathCompletedToday(selectedPathItem.id)}
            onClose={() => onSelectPathItem(null)}
            onCheckin={onCheckin}
          />
          <PersonalizedPracticePanel
            language={language}
            mode={mode}
            profile={profile}
            plan={activeStudyPathPlan}
            pathItem={selectedPathItem}
            defaultMinutes={targetSettings.minutesPerDay}
            isCompletedToday={isPathCompletedToday(selectedPathItem.id)}
            onProfileChange={onProfileChange}
            onCheckin={onCheckin}
          />
        </>
      )}

      <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-4">
        <p className="text-xs uppercase tracking-normal text-slate-500">
          {activeStudyPathPlan ? copy.planEvidence : copy.currentPrompt}
        </p>
        <p className="mt-3 text-sm leading-7 text-slate-700">
          {localize(
            activeStudyPathPlan
              ? activeStudyPathPlan.adjustmentReason[0] ?? activeStudyPathPlan.riskNotes[0] ?? ''
              : blueprint.samplePrompt,
            language
          )}
        </p>
      </div>
    </section>
  );
}
