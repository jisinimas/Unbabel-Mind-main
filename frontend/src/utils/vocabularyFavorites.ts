import type { ExamModeId } from '@/types/learning';
import type { SavedVocabularyWord, VocabularyEntry } from '@/types/vocabulary';
import { getVocabularyEntryId } from '@/data/vocabulary';

const FAVORITES_KEY = 'english-atlas-vocabulary-favorites';
export const FAVORITES_CHANGED_EVENT = 'vocabulary-favorites-changed';

const readFavorites = (): SavedVocabularyWord[] => {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(FAVORITES_KEY);
    return raw ? (JSON.parse(raw) as SavedVocabularyWord[]) : [];
  } catch {
    return [];
  }
};

const writeFavorites = (items: SavedVocabularyWord[]) => {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event(FAVORITES_CHANGED_EVENT));
};

/**
 * 读取全部收藏单词（跨四六级/雅思轨道）。
 */
export const loadVocabularyFavorites = () => readFavorites();

/**
 * 判断单词是否已收藏。
 */
export const isVocabularyFavorite = (mode: ExamModeId, word: string) =>
  readFavorites().some(item => item.id === getVocabularyEntryId(mode, word));

/**
 * 收藏单词。
 */
export const addVocabularyFavorite = (mode: ExamModeId, entry: VocabularyEntry): SavedVocabularyWord => {
  const id = getVocabularyEntryId(mode, entry.word);
  const existing = readFavorites();
  const found = existing.find(item => item.id === id);
  if (found) return found;

  const saved: SavedVocabularyWord = {
    id,
    mode,
    word: entry.word,
    phonetic: entry.phonetic,
    meaning: entry.meaning,
    tag: entry.tag,
    savedAt: new Date().toISOString()
  };

  writeFavorites([saved, ...existing]);
  return saved;
};

/**
 * 取消收藏。
 */
export const removeVocabularyFavorite = (id: string) => {
  writeFavorites(readFavorites().filter(item => item.id !== id));
};

/**
 * 切换收藏状态，返回切换后是否已收藏。
 */
export const toggleVocabularyFavorite = (mode: ExamModeId, entry: VocabularyEntry) => {
  const id = getVocabularyEntryId(mode, entry.word);
  if (isVocabularyFavorite(mode, entry.word)) {
    removeVocabularyFavorite(id);
    return false;
  }
  addVocabularyFavorite(mode, entry);
  return true;
};

/** AI 组合生成单次最多使用的收藏词数 */
export const MAX_WORDS_FOR_COMPOSITION = 30;

/**
 * 取用于 AI 组合的收藏词（按收藏时间倒序，最多 30 个）。
 */
export const getFavoritesForComposition = (limit = MAX_WORDS_FOR_COMPOSITION) =>
  loadVocabularyFavorites().slice(0, limit);

/**
 * 在生成文本中高亮收藏词（简单不区分大小写匹配）。
 */
export const highlightFavoriteWords = (text: string, words: string[]) => {
  if (!text || words.length === 0) return text;

  let result = text;
  const sorted = [...words].sort((a, b) => b.length - a.length);

  sorted.forEach(word => {
    const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`\\b(${escaped})\\b`, 'gi');
    result = result.replace(regex, '⟦$1⟧');
  });

  return result;
};

/**
 * 将 ⟦word⟧ 标记渲染为 React 可用的分段（供组件 map）。
 */
export const splitHighlightedText = (text: string) => {
  const parts = text.split(/(⟦[^⟧]+⟧)/g).filter(Boolean);
  return parts.map(part => {
    if (part.startsWith('⟦') && part.endsWith('⟧')) {
      return { type: 'highlight' as const, text: part.slice(1, -1) };
    }
    return { type: 'plain' as const, text: part };
  });
};
