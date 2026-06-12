import type { ExamModeId } from '@/types/learning';
import type { Cet46VocabularyBank, VocabularyEntry } from '@/types/vocabulary';
import cet46Bank from '@/data/vocabulary/cet46.json';
import ieltsBank from '@/data/vocabulary/ielts.json';
import postgradBank from '@/data/vocabulary/postgrad.json';
import toeflBank from '@/data/vocabulary/toefl.json';

export type VocabularyDeckMeta = {
  id: string;
  titleZh: string;
  titleEn: string;
  descriptionZh: string;
  descriptionEn: string;
  wordCount: number;
};

const cet46 = cet46Bank as Cet46VocabularyBank;
const ieltsWords = ieltsBank as VocabularyEntry[];
const postgradWords = postgradBank as VocabularyEntry[];
const toeflWords = toeflBank as VocabularyEntry[];

const deckMetaByMode: Partial<Record<ExamModeId, VocabularyDeckMeta>> = {
  cet4: {
    id: 'cet46_high_freq_v1',
    titleZh: '四级高频词汇卡组',
    titleEn: 'CET-4 high-frequency deck',
    descriptionZh: '百词斩式选义复习 · 四级核心词',
    descriptionEn: 'Baicizhan-style meaning quiz · CET-4 core words',
    wordCount: cet46.cet4_words.length
  },
  cet6: {
    id: 'cet46_high_freq_v1',
    titleZh: '六级高频词汇卡组',
    titleEn: 'CET-6 high-frequency deck',
    descriptionZh: '百词斩式选义复习 · 六级核心词',
    descriptionEn: 'Baicizhan-style meaning quiz · CET-6 core words',
    wordCount: cet46.cet6_words.length
  },
  ielts: {
    id: 'ielts_core_v1',
    titleZh: '雅思核心词汇卡组',
    titleEn: 'IELTS core vocabulary deck',
    descriptionZh: '百词斩式选义复习 · 雅思阅读写作高频词',
    descriptionEn: 'Baicizhan-style meaning quiz · IELTS high-frequency words',
    wordCount: ieltsWords.length
  },
  postgrad: {
    id: 'postgrad_core_v1',
    titleZh: '考研英语核心词汇卡组',
    titleEn: 'Postgraduate English core vocabulary deck',
    descriptionZh: '百词斩式选义复习 · 考研阅读翻译高频词',
    descriptionEn: 'Baicizhan-style meaning quiz · postgraduate reading and translation words',
    wordCount: postgradWords.length
  },
  toefl: {
    id: 'toefl_core_v1',
    titleZh: '托福核心词汇卡组',
    titleEn: 'TOEFL core vocabulary deck',
    descriptionZh: '百词斩式选义复习 · 托福学术阅读高频词',
    descriptionEn: 'Baicizhan-style meaning quiz · TOEFL academic high-frequency words',
    wordCount: toeflWords.length
  }
};

/**
 * 当前考试模式是否已接入结构化词库。
 */
export const hasVocabularyDeck = (mode: ExamModeId) => Boolean(deckMetaByMode[mode]);

/**
 * 获取词库元信息。
 */
export const getVocabularyDeckMeta = (mode: ExamModeId): VocabularyDeckMeta | null =>
  deckMetaByMode[mode] ?? null;

/**
 * 按考试模式返回完整词表。
 */
export const getVocabularyEntries = (mode: ExamModeId): VocabularyEntry[] => {
  if (mode === 'cet4') return cet46.cet4_words;
  if (mode === 'cet6') return cet46.cet6_words;
  if (mode === 'ielts') return ieltsWords;
  if (mode === 'postgrad') return postgradWords;
  if (mode === 'toefl') return toeflWords;
  return [];
};

/**
 * 词条唯一 id（用于本地进度与错题记录）。
 */
export const getVocabularyEntryId = (mode: ExamModeId, word: string) => `${mode}:${word.toLowerCase()}`;
