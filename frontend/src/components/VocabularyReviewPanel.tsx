'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, RotateCcw, Sparkles, Star, Volume2, XCircle } from 'lucide-react';
import { FastLink } from '@/components/ui/FastLink';
import { PracticePageShell } from '@/components/ui/PracticePageShell';
import { VocabularySubnav } from '@/components/VocabularySubnav';
import {
  getVocabularyDeckMeta,
  getVocabularyEntries,
  getVocabularyEntryId
} from '@/data/vocabulary';
import type { ExamModeId } from '@/types/learning';
import { addPracticeRecord } from '@/utils/practiceRecords';
import { getPracticeBenchmarkAccuracy } from '@/utils/practiceAnalytics';
import {
  buildVocabularyReviewSession,
  estimateVocabularyMinutes,
  loadVocabularyProgress,
  markVocabularyWord
} from '@/utils/vocabularyReview';
import {
  FAVORITES_CHANGED_EVENT,
  isVocabularyFavorite,
  loadVocabularyFavorites,
  toggleVocabularyFavorite
} from '@/utils/vocabularyFavorites';

type VocabularyReviewPanelProps = {
  language: 'zh' | 'en';
  mode: ExamModeId;
};

const BATCH_OPTIONS = [10, 20, 30] as const;

const getCopy = (language: 'zh' | 'en') =>
  language === 'zh'
    ? {
        eyebrow: '词汇卡组',
        pickBatch: '本轮词量',
        start: '开始复习',
        prompt: '选择正确的中文释义',
        reveal: '看答案',
        next: '下一词',
        finish: '完成本轮',
        correct: '认识',
        wrong: '记错了',
        progress: '进度',
        mastered: '已掌握',
        toReview: '待复习',
        sessionDone: '本轮复习完成',
        accuracy: '正确率',
        restart: '再来一轮',
        backDashboard: '返回工作台',
        emptyDeck: '当前模式暂无词库，请从工作台切换四六级或雅思轨道。',
        wordsUnit: '词',
        favorite: '收藏',
        favorited: '已收藏',
        openCollection: '打开收藏本'
      }
    : {
        eyebrow: 'Vocabulary deck',
        pickBatch: 'Words this round',
        start: 'Start review',
        prompt: 'Pick the correct meaning',
        reveal: 'Show answer',
        next: 'Next word',
        finish: 'Finish round',
        correct: 'Got it',
        wrong: 'Missed it',
        progress: 'Progress',
        mastered: 'Mastered',
        toReview: 'To review',
        sessionDone: 'Round complete',
        accuracy: 'Accuracy',
        restart: 'Another round',
        backDashboard: 'Back to workspace',
        emptyDeck: 'No deck for this track. Switch to CET-4, CET-6, or IELTS on the dashboard.',
        wordsUnit: 'words',
        favorite: 'Save',
        favorited: 'Saved',
        openCollection: 'Open collection'
      };

/**
 * 百词斩式选义复习：看单词 → 四选一释义 → 认识/错题回炉。
 */
