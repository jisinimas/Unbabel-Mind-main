import { createDefaultLearningProfile, normalizeExamMode, syncProfileLearningSettings } from '@/data/englishLearning';
import type { ExamModeId, LearningProfile } from '@/types/learning';
import { translateInterfaceText, type AppLanguage } from '@/utils/interfaceTranslations';

const STORAGE_KEY = 'english-atlas-learning-profile';

export const createHydrationSafeLearningProfile = (mode: ExamModeId = 'cet4'): LearningProfile => ({
  ...createDefaultLearningProfile(mode),
  lastUpdated: ''
});

export const loadStoredLearningProfile = (): LearningProfile => {
  if (typeof window === 'undefined') {
    return createHydrationSafeLearningProfile();
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultLearningProfile();

    const parsed = JSON.parse(raw) as Partial<LearningProfile>;
    const mode = normalizeExamMode(parsed.mode as string | undefined);
    const defaults = createDefaultLearningProfile(mode);

    return syncProfileLearningSettings({
      ...defaults,
      ...parsed,
      mode,
      dimensions: {
        ...defaults.dimensions,
        ...(parsed.dimensions || {})
      }
    } as LearningProfile);
  } catch {
    return createDefaultLearningProfile();
  }
};

export const saveStoredLearningProfile = (profile: LearningProfile) => {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
};

export const clearStoredLearningProfile = () => {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(STORAGE_KEY);
};

export const summarizeProfile = (profile: LearningProfile, language: AppLanguage = 'zh') => {
  const topStrength = profile.strengths[0] || '愿意坚持';
  const topWeakness = profile.weaknesses[0] || '待补齐短板';

  if (language === 'en') {
    return `${translateInterfaceText(profile.currentLevel, 'en')}, targeting ${profile.targetScore}. Strength: ${translateInterfaceText(topStrength, 'en')}. Current focus: ${translateInterfaceText(topWeakness, 'en')}.`;
  }

  return `${profile.currentLevel}，主攻 ${profile.targetScore}。优势是 ${topStrength}，当前重点是 ${topWeakness}。`;
};
