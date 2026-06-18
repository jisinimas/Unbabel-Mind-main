import { WritingSubmission, WritingRating, WritingRatingResponse, calculateWritingScore } from '@/types/writing';
import { generateAiText } from '@/utils/aiClient';
import { getSafeExerciseResourceUrl } from '@/utils/staticResources';
import { buildTranslationRatingPrompt, buildTranslationReferencePrompt, buildWritingRatingPrompt } from '@/data/aiPrompts';
import { parseAiJson } from '@/utils/parseAiJson';

export const loadWritingPrompt = async (id: string, type: string): Promise<{ title: string; content: string }> => {
  try {
    const url = getSafeExerciseResourceUrl('writing', id, type);
    if (!url) throw new Error('Invalid writing prompt path');
    const response = await fetch(url);
    if (!response.ok) throw new Error('Writing prompt not found');
    const text = await response.text();
    const [title, ...rest] = text.split('\n');
    return {
      title: title.trim(),
      content: rest.join('\n').trim()
    };
  } catch {
    return {
      title: '',
      content: 'Failed to load writing prompt.'
    };
  }
};

export const submitWriting = async (payload: WritingSubmission): Promise<{ ok: boolean; message: string }> => {
  try {
    const response = await fetch('/api/submitAnswer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const result = await response.json();
    return {
      ok: response.ok,
      message: result.message || 'Submission failed.'
    };
  } catch {
    return {
      ok: false,
      message: 'Network error.'
    };
  }
};

export const wordCount = (text: string): number => {
  return text.split(' ').filter(word => word.length > 0).length;
};

const normalizeScore = (value: unknown, maxScore: number): number => {
  const score = Number(value);
  if (!Number.isFinite(score)) return 0;
  return Math.max(0, Math.min(maxScore, Math.round(score * 2) / 2));
};

const normalizeRatingResponse = (
  rating: WritingRating,
  maxScore: number,
  fallbackFeedback: string
): WritingRatingResponse => {
  const validRating = {
    taskAchievement: normalizeScore(rating.taskAchievement, maxScore),
    coherenceCohesion: normalizeScore(rating.coherenceCohesion, maxScore),
    lexicalResource: normalizeScore(rating.lexicalResource, maxScore),
    grammaticalRangeAccuracy: normalizeScore(rating.grammaticalRangeAccuracy, maxScore)
  };
  const { averageScore, finalScore } = calculateWritingScore(validRating);

  return {
    rating: validRating,
    averageScore,
    finalScore,
    feedback: rating.feedback || fallbackFeedback,
    referenceTranslation:
      typeof rating.referenceTranslation === 'string' && rating.referenceTranslation.trim()
        ? rating.referenceTranslation.trim()
        : undefined
  };
};

const zeroRatingResponse = (feedback: string, referenceTranslation?: string): WritingRatingResponse => ({
  rating: {
    taskAchievement: 0,
    coherenceCohesion: 0,
    lexicalResource: 0,
    grammaticalRangeAccuracy: 0,
    referenceTranslation
  },
  averageScore: 0,
  finalScore: 0,
  feedback,
  referenceTranslation
});

const invalidTranslationFeedback = (language: 'zh' | 'en') =>
  language === 'zh'
    ? '提交内容过短或不是有效英文译文，系统未调用 AI 评分。请根据中文原文提交完整英文翻译后再点评。'
    : 'The submission is too short or is not a valid English translation, so AI scoring was skipped. Please submit a complete English translation.';

const isInvalidTranslationSubmission = (translation: string): boolean => {
  const trimmed = translation.replace(/\s+/g, ' ').trim();
  if (!trimmed) return true;

  const visibleChars = trimmed.replace(/\s/g, '').length;
  const englishWords = trimmed.match(/[A-Za-z]+(?:[-'][A-Za-z]+)?/g) ?? [];
  const alphaChars = (trimmed.match(/[A-Za-z]/g) ?? []).length;
  const digitChars = (trimmed.match(/\d/g) ?? []).length;
  const chineseChars = (trimmed.match(/[\u4e00-\u9fff]/g) ?? []).length;
  const alphaRatio = visibleChars > 0 ? alphaChars / visibleChars : 0;
  const randomTokenCount = englishWords.filter((word) => word.length > 2 && !/[aeiouAEIOU]/.test(word)).length;

  return (
    visibleChars < 20 ||
    englishWords.length < 6 ||
    alphaChars < 30 ||
    alphaRatio < 0.55 ||
    digitChars > alphaChars ||
    chineseChars > 0 ||
    randomTokenCount >= Math.max(2, Math.ceil(englishWords.length / 2))
  );
};

const unavailableReferenceTranslation = (language: 'zh' | 'en') =>
  language === 'zh' ? '参考译文暂不可用。' : 'Reference translation is temporarily unavailable.';

const getTranslationReference = async (
  prompt: string,
  language: 'zh' | 'en'
): Promise<string> => {
  try {
    const referencePrompt = buildTranslationReferencePrompt({
      writingPrompt: prompt,
      language
    });

    const text = await generateAiText(referencePrompt.userPrompt, {
      task: 'translation-reference',
      systemPrompt: referencePrompt.systemPrompt,
      maxTokens: 420,
      temperature: 0.12,
      timeoutMs: 28000
    });

    return text.replace(/^["“”]+|["“”]+$/g, '').trim() || unavailableReferenceTranslation(language);
  } catch (error) {
    console.warn('Translation reference used fallback:', error);
    return unavailableReferenceTranslation(language);
  }
};

export const getWritingRating = async (
  essay: string,
  prompt: string,
  language: 'zh' | 'en' = 'zh'
): Promise<WritingRatingResponse> => {
  try {
    const ratingPrompt = buildWritingRatingPrompt({
      writingPrompt: prompt,
      essay,
      language
    });

    const text = await generateAiText(ratingPrompt.userPrompt, {
      task: 'writing-rating',
      systemPrompt: ratingPrompt.systemPrompt,
      responseFormat: 'json',
      maxTokens: 640,
      temperature: 0.2
    });
    const rating = parseAiJson<WritingRating>(text);
    return normalizeRatingResponse(rating, 9, 'No feedback provided.');
  } catch (error) {
    console.warn('Writing rating used fallback:', error);
    return {
      rating: {
        taskAchievement: 0,
        coherenceCohesion: 0,
        lexicalResource: 0,
        grammaticalRangeAccuracy: 0
      },
      averageScore: 0,
      finalScore: 0,
      feedback: `Error getting rating: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
};

export const getTranslationRating = async (
  translation: string,
  prompt: string,
  language: 'zh' | 'en' = 'zh'
): Promise<WritingRatingResponse> => {
  try {
    if (isInvalidTranslationSubmission(translation)) {
      const referenceTranslation = await getTranslationReference(prompt, language);
      return zeroRatingResponse(invalidTranslationFeedback(language), referenceTranslation);
    }

    const ratingPrompt = buildTranslationRatingPrompt({
      writingPrompt: prompt,
      essay: translation,
      language
    });

    const text = await generateAiText(ratingPrompt.userPrompt, {
      task: 'translation-rating',
      systemPrompt: ratingPrompt.systemPrompt,
      responseFormat: 'json',
      maxTokens: 640,
      temperature: 0.15
    });
    const rating = parseAiJson<WritingRating>(text);
    const normalized = normalizeRatingResponse(
      rating,
      10,
      language === 'zh' ? '暂无翻译反馈。' : 'No translation feedback provided.'
    );
    return {
      ...normalized,
      referenceTranslation: normalized.referenceTranslation || (await getTranslationReference(prompt, language))
    };
  } catch (error) {
    console.warn('Translation rating used fallback:', error);
    const referenceTranslation = await getTranslationReference(prompt, language);
    return {
      rating: {
        taskAchievement: 0,
        coherenceCohesion: 0,
        lexicalResource: 0,
        grammaticalRangeAccuracy: 0,
        referenceTranslation
      },
      averageScore: 0,
      finalScore: 0,
      feedback:
        language === 'zh'
          ? `翻译点评暂不可用：${error instanceof Error ? error.message : '未知错误'}`
          : `Translation review unavailable: ${error instanceof Error ? error.message : 'Unknown error'}`,
      referenceTranslation
    };
  }
};
