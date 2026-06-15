'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Loader2, Sparkles, Star, Trash2, Wand2 } from 'lucide-react';
import { PracticePageShell } from '@/components/ui/PracticePageShell';
import { VocabularySubnav } from '@/components/VocabularySubnav';
import { buildVocabularyCompositionPrompt } from '@/data/aiPrompts';
import { getVocabularyDeckMeta } from '@/data/vocabulary';
import { getTrackByMode } from '@/data/englishLearning';
import type { ExamModeId } from '@/types/learning';
import type { SavedVocabularyWord, VocabularyCompositionFormat } from '@/types/vocabulary';
import { generateAiText } from '@/utils/aiClient';
import {
  FAVORITES_CHANGED_EVENT,
  highlightFavoriteWords,
  loadVocabularyFavorites,
  MAX_WORDS_FOR_COMPOSITION,
  removeVocabularyFavorite,
  splitHighlightedText
} from '@/utils/vocabularyFavorites';
import { checkTokenAndWarn } from '@/utils/tokenCheck';

type VocabularyCollectionPanelProps = {
  language: 'zh' | 'en';
  mode: ExamModeId;
};

const FORMAT_OPTIONS: VocabularyCompositionFormat[] = ['sentence', 'paragraph', 'article'];

const getCopy = (language: 'zh' | 'en') =>
  language === 'zh'
    ? {
        eyebrow: '词汇收藏本',
        title: '我的收藏单词',
        subtitle: '收藏后在复习中点击 ★；AI 会把全部收藏词组合成句子或短文。',
        empty: '还没有收藏单词。去词汇复习页，点击 ★ 收藏想练的词。',
        generate: 'AI 组合生成',
        generating: 'AI 正在写作…',
        formatSentence: '一句话',
        formatParagraph: '一段话',
        formatArticle: '小短文',
        remove: '移除',
        tokenMissing: '请先在 Profile 配置 AI Token。',
        needWords: '请先收藏至少 2 个单词再生成。',
        tooMany: `单次最多组合 ${MAX_WORDS_FOR_COMPOSITION} 个词，将使用前 ${MAX_WORDS_FOR_COMPOSITION} 个。`,
        resultTitle: 'AI 组合结果',
        wordList: '收藏列表',
        examContext: '考试语境'
      }
    : {
        eyebrow: 'Vocabulary collection',
        title: 'Saved words',
        subtitle: 'Star words during review; AI weaves all saved words into sentences or passages.',
        empty: 'No saved words yet. Star words on the review page.',
        generate: 'Generate with AI',
        generating: 'AI is writing…',
        formatSentence: 'One sentence',
        formatParagraph: 'One paragraph',
        formatArticle: 'Short article',
        remove: 'Remove',
        tokenMissing: 'Configure your AI token in Profile first.',
        needWords: 'Save at least 2 words before generating.',
        tooMany: `Up to ${MAX_WORDS_FOR_COMPOSITION} words per run; using the first ${MAX_WORDS_FOR_COMPOSITION}.`,
        resultTitle: 'AI composition',
        wordList: 'Saved list',
        examContext: 'Exam context'
      };

const formatLabel = (format: VocabularyCompositionFormat, language: 'zh' | 'en') => {
  const copy = getCopy(language);
  if (format === 'sentence') return copy.formatSentence;
  if (format === 'paragraph') return copy.formatParagraph;
  return copy.formatArticle;
};

/**
 * 收藏本：管理收藏词 + AI 组合造句/成文。
 */
