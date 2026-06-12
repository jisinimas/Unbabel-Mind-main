import type { ExamModeId } from '@/types/learning';

/** 词库单条记录 */
export type VocabularyEntry = {
  word: string;
  phonetic: string;
  meaning: string;
  tag?: string;
};

/** 四六级词库文件结构 */
export type Cet46VocabularyBank = {
  version: string;
  total_count: number;
  cet4_words: VocabularyEntry[];
  cet6_words: VocabularyEntry[];
};

/** 单题选项 */
export type VocabularyChoice = {
  id: string;
  meaning: string;
  isCorrect: boolean;
};

/** 一轮复习中的单题 */
export type VocabularyReviewItem = {
  entry: VocabularyEntry;
  choices: VocabularyChoice[];
};

/** 复习会话结果 */
export type VocabularySessionResult = {
  mode: ExamModeId;
  deckId: string;
  total: number;
  correct: number;
  wrongWordIds: string[];
  finishedAt: string;
};

/** 收藏的单词 */
export type SavedVocabularyWord = {
  id: string;
  mode: ExamModeId;
  word: string;
  phonetic: string;
  meaning: string;
  tag?: string;
  savedAt: string;
};

/** AI 组合输出形式 */
export type VocabularyCompositionFormat = 'sentence' | 'paragraph' | 'article';
