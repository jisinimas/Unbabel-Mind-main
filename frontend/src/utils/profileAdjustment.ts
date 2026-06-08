import { buildProfileAdjustmentPrompt } from '@/data/aiPrompts';
import { getTrackByMode } from '@/data/englishLearning';
import type { LearningDimensions, LearningProfile, PracticeRecord } from '@/types/learning';
import { generateAiText } from '@/utils/aiClient';
import { parseAiJson } from '@/utils/parseAiJson';
import { getWeakDimensions, updateProfileByPracticeRecord } from '@/utils/studyPlanning';
import { syncProfileLearningSettings } from '@/data/englishLearning';

const clampDimension = (value: number) => Math.max(0, Math.min(100, Math.round(value)));

type AdjustmentAiResult = {
  adjustedProfile?: Partial<LearningDimensions>;
  adjustmentReason?: string[];
  conservative_adjustment?: boolean;
};

/**
 * 先用本地规则更新画像，再在 Token 可用时用 AI 做保守校准。
 */
export const adjustProfileWithPractice = async (
  profile: LearningProfile,
  records: PracticeRecord[],
  options: { useAi?: boolean } = {}
): Promise<{ profile: LearningProfile; generatedBy: 'ai' | 'local' }> => {
  let nextProfile = profile;

  for (const record of records.slice(0, 3)) {
    nextProfile = updateProfileByPracticeRecord(nextProfile, record);
  }

  if (!options.useAi || records.length === 0) {
    return { profile: nextProfile, generatedBy: 'local' };
  }

  try {
    const track = getTrackByMode(nextProfile.mode);
    const weakDimensions = getWeakDimensions(nextProfile, 3).map(item => `${item.label}:${item.value}`);
    const prompt = buildProfileAdjustmentPrompt({
      modeId: nextProfile.mode,
      modeName: track.name,
      profile: nextProfile,
      recentPracticeRecords: records,
      weakDimensions
    });

    const generatedText = await generateAiText(prompt.userPrompt, {
      task: 'profile-adjustment',
      systemPrompt: prompt.systemPrompt,
      responseFormat: 'json',
      maxTokens: 700,
      temperature: 0.2,
      timeoutMs: 25000
    });

    const parsed = parseAiJson<AdjustmentAiResult>(generatedText);
    if (!parsed.adjustedProfile) {
      return { profile: nextProfile, generatedBy: 'local' };
    }

    const mergedDimensions: LearningDimensions = {
      knowledgeBase: clampDimension(
        Number(parsed.adjustedProfile.knowledgeBase ?? nextProfile.dimensions.knowledgeBase)
      ),
      vocabularyDepth: clampDimension(
        Number(parsed.adjustedProfile.vocabularyDepth ?? nextProfile.dimensions.vocabularyDepth)
      ),
      readingSpeed: clampDimension(
        Number(parsed.adjustedProfile.readingSpeed ?? nextProfile.dimensions.readingSpeed)
      ),
      listeningAccuracy: clampDimension(
        Number(parsed.adjustedProfile.listeningAccuracy ?? nextProfile.dimensions.listeningAccuracy)
      ),
      writingStructure: clampDimension(
        Number(parsed.adjustedProfile.writingStructure ?? nextProfile.dimensions.writingStructure)
      ),
      speakingFluency: clampDimension(
        Number(parsed.adjustedProfile.speakingFluency ?? nextProfile.dimensions.speakingFluency)
      )
    };

    const reason = Array.isArray(parsed.adjustmentReason)
      ? parsed.adjustmentReason.filter((item): item is string => typeof item === 'string').slice(0, 2)
      : [];

    return {
      profile: syncProfileLearningSettings({
        ...nextProfile,
        dimensions: mergedDimensions,
        note: reason[0] || nextProfile.note,
        lastUpdated: new Date().toISOString()
      }),
      generatedBy: parsed.conservative_adjustment === false ? 'ai' : 'ai'
    };
  } catch {
    return { profile: nextProfile, generatedBy: 'local' };
  }
};
