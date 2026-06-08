import {
  createDefaultLearningProfile,
  normalizeBehaviorSignals,
  normalizeExamMode,
  syncProfileLearningSettings
} from '@/data/englishLearning';
import type { ExamModeId, LearningDimensions, LearningProfile } from '@/types/learning';

const clampDimension = (value: number) => Math.max(0, Math.min(100, Math.round(value)));

/**
 * 将 LLM 返回的画像 JSON 规范化为前端 LearningProfile。
 */
export const normalizeLearningProfileFromAi = (
  raw: unknown,
  fallback: LearningProfile,
  mode: ExamModeId
): LearningProfile => {
  const data = raw && typeof raw === 'object' ? (raw as Partial<LearningProfile>) : {};
  const nextMode = normalizeExamMode((data.mode as string | undefined) ?? mode);
  const defaults = createDefaultLearningProfile(nextMode);

  const dimensions: LearningDimensions = {
    knowledgeBase: clampDimension(Number(data.dimensions?.knowledgeBase ?? fallback.dimensions.knowledgeBase)),
    vocabularyDepth: clampDimension(Number(data.dimensions?.vocabularyDepth ?? fallback.dimensions.vocabularyDepth)),
    readingSpeed: clampDimension(Number(data.dimensions?.readingSpeed ?? fallback.dimensions.readingSpeed)),
    listeningAccuracy: clampDimension(
      Number(data.dimensions?.listeningAccuracy ?? fallback.dimensions.listeningAccuracy)
    ),
    writingStructure: clampDimension(Number(data.dimensions?.writingStructure ?? fallback.dimensions.writingStructure)),
    speakingFluency: clampDimension(Number(data.dimensions?.speakingFluency ?? fallback.dimensions.speakingFluency))
  };

  const limitedStrings = (value: unknown, fallbackValue: string[]) =>
    (Array.isArray(value) ? value : fallbackValue)
      .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
      .slice(0, 4)
      .map(item => item.trim());

  return syncProfileLearningSettings({
    ...fallback,
    ...defaults,
    mode: nextMode,
    targetScore: typeof data.targetScore === 'string' && data.targetScore.trim() ? data.targetScore.trim() : fallback.targetScore,
    currentLevel:
      typeof data.currentLevel === 'string' && data.currentLevel.trim() ? data.currentLevel.trim() : fallback.currentLevel,
    studyPace: typeof data.studyPace === 'string' && data.studyPace.trim() ? data.studyPace.trim() : fallback.studyPace,
    motivation:
      typeof data.motivation === 'string' && data.motivation.trim() ? data.motivation.trim() : fallback.motivation,
    strengths: limitedStrings(data.strengths, fallback.strengths),
    weaknesses: limitedStrings(data.weaknesses, fallback.weaknesses),
    learningPreferences: limitedStrings(data.learningPreferences, fallback.learningPreferences),
    note: typeof data.note === 'string' && data.note.trim() ? data.note.trim() : fallback.note,
    behaviorSignals: normalizeBehaviorSignals(
      data.behaviorSignals ?? fallback.behaviorSignals,
      nextMode
    ),
    dimensions,
    lastUpdated: new Date().toISOString()
  });
};