export function VocabularyCollectionPanel({ language, mode }: VocabularyCollectionPanelProps) {
  const copy = useMemo(() => getCopy(language), [language]);
  const meta = getVocabularyDeckMeta(mode);
  const track = getTrackByMode(mode);

  const [favorites, setFavorites] = useState<SavedVocabularyWord[]>([]);
  const [format, setFormat] = useState<VocabularyCompositionFormat>('paragraph');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState('');

  const refresh = useCallback(() => {
    setFavorites(loadVocabularyFavorites());
  }, []);

  useEffect(() => {
    refresh();
    const handler = () => refresh();
    window.addEventListener(FAVORITES_CHANGED_EVENT, handler);
    return () => window.removeEventListener(FAVORITES_CHANGED_EVENT, handler);
  }, [refresh]);

  const compositionWords = useMemo(() => favorites.slice(0, MAX_WORDS_FOR_COMPOSITION), [favorites]);
  const highlightWords = useMemo(() => compositionWords.map(item => item.word), [compositionWords]);

  const handleGenerate = async () => {
    if (compositionWords.length < 2) {
      setError(copy.needWords);
      return;
    }

    setLoading(true);
    setError('');
    setResult('');

    try {
      const hasToken = await checkTokenAndWarn();
      if (!hasToken) {
        setError(copy.tokenMissing);
        return;
      }

      const prompt = buildVocabularyCompositionPrompt({
        words: compositionWords.map(item => ({ word: item.word, meaning: item.meaning })),
        format,
        language,
        examContext: track.name
      });

      const text = await generateAiText(prompt.userPrompt, {
        task: 'vocabulary-composition',
        systemPrompt: prompt.systemPrompt
      });

      setResult(text.trim());
    } catch (generateError) {
      const message = generateError instanceof Error ? generateError.message : '';
      setError(/token|401|403/i.test(message) ? copy.tokenMissing : message || 'Generation failed');
    } finally {
      setLoading(false);
    }
  };

  const highlightedParts = useMemo(() => {
    if (!result) return [];
    return splitHighlightedText(highlightFavoriteWords(result, highlightWords));
  }, [highlightWords, result]);

  return (
    <PracticePageShell
      eyebrow={copy.eyebrow}
      title={copy.title}
      subtitle={copy.subtitle}
      stats={[
        {
          label: copy.wordList,
          value: favorites.length,
          icon: <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
        },
        {
          label: copy.examContext,
          value: track.name,
          icon: <Sparkles className="h-4 w-4 text-sky-600" />
        }
      ]}
    >
      <VocabularySubnav language={language} mode={mode} active="collection" favoriteCount={favorites.length} />

      {favorites.length === 0 ? (
        <section className="mt-4 surface-card p-6 text-sm text-slate-600">{copy.empty}</section>
      ) : (
        <>
          <section className="mt-4 surface-card p-5">
            <p className="text-sm font-semibold text-slate-800">{copy.wordList}</p>
            <ul className="mt-3 max-h-64 space-y-2 overflow-y-auto">
              {favorites.map(item => (
                <li
                  key={item.id}
                  className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-950">
                      {item.word}
                      <span className="ml-2 text-xs font-normal text-slate-500">{item.phonetic}</span>
                    </p>
                    <p className="mt-0.5 text-xs leading-5 text-slate-600">{item.meaning}</p>
                    <p className="mt-1 text-[10px] uppercase tracking-wide text-slate-400">{item.mode}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeVocabularyFavorite(item.id)}
                    className="shrink-0 rounded-lg border border-slate-200 bg-white p-2 text-slate-500 transition hover:border-rose-200 hover:text-rose-600"
                    aria-label={copy.remove}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section className="mt-4 surface-card p-5">
            <p className="text-sm font-semibold text-slate-800">{copy.generate}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {FORMAT_OPTIONS.map(option => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setFormat(option)}
                  className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${
                    format === option
                      ? 'border-violet-300 bg-violet-50 text-violet-800'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                  }`}
                >
                  {formatLabel(option, language)}
                </button>
              ))}
            </div>

            {favorites.length > MAX_WORDS_FOR_COMPOSITION && (
              <p className="mt-3 text-xs text-amber-700">{copy.tooMany}</p>
            )}

            <button
              type="button"
              disabled={loading || compositionWords.length < 2}
              onClick={() => void handleGenerate()}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
              {loading ? copy.generating : copy.generate}
            </button>

            {error && <p className="mt-3 text-sm text-rose-600">{error}</p>}
          </section>

          {result && (
            <section className="mt-4 surface-card p-5">
              <p className="text-sm font-semibold text-slate-800">{copy.resultTitle}</p>
              <div className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-800">
                {highlightedParts.map((part, index) =>
                  part.type === 'highlight' ? (
                    <mark key={index} className="rounded bg-amber-200 px-0.5 font-semibold text-amber-950">
                      {part.text}
                    </mark>
                  ) : (
                    <span key={index}>{part.text}</span>
                  )
                )}
              </div>
            </section>
          )}
        </>
      )}

      {meta && favorites.length === 0 && (
        <p className="mt-2 text-xs text-slate-500">
          {language === 'zh' ? meta.titleZh : meta.titleEn}
        </p>
      )}
    </PracticePageShell>
  );
}