export function VocabularyReviewPanel({ language, mode }: VocabularyReviewPanelProps) {
  const copy = useMemo(() => getCopy(language), [language]);
  const meta = getVocabularyDeckMeta(mode);
  const allEntries = useMemo(() => getVocabularyEntries(mode), [mode]);
  const progress = useMemo(() => loadVocabularyProgress(mode), [mode]);

  const [batchSize, setBatchSize] = useState<number>(20);
  const [session, setSession] = useState<ReturnType<typeof buildVocabularyReviewSession> | null>(null);
  const [index, setIndex] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongIds, setWrongIds] = useState<string[]>([]);
  const [finished, setFinished] = useState(false);
  const [favoriteCount, setFavoriteCount] = useState(0);
  const [wordFavorited, setWordFavorited] = useState(false);

  const current = session?.[index] ?? null;
  const total = session?.length ?? 0;

  useEffect(() => {
    const sync = () => setFavoriteCount(loadVocabularyFavorites().length);
    sync();
    window.addEventListener(FAVORITES_CHANGED_EVENT, sync);
    return () => window.removeEventListener(FAVORITES_CHANGED_EVENT, sync);
  }, []);

  useEffect(() => {
    if (!current) return;
    setWordFavorited(isVocabularyFavorite(mode, current.entry.word));
  }, [current, mode]);

  const startSession = useCallback(() => {
    const items = buildVocabularyReviewSession(mode, allEntries, batchSize);
    setSession(items);
    setIndex(0);
    setSelectedId(null);
    setRevealed(false);
    setCorrectCount(0);
    setWrongIds([]);
    setFinished(false);
  }, [allEntries, batchSize, mode]);

  const finishSession = useCallback(
    (finalCorrect: number, finalWrongIds: string[]) => {
      setFinished(true);
      if (!meta || total === 0) return;

      addPracticeRecord({
        examType: mode,
        section: 'vocabulary',
        source: `${meta.id} · ${language === 'zh' ? meta.titleZh : meta.titleEn}`,
        difficulty: 'foundation',
        baselineAccuracy: getPracticeBenchmarkAccuracy('vocabulary', 'foundation'),
        totalQuestions: total,
        correctCount: finalCorrect,
        accuracy: total > 0 ? finalCorrect / total : 0,
        wrongQuestionIds: finalWrongIds,
        durationSeconds: estimateVocabularyMinutes(total) * 60
      });
    },
    [language, meta, mode, total]
  );

  const goNext = useCallback(() => {
    if (!session) return;

    if (index >= session.length - 1) {
      finishSession(correctCount, wrongIds);
      return;
    }

    setIndex(prev => prev + 1);
    setSelectedId(null);
    setRevealed(false);
  }, [correctCount, finishSession, index, session, wrongIds]);

  const handleChoice = (choiceId: string, isCorrect: boolean) => {
    if (!current || selectedId || revealed) return;

    setSelectedId(choiceId);
    setRevealed(true);

    const entryId = getVocabularyEntryId(mode, current.entry.word);
    if (isCorrect) {
      setCorrectCount(prev => prev + 1);
      markVocabularyWord(mode, entryId, true);
    } else {
      setWrongIds(prev => [...prev, entryId]);
      markVocabularyWord(mode, entryId, false);
    }
  };

  const handleReveal = () => {
    if (!current || revealed) return;
    setRevealed(true);
    const entryId = getVocabularyEntryId(mode, current.entry.word);
    setWrongIds(prev => (prev.includes(entryId) ? prev : [...prev, entryId]));
    markVocabularyWord(mode, entryId, false);
  };

  const handleToggleFavorite = () => {
    if (!current) return;
    const saved = toggleVocabularyFavorite(mode, current.entry);
    setWordFavorited(saved);
    setFavoriteCount(loadVocabularyFavorites().length);
  };

  if (!meta || allEntries.length === 0) {
    return (
      <PracticePageShell eyebrow={copy.eyebrow} title={copy.emptyDeck}>
        <div className="surface-card p-6 text-sm text-slate-600">
          <p>{copy.emptyDeck}</p>
          <FastLink href="/dashboard" className="mt-4 inline-flex text-sm font-semibold text-sky-700">
            {copy.backDashboard}
          </FastLink>
        </div>
      </PracticePageShell>
    );
  }

  if (!session) {
    return (
      <PracticePageShell
        eyebrow={copy.eyebrow}
        title={language === 'zh' ? meta.titleZh : meta.titleEn}
        subtitle={language === 'zh' ? meta.descriptionZh : meta.descriptionEn}
        stats={[
          {
            label: copy.mastered,
            value: progress.known.size,
            icon: <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          },
          {
            label: copy.toReview,
            value: progress.wrong.size,
            icon: <XCircle className="h-4 w-4 text-amber-600" />
          },
          {
            label: language === 'zh' ? '词库总量' : 'Deck size',
            value: meta.wordCount,
            icon: <Sparkles className="h-4 w-4 text-sky-600" />
          }
        ]}
      >
        <VocabularySubnav language={language} mode={mode} active="review" favoriteCount={favoriteCount} />
        <section className="mt-4 surface-card p-6">
          <p className="text-sm font-medium text-slate-700">{copy.pickBatch}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {BATCH_OPTIONS.filter(size => size <= allEntries.length).map(size => {
              const active = batchSize === size;
              return (
                <button
                  key={size}
                  type="button"
                  onClick={() => setBatchSize(size)}
                  className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${
                    active
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                  }`}
                >
                  {size} {copy.wordsUnit}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={startSession}
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            <Sparkles className="h-4 w-4" />
            {copy.start}
          </button>
          {favoriteCount > 0 && (
            <FastLink
              href={`/vocabulary/collection?mode=${mode}`}
              className="ml-3 inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800"
            >
              <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
              {copy.openCollection} ({favoriteCount})
            </FastLink>
          )}
        </section>
      </PracticePageShell>
    );
  }

  if (finished) {
    const accuracy = total > 0 ? Math.round((correctCount / total) * 100) : 0;
    return (
      <PracticePageShell
        eyebrow={copy.eyebrow}
        title={copy.sessionDone}
        subtitle={`${correctCount}/${total} · ${accuracy}%`}
      >
        <section className="surface-card p-6 text-center">
          <p className="text-4xl font-semibold text-emerald-600">{accuracy}%</p>
          <p className="mt-2 text-sm text-slate-600">
            {copy.correct}: {correctCount} · {copy.wrong}: {total - correctCount}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={startSession}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white"
            >
              <RotateCcw className="h-4 w-4" />
              {copy.restart}
            </button>
            <FastLink href="/dashboard" className="inline-flex items-center rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700">
              {copy.backDashboard}
            </FastLink>
          </div>
        </section>
      </PracticePageShell>
    );
  }

  if (!current) return null;

  const progressPercent = total > 0 ? Math.round(((index + (revealed ? 1 : 0)) / total) * 100) : 0;

  return (
    <PracticePageShell
      eyebrow={copy.eyebrow}
      title={language === 'zh' ? meta.titleZh : meta.titleEn}
      stats={[
        {
          label: copy.progress,
          value: `${index + 1}/${total}`,
          icon: <Sparkles className="h-4 w-4 text-sky-600" />
        },
        {
          label: copy.correct,
          value: correctCount,
          icon: <CheckCircle2 className="h-4 w-4 text-emerald-600" />
        }
      ]}
    >
      <VocabularySubnav language={language} mode={mode} active="review" favoriteCount={favoriteCount} />
      <div className="mb-4 h-2 overflow-hidden rounded-full bg-slate-100">
        <div
          className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-sky-500 transition-[width] duration-300"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      <section className="surface-card overflow-hidden">
        <div className="relative border-b border-slate-100 bg-gradient-to-br from-emerald-50 to-sky-50 px-6 py-10 text-center">
          <button
            type="button"
            onClick={handleToggleFavorite}
            className={`absolute right-4 top-4 inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
              wordFavorited
                ? 'border-amber-300 bg-amber-50 text-amber-800'
                : 'border-slate-200 bg-white text-slate-600 hover:border-amber-200'
            }`}
            aria-pressed={wordFavorited}
          >
            <Star className={`h-3.5 w-3.5 ${wordFavorited ? 'fill-amber-400 text-amber-500' : ''}`} />
            {wordFavorited ? copy.favorited : copy.favorite}
          </button>
          <p className="text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">{current.entry.word}</p>
          {current.entry.phonetic ? (
            <p className="mt-2 inline-flex items-center justify-center gap-1.5 text-sm text-slate-500">
              <Volume2 className="h-4 w-4" />
              {current.entry.phonetic}
            </p>
          ) : null}
          {current.entry.tag ? (
            <p className="mt-3 text-xs text-emerald-700">{current.entry.tag}</p>
          ) : null}
        </div>

        <div className="p-5 sm:p-6">
          <p className="text-center text-xs font-semibold uppercase tracking-wide text-slate-500">{copy.prompt}</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {current.choices.map(choice => {
              const picked = selectedId === choice.id;
              const showResult = revealed;
              const isCorrectChoice = choice.isCorrect;
              let className =
                'rounded-xl border px-4 py-4 text-left text-sm leading-6 transition active:scale-[0.98] ';

              if (!showResult) {
                className += 'border-slate-200 bg-white hover:border-sky-300 hover:bg-sky-50/50 cursor-pointer';
              } else if (isCorrectChoice) {
                className += 'border-emerald-300 bg-emerald-50 text-emerald-900';
              } else if (picked) {
                className += 'border-rose-300 bg-rose-50 text-rose-900';
              } else {
                className += 'border-slate-200 bg-slate-50 text-slate-500';
              }

              return (
                <button
                  key={choice.id}
                  type="button"
                  disabled={revealed}
                  onClick={() => handleChoice(choice.id, choice.isCorrect)}
                  className={className}
                >
                  {choice.meaning}
                </button>
              );
            })}
          </div>

          {revealed && (
            <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-7 text-slate-700">
              {current.entry.meaning}
            </div>
          )}

          <div className="mt-5 flex flex-wrap gap-2">
            {!revealed && (
              <button
                type="button"
                onClick={handleReveal}
                className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-800"
              >
                {copy.reveal}
              </button>
            )}
            {revealed && (
              <button
                type="button"
                onClick={goNext}
                className="rounded-lg bg-slate-950 px-4 py-2 text-sm font-semibold text-white"
              >
                {index >= total - 1 ? copy.finish : copy.next}
              </button>
            )}
          </div>
        </div>
      </section>
    </PracticePageShell>
  );
}
