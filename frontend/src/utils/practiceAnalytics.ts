import type { ExamModeId, LearningProfile, PracticeRecord, PracticeSection } from '@/types/learning';

export type PracticeTrendState = 'improved' | 'declined' | 'stable' | 'insufficient';
export type GeneratedPracticeDifficulty = 'easy' | 'medium' | 'hard' | 'mixed';

export type PracticeTrendAnalysis = {
  examType: ExamModeId;
  section: PracticeSection;
  latestAccuracy: number;
  recentAverage: number;
  previousAverage: number | null;
  historicalAverage: number | null;
  baselineAccuracy: number;
  deltaFromPrevious: number | null;
  deltaFromBaseline: number;
  trend: PracticeTrendState;
  recordsUsed: number;
  recommendedDifficulty: GeneratedPracticeDifficulty;
  feedbackZh: string;
  feedbackEn: string;
};

const sectionBenchmark: Record<PracticeSection, Record<'foundation' | 'standard' | 'advanced' | 'mixed', number>> = {
  vocabulary: { foundation: 0.78, standard: 0.68, advanced: 0.58, mixed: 0.66 },
  grammar: { foundation: 0.76, standard: 0.66, advanced: 0.56, mixed: 0.64 },
  reading: { foundation: 0.74, standard: 0.64, advanced: 0.54, mixed: 0.62 },
  listening: { foundation: 0.72, standard: 0.62, advanced: 0.52, mixed: 0.6 },
  writing: { foundation: 0.7, standard: 0.6, advanced: 0.5, mixed: 0.58 },
  translation: { foundation: 0.7, standard: 0.6, advanced: 0.5, mixed: 0.58 },
  speaking: { foundation: 0.7, standard: 0.6, advanced: 0.5, mixed: 0.58 },
  quiz: { foundation: 0.72, standard: 0.62, advanced: 0.52, mixed: 0.6 },
  mock: { foundation: 0.7, standard: 0.6, advanced: 0.5, mixed: 0.58 }
};

const sectionDimensionKey: Partial<Record<PracticeSection, keyof LearningProfile['dimensions']>> = {
  vocabulary: 'vocabularyDepth',
  grammar: 'knowledgeBase',
  reading: 'readingSpeed',
  listening: 'listeningAccuracy',
  writing: 'writingStructure',
  translation: 'speakingFluency',
  speaking: 'speakingFluency',
  quiz: 'readingSpeed',
  mock: 'readingSpeed'
};

const clampAccuracy = (value: number) => Math.max(0, Math.min(1, value));
const average = (records: PracticeRecord[]) =>
  records.length === 0
    ? null
    : records.reduce((sum, record) => sum + clampAccuracy(record.accuracy), 0) / records.length;

export const getPracticeBenchmarkAccuracy = (
  section: PracticeSection,
  difficulty: PracticeRecord['difficulty'] = 'mixed'
) => sectionBenchmark[section]?.[difficulty ?? 'mixed'] ?? 0.62;

const formatPercent = (value: number) => `${Math.round(value * 100)}%`;

const getTrendState = (
  latestAccuracy: number,
  recentAverage: number,
  previousAverage: number | null,
  baselineAccuracy: number,
  recordsUsed: number
): PracticeTrendState => {
  if (recordsUsed < 2 || previousAverage === null) {
    if (Math.abs(latestAccuracy - baselineAccuracy) >= 0.12) {
      return latestAccuracy > baselineAccuracy ? 'improved' : 'declined';
    }
    return 'insufficient';
  }

  const delta = recentAverage - previousAverage;
  if (delta >= 0.08) return 'improved';
  if (delta <= -0.08) return 'declined';
  return 'stable';
};

const shiftDifficulty = (
  base: GeneratedPracticeDifficulty,
  direction: 'up' | 'down'
): GeneratedPracticeDifficulty => {
  const order: GeneratedPracticeDifficulty[] = ['easy', 'medium', 'hard'];
  if (base === 'mixed') return direction === 'up' ? 'hard' : 'medium';
  const index = order.indexOf(base);
  const nextIndex = direction === 'up' ? Math.min(order.length - 1, index + 1) : Math.max(0, index - 1);
  return order[nextIndex];
};

export const getDifficultyFromProfile = (
  profile: LearningProfile,
  section: PracticeSection
): GeneratedPracticeDifficulty => {
  const key = sectionDimensionKey[section];
  const score = key ? profile.dimensions[key] : 55;
  if (score < 45) return 'easy';
  if (score < 70) return 'medium';
  if (score < 85) return 'hard';
  return 'mixed';
};

