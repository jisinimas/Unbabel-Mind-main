import type { ExamModeId } from '@/types/learning';
import type { VocabularyChoice, VocabularyEntry, VocabularyReviewItem } from '@/types/vocabulary';
import { getVocabularyEntryId } from '@/data/vocabulary';

const PROGRESS_KEY = 'english-atlas-vocabulary-progress';

type VocabularyProgressStore = Record<string, { known: string[]; wrong: string[] }>;

const readProgressStore = (): VocabularyProgressStore => {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(PROGRESS_KEY);
    return raw ? (JSON.parse(raw) as VocabularyProgressStore) : {};
  } catch {
    return {};
  }
};

const writeProgressStore = (store: VocabularyProgressStore) => {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(store));
};

/**
 * 读取某模式下的已掌握 / 待复习词 id。
 */
export const loadVocabularyProgress = (mode: ExamModeId) => {
  const bucket = readProgressStore()[mode] ?? { known: [], wrong: [] };
  return {
    known: new Set(bucket.known),
    wrong: new Set(bucket.wrong)
  };
};

/**
 * 更新单词掌握状态。
 */
export const markVocabularyWord = (mode: ExamModeId, entryId: string, mastered: boolean) => {
  const store = readProgressStore();
  const bucket = store[mode] ?? { known: [], wrong: [] };
  const known = new Set(bucket.known);
  const wrong = new Set(bucket.wrong);

  if (mastered) {
    known.add(entryId);
    wrong.delete(entryId);
  } else {
    wrong.add(entryId);
    known.delete(entryId);
  }

  store[mode] = {
    known: [...known],
    wrong: [...wrong]
  };
  writeProgressStore(store);
};

const shuffle = <T,>(items: T[]) => {
  const next = [...items];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
};

const truncateMeaning = (meaning: string, max = 48) =>
  meaning.length <= max ? meaning : `${meaning.slice(0, max)}…`;

/**
 * 为单词生成四选一释义（百词斩选义模式）。
 */
export const buildMeaningChoices = (entry: VocabularyEntry, pool: VocabularyEntry[]): VocabularyChoice[] => {
  const distractors = shuffle(
    pool.filter(item => item.word.toLowerCase() !== entry.word.toLowerCase())
  ).slice(0, 3);

  const choices: VocabularyChoice[] = [
    {
      id: 'correct',
      meaning: truncateMeaning(entry.meaning, 56),
      isCorrect: true
    },
    ...distractors.map((item, index) => ({
      id: `distractor-${index}`,
      meaning: truncateMeaning(item.meaning, 56),
      isCorrect: false
    }))
  ];

  return shuffle(choices);
};

/**
 * 组装一轮复习队列：优先错题，其次新词，默认每轮最多 batchSize 个。
 */
export const buildVocabularyReviewSession = (
  mode: ExamModeId,
  entries: VocabularyEntry[],
  batchSize = 20
): VocabularyReviewItem[] => {
  const { known, wrong } = loadVocabularyProgress(mode);

  const wrongFirst = entries.filter(entry => wrong.has(getVocabularyEntryId(mode, entry.word)));
  const unseen = entries.filter(
    entry =>
      !known.has(getVocabularyEntryId(mode, entry.word)) &&
      !wrong.has(getVocabularyEntryId(mode, entry.word))
  );
  const reviewKnown = entries.filter(entry => known.has(getVocabularyEntryId(mode, entry.word)));

  const ordered = shuffle([...wrongFirst, ...unseen, ...reviewKnown]).slice(0, batchSize);

  return ordered.map(entry => ({
    entry,
    choices: buildMeaningChoices(entry, entries)
  }));
};

/**
 * 根据批次大小给出推荐练习时长（分钟）。
 */
export const estimateVocabularyMinutes = (count: number) => Math.max(5, Math.ceil(count * 0.6));
