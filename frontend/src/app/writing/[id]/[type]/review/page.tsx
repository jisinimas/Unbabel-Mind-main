'use client';

import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState, useCallback } from 'react';
import { ArrowRight, Home, Lightbulb, PenSquare, Sparkles } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { loadWritingPrompt, getTranslationRating, getWritingRating } from '@/utils/writing';
import {
  getWritingAnswersKey,
  getWritingReviewCopy,
  loadFreeWritingPrompt
} from '@/utils/writingFreePractice';
import { useTestPageTitle } from '@/utils/usePageTitle';
import { WritingRatingResponse } from '@/types/writing';
import WritingFreePractice from '@/components/WritingFreePractice';

export default function WritingReviewPage() {
  useTestPageTitle();
  const router = useRouter();
  const searchParams = useSearchParams();
  const params = useParams();
  const { user, loading } = useAuth();
  const { language } = useLanguage();
  const copy = getWritingReviewCopy(language);
  const { id, type } = params as { id: string; type: string };

  const [passageTitle, setPassageTitle] = useState('');
  const [passageContent, setPassageContent] = useState('');
  const [isFreeWriting, setIsFreeWriting] = useState(false);
  const [promptReady, setPromptReady] = useState(false);
  const [essay, setEssay] = useState('');
  const [rating, setRating] = useState<WritingRatingResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [essayLoading, setEssayLoading] = useState(false);
  const [error, setError] = useState('');
  const isTranslationTask = /翻译|translate|translation/i.test(`${passageTitle}\n${passageContent}`);

  useEffect(() => {
    if (!loading && !user) router.push('/login');
  }, [user, loading, router]);

  useEffect(() => {
    (async () => {
      const official = await loadWritingPrompt(id, type);
      const officialMissing =
        official.title === '' || official.content === 'Failed to load writing prompt.';
      const freePrompt = loadFreeWritingPrompt(id, type);
      const useFree =
        searchParams.get('mode') === 'free' || (officialMissing && Boolean(freePrompt));

      if (useFree && freePrompt) {
        setPassageTitle(freePrompt.title);
        setPassageContent(freePrompt.content);
        setIsFreeWriting(true);
        setPromptReady(true);
        return;
      }

      if (officialMissing) {
        setPromptReady(false);
        return;
      }

      setPassageTitle(official.title);
      setPassageContent(official.content);
      setIsFreeWriting(false);
      setPromptReady(true);
    })();
  }, [id, type, searchParams]);

  useEffect(() => {
    if (!user || !id || !type) return;

    setEssayLoading(true);
    setError('');
    const answersKey = getWritingAnswersKey(id, type);

    fetch(`/api/answers/essay/${user.id}/${id}/${type}`)
      .then(res => res.json())
      .then(data => {
        if (data.success && data.data) setEssay(data.data.essay_text);
        else {
          const saved = localStorage.getItem(answersKey);
          if (saved) setEssay(saved);
          else setError(copy.noEssayError);
        }
        setEssayLoading(false);
      })
      .catch(() => {
        const saved = localStorage.getItem(answersKey);
        if (saved) setEssay(saved);
        else setError(copy.loadEssayError);
        setEssayLoading(false);
      });
  }, [user, id, type, copy.loadEssayError, copy.noEssayError]);

  const getFeedback = useCallback(async () => {
    if (!essay || !passageContent) return;
    setIsLoading(true);
    setError('');
    try {
      const promptText = `${passageTitle}\n\n${passageContent}`;
      const result = isTranslationTask
        ? await getTranslationRating(essay, promptText, language)
        : await getWritingRating(essay, promptText, language);
      setRating(result);
    } catch {
      setError(copy.feedbackError);
    } finally {
      setIsLoading(false);
    }
  }, [essay, passageContent, passageTitle, language, copy.feedbackError, isTranslationTask]);

  useEffect(() => {
    if (essay && passageContent && promptReady && !rating && !isLoading && !error) {
      getFeedback();
    }
  }, [essay, passageContent, promptReady, rating, isLoading, error, getFeedback]);

  const handleNavigation = (direction: 'back' | 'next') => {
    if (direction === 'back') {
      router.push('/dashboard?tab=Writing');
      return;
    }
    const nextType = Number(type) + 1;
    if (nextType >= 1 && nextType <= 4) {
      router.push(`/writing/${id}/${nextType}/review`);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-black">
        <div className="text-xl text-white">{copy.loading}</div>
      </div>
    );
  }

  if (!user) return null;

  if (!promptReady) {
    return <WritingFreePractice quizId={id} questionType={type} />;
  }

  const wordTotal = essay.split(' ').filter(word => word.length > 0).length;
  const reviewLabels = isTranslationTask
    ? language === 'zh'
      ? {
          pageTitle: '翻译点评',
          stageLabel: '译文反馈',
          finalScore: '参考分',
          promptTitle: '翻译题目',
          essayTitle: '你的译文',
          analyzing: '正在分析你的译文…',
          bandDetail: '翻译四项点评',
          taskAchievement: '原意忠实',
          coherence: '信息完整',
          lexical: '表达自然',
          grammar: '语法准确',
          average: '平均分'
        }
      : {
          pageTitle: 'Translation review',
          stageLabel: 'Translation feedback',
          finalScore: 'Reference score',
          promptTitle: 'Translation task',
          essayTitle: 'Your translation',
          analyzing: 'Analyzing your translation…',
          bandDetail: 'Translation rubric',
          taskAchievement: 'Fidelity',
          coherence: 'Completeness',
          lexical: 'Natural expression',
          grammar: 'Grammar accuracy',
          average: 'Average'
        }
    : {
        pageTitle: copy.title(type),
        stageLabel: copy.stages[Number(type)] ?? copy.stages[1],
        finalScore: copy.finalScore,
        promptTitle: copy.promptTitle,
        essayTitle: copy.essayTitle,
        analyzing: copy.analyzing,
        bandDetail: copy.bandDetail,
        taskAchievement: copy.taskAchievement,
        coherence: copy.coherence,
        lexical: copy.lexical,
        grammar: copy.grammar,
        average: copy.average
      };
  const stageLabel = reviewLabels.stageLabel;
  const isLastSet = Number(type) >= 4;
  const referenceTranslationTitle = language === 'zh' ? '参考译文' : 'Reference translation';

  return (
    <div className="app-page min-h-screen text-slate-900">
      <div className="relative z-10 mx-auto max-w-6xl space-y-8 px-4 py-8">
          <header className="flex flex-col gap-6 surface-card p-5 sm:p-6 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => router.push('/dashboard?tab=Writing')}
                className="rounded-2xl border border-white/15 p-3 text-white/70 transition hover:border-white/40 hover:text-white"
                aria-label={copy.backDashboard}
              >
                <Home className="h-5 w-5" />
              </button>
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">{copy.reviewEyebrow}</p>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-semibold">{reviewLabels.pageTitle}</h1>
                  {isFreeWriting && (
                    <span className="rounded-full border border-sky-400/40 bg-sky-400/10 px-2 py-0.5 text-xs text-sky-200">
                      {copy.freeBadge}
                    </span>
                  )}
                </div>
                <p className="text-sm text-slate-600">{stageLabel}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-4 text-sm text-slate-700">
              <div className="rounded-2xl surface-muted px-4 py-3">
                <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">{copy.words}</p>
                <p className="text-3xl font-semibold text-slate-950">{wordTotal}</p>
              </div>
              <div className="rounded-2xl surface-muted px-4 py-3">
                <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">{reviewLabels.finalScore}</p>
                <p className="text-lg font-semibold text-slate-950">{rating?.finalScore ?? '-'}</p>
              </div>
            </div>
          </header>

          <section className="grid gap-4 rounded-[32px] surface-card p-6 backdrop-blur-xl ] md:grid-cols-3">
            <div className="flex items-center gap-3 rounded-2xl surface-panel px-4 py-3">
              <PenSquare className="h-5 w-5 text-amber-300" />
              <div>
                <p className="text-[11px] uppercase tracking-[0.4em] text-slate-500">{copy.stage}</p>
                <p className="text-base font-semibold text-slate-950">{stageLabel}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-2xl surface-panel px-4 py-3">
              <Sparkles className="h-5 w-5 text-sky-400" />
              <div>
                <p className="text-[11px] uppercase tracking-[0.4em] text-slate-500">{copy.focus}</p>
                <p className="text-base font-semibold text-slate-950">
                  {rating ? copy.focusReady : copy.focusPending}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-2xl surface-panel px-4 py-3">
              <Lightbulb className="h-5 w-5 text-emerald-300" />
              <div>
                <p className="text-[11px] uppercase tracking-[0.4em] text-slate-500">{copy.status}</p>
                <p className="text-base font-semibold text-slate-950">
                  {isLoading ? copy.statusAnalyzing : rating ? copy.statusReady : copy.statusRetry}
                </p>
              </div>
            </div>
          </section>

          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2.5fr)_minmax(0,2fr)_minmax(0,2fr)]">
            <div className="h-[80vh] overflow-y-auto rounded-[28px] surface-panel p-6 backdrop-blur-2xl shadow-[0_25px_60px_rgba(2,6,23,0.45)]">
              <h2 className="mb-4 text-xl font-semibold text-slate-950">{reviewLabels.promptTitle}</h2>
              <h3 className="mb-3 text-lg font-semibold text-slate-950">{passageTitle}</h3>
              <div className="whitespace-pre-wrap text-sm text-slate-700">{passageContent}</div>
            </div>
            <div className="h-[80vh] overflow-y-auto rounded-[28px] surface-panel p-6 backdrop-blur-2xl shadow-[0_25px_60px_rgba(2,6,23,0.45)]">
              <h2 className="mb-4 text-xl font-semibold text-slate-950">{reviewLabels.essayTitle}</h2>
              {essayLoading ? (
                <div className="flex h-32 items-center justify-center text-slate-600">{copy.loadingEssay}</div>
              ) : essay ? (
                <div>
                  <div className="mb-4 whitespace-pre-wrap text-sm text-slate-700">{essay}</div>
                  <div className="text-xs text-slate-600">
                    {copy.words}: {wordTotal}
                  </div>
                </div>
              ) : (
                <div className="mt-4 text-center text-slate-500">{copy.noEssay}</div>
              )}
            </div>
            <div className="h-[80vh] overflow-y-auto rounded-[28px] surface-panel p-6 backdrop-blur-2xl shadow-[0_25px_60px_rgba(2,6,23,0.45)]">
              <h2 className="mb-4 text-xl font-semibold text-slate-950">{copy.feedbackTitle}</h2>
              {isLoading ? (
                <div className="flex h-32 items-center justify-center text-slate-600">{reviewLabels.analyzing}</div>
              ) : rating ? (
                <div className="space-y-4 text-sm text-slate-700">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <h3 className="mb-2 font-semibold text-slate-950">{reviewLabels.bandDetail}</h3>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span>{reviewLabels.taskAchievement}</span>
                        <span className="font-semibold text-slate-950">{rating.rating.taskAchievement}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>{reviewLabels.coherence}</span>
                        <span className="font-semibold text-slate-950">{rating.rating.coherenceCohesion}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>{reviewLabels.lexical}</span>
                        <span className="font-semibold text-slate-950">{rating.rating.lexicalResource}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>{reviewLabels.grammar}</span>
                        <span className="font-semibold text-slate-950">{rating.rating.grammaticalRangeAccuracy}</span>
                      </div>
                      <div className="mt-3 flex justify-between border-t border-white/10 pt-3 font-bold">
                        <span>{reviewLabels.finalScore}</span>
                        <span className="text-amber-300">{rating.finalScore}</span>
                      </div>
                      <p className="text-xs text-slate-500">
                        {reviewLabels.average}: {rating.averageScore.toFixed(1)}
                      </p>
                    </div>
                  </div>
                  {isTranslationTask && (
                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-950">
                      <h3 className="mb-2 font-semibold">{referenceTranslationTitle}</h3>
                      <div className="whitespace-pre-wrap leading-7">
                        {rating.referenceTranslation ||
                          (language === 'zh'
                            ? '参考译文暂不可用。'
                            : 'Reference translation is temporarily unavailable.')}
                      </div>
                    </div>
                  )}
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <h3 className="mb-2 font-semibold text-slate-950">{copy.detailedFeedback}</h3>
                    <div className="whitespace-pre-wrap">{rating.feedback}</div>
                  </div>
                  <p className="text-xs italic text-slate-500">{copy.aiByline}</p>
                </div>
              ) : error ? (
                <div className="text-center text-rose-600">
                  <div className="mb-2">{error}</div>
                  <button
                    type="button"
                    onClick={getFeedback}
                    disabled={isLoading}
                    className="inline-flex items-center gap-2 rounded-2xl border border-white/10 px-4 py-2 text-sm text-white/80 transition hover:border-white/40 hover:text-white disabled:opacity-50"
                  >
                    {copy.retry}
                  </button>
                </div>
              ) : (
                <div className="mt-4 text-center text-slate-500">{copy.noFeedback}</div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => handleNavigation('back')}
              className="inline-flex items-center gap-2 rounded-full surface-card px-6 py-2 text-sm font-medium text-white/80 transition hover:border-white/40 hover:text-white"
            >
              {copy.backDashboard}
            </button>
            <button
              type="button"
              onClick={() => handleNavigation('next')}
              disabled={isLastSet}
              className={`inline-flex items-center gap-2 rounded-full border px-6 py-2 text-sm font-semibold transition ${
                isLastSet
                  ? 'cursor-not-allowed border-white/5 text-white/40'
                  : 'border-slate-200 bg-slate-950 text-white hover:bg-slate-800'
              }`}
            >
              {copy.nextExercise}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
      </div>
    </div>
  );
}