export const analyzePracticeTrend = ({
  examType,
  section,
  records,
  profile
}: {
  examType: ExamModeId;
  section: PracticeSection;
  records: PracticeRecord[];
  profile?: LearningProfile;
}): PracticeTrendAnalysis | null => {
  const scoped = records
    .filter(record => record.examType === examType && record.section === section && record.totalQuestions > 0)
    .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());

  if (scoped.length === 0) return null;

  const latest = scoped[0];
  const recent = scoped.slice(0, 3);
  const previous = scoped.slice(3, 6);
  const historical = scoped.slice(1);
  const recentAverage = average(recent) ?? latest.accuracy;
  const previousAverage = average(previous);
  const historicalAverage = average(historical);
  const baselineAccuracy = latest.baselineAccuracy ?? getPracticeBenchmarkAccuracy(section, latest.difficulty);
  const trend = getTrendState(latest.accuracy, recentAverage, previousAverage ?? historicalAverage, baselineAccuracy, scoped.length);
  const deltaFromPrevious = previousAverage !== null ? recentAverage - previousAverage : historicalAverage !== null ? latest.accuracy - historicalAverage : null;
  const deltaFromBaseline = latest.accuracy - baselineAccuracy;
  const baseDifficulty = profile ? getDifficultyFromProfile(profile, section) : latest.difficulty === 'advanced' ? 'hard' : latest.difficulty === 'foundation' ? 'easy' : 'medium';
  const recommendedDifficulty =
    trend === 'declined'
      ? shiftDifficulty(baseDifficulty, 'down')
      : trend === 'improved' && deltaFromBaseline >= 0.06
        ? shiftDifficulty(baseDifficulty, 'up')
        : baseDifficulty;

  const compareTextZh =
    deltaFromPrevious === null
      ? `与当前难度基准 ${formatPercent(baselineAccuracy)} 相比${deltaFromBaseline >= 0 ? '高' : '低'} ${formatPercent(Math.abs(deltaFromBaseline))}`
      : `较历史平均${deltaFromPrevious >= 0 ? '提升' : '下降'} ${formatPercent(Math.abs(deltaFromPrevious))}`;
  const compareTextEn =
    deltaFromPrevious === null
      ? `${deltaFromBaseline >= 0 ? 'above' : 'below'} the difficulty benchmark ${formatPercent(baselineAccuracy)} by ${formatPercent(Math.abs(deltaFromBaseline))}`
      : `${deltaFromPrevious >= 0 ? 'up' : 'down'} ${formatPercent(Math.abs(deltaFromPrevious))} versus historical average`;

  return {
    examType,
    section,
    latestAccuracy: clampAccuracy(latest.accuracy),
    recentAverage,
    previousAverage,
    historicalAverage,
    baselineAccuracy,
    deltaFromPrevious,
    deltaFromBaseline,
    trend,
    recordsUsed: scoped.length,
    recommendedDifficulty,
    feedbackZh: `${section} 正确率 ${formatPercent(latest.accuracy)}，${compareTextZh}，系统建议下一轮使用 ${recommendedDifficulty} 难度。`,
    feedbackEn: `${section} accuracy is ${formatPercent(latest.accuracy)}, ${compareTextEn}; next drill difficulty: ${recommendedDifficulty}.`
  };
};

export const analyzeLatestPracticeTrend = (
  latestRecord: PracticeRecord,
  records: PracticeRecord[],
  profile?: LearningProfile
) =>
  analyzePracticeTrend({
    examType: latestRecord.examType,
    section: latestRecord.section,
    records,
    profile
  });

export const buildPracticeTrendPromptContext = (
  examType: ExamModeId,
  records: PracticeRecord[],
  profile: LearningProfile,
  limit = 5
) => {
  const sections = Array.from(
    new Set(records.filter(record => record.examType === examType).map(record => record.section))
  ).slice(0, limit);

  return sections
    .map(section => analyzePracticeTrend({ examType, section, records, profile }))
    .filter((item): item is PracticeTrendAnalysis => Boolean(item))
    .map(item => ({
      section: item.section,
      latestAccuracy: Number(item.latestAccuracy.toFixed(2)),
      recentAverage: Number(item.recentAverage.toFixed(2)),
      historicalAverage: item.historicalAverage === null ? null : Number(item.historicalAverage.toFixed(2)),
      baselineAccuracy: Number(item.baselineAccuracy.toFixed(2)),
      deltaFromPrevious: item.deltaFromPrevious === null ? null : Number(item.deltaFromPrevious.toFixed(2)),
      trend: item.trend,
      recommendedDifficulty: item.recommendedDifficulty
    }));
};
