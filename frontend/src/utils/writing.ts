import { WritingSubmission, WritingRating, WritingRatingResponse, calculateWritingScore } from '@/types/writing';
import { generateAiText } from '@/utils/aiClient';
import { getSafeExerciseResourceUrl } from '@/utils/staticResources';
import { buildWritingRatingPrompt } from '@/data/aiPrompts';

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
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    
    if (!jsonMatch) {
      throw new Error('Invalid response format from AI');
    }

    const rating = JSON.parse(jsonMatch[0]) as WritingRating;
    const { taskAchievement, coherenceCohesion, lexicalResource, grammaticalRangeAccuracy, feedback } = rating;

    const validRating = {
      taskAchievement: Math.max(0, Math.min(9, Math.round(taskAchievement * 2) / 2)),
      coherenceCohesion: Math.max(0, Math.min(9, Math.round(coherenceCohesion * 2) / 2)),
      lexicalResource: Math.max(0, Math.min(9, Math.round(lexicalResource * 2) / 2)),
      grammaticalRangeAccuracy: Math.max(0, Math.min(9, Math.round(grammaticalRangeAccuracy * 2) / 2))
    };

    const { averageScore, finalScore } = calculateWritingScore(validRating);

    return {
      rating: validRating,
      averageScore,
      finalScore,
      feedback: feedback || 'No feedback provided.'
    };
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
