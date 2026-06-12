'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, CheckCircle2, Clock, Loader2, Sparkles, X } from 'lucide-react';
import { FastLink } from '@/components/ui/FastLink';
import { getQuestionBankItemHref, getQuestionBankSectionLabel } from '@/data/questionBank';
import type { ExamModeId, LearningProfile, StudyPathPlan } from '@/types/learning';
import type { DailyTaskRecommendation, SelectedPathItem } from '@/types/dailyStudyTask';
import { DAILY_MINUTE_OPTIONS } from '@/types/dailyStudyTask';
import { markPathItemComplete } from '@/utils/dailyCheckins';
import { getDailyTaskRecommendations, getDifficultyLabel } from '@/utils/dailyStudyTask';
import { localize } from '@/utils/localize';
import { getQuestionBankPracticeRoute, resolvePracticeRoute } from '@/utils/resourcePracticeRoutes';
import { checkTokenAndWarn } from '@/utils/tokenCheck';

type DailyStudyTaskPanelProps = {
  language: 'zh' | 'en';
  mode: ExamModeId;
  profile: LearningProfile;
  plan: StudyPathPlan | null;
  pathItem: SelectedPathItem;
  defaultMinutes: number;
  isCompletedToday: boolean;
  onClose: () => void;
  onCheckin: () => void;
};

const getCopy = (language: 'zh' | 'en') =>
  language === 'zh'
    ? {
        title: '今日学习任务',
        minutes: '今日可学习时长',
        recommend: '推荐题量',
        generating: '正在匹配题库…',
        empty: '当前轨道暂无可用题库，可先进入通用练习。',
        startPractice: '开始第一套练习',
        browsePractice: '进入练习',
        markDone: '标记今日任务完成',
        checkedIn: '今日已打卡',
        total: (questions: number, minutes: number) => `共 ${questions} 题 · 约 ${minutes} 分钟`,
        ai: 'AI 推荐',
        local: '本地规则'
      }
    : {
        title: "Today's study task",
        minutes: 'Available minutes today',
        recommend: 'Recommended sets',
        generating: 'Matching question bank…',
        empty: 'No question bank items yet. Open general practice instead.',
        startPractice: 'Start first practice set',
        browsePractice: 'Open practice',
        markDone: 'Mark today as complete',
        checkedIn: 'Checked in today',
        total: (questions: number, minutes: number) => `${questions} questions · about ${minutes} min`,
        ai: 'AI',
        local: 'Local rules'
      };

/**
 * 学习路径点击后的当日任务面板：时长选择、题库推荐、打卡。
 */
export function DailyStudyTaskPanel({
  language,
  mode,
  profile,
  plan,
  pathItem,
  defaultMinutes,
  isCompletedToday,
  onClose,
  onCheckin
}: DailyStudyTaskPanelProps) {
  const copy = getCopy(language);
  const [minutesToday, setMinutesToday] = useState(
    DAILY_MINUTE_OPTIONS.includes(defaultMinutes as (typeof DAILY_MINUTE_OPTIONS)[number])
      ? defaultMinutes
      : 35
  );
  const [recommendation, setRecommendation] = useState<DailyTaskRecommendation | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const loadRecommendation = useCallback(async () => {
    setIsLoading(true);
    try {
      const hasToken = await checkTokenAndWarn();
      const result = await getDailyTaskRecommendations({
        mode,
        profile,
        pathItem,
        minutesBudget: minutesToday,
        plan,
        language,
        useAi: hasToken
      });
      setRecommendation(result);
    } finally {
      setIsLoading(false);
    }
  }, [language, minutesToday, mode, pathItem, plan, profile]);

  useEffect(() => {
    void loadRecommendation();
  }, [loadRecommendation]);

  const handleCheckin = () => {
    if (!recommendation) return;
    markPathItemComplete({
      examType: mode,
      pathItemId: pathItem.id,
      completedItemIds: recommendation.items.map(entry => entry.bankItemId),
      minutesUsed: recommendation.totalMinutes
    });
    onCheckin();
  };

  const fallbackRoute = useMemo(() => resolvePracticeRoute(mode, 'reading'), [mode]);

  const firstItem = recommendation?.items[0]?.item;
  const firstHref = firstItem
    ? getQuestionBankItemHref(firstItem, mode) ?? getQuestionBankPracticeRoute(mode, firstItem.section).href
    : fallbackRoute.href;

  return (
    <div className="mt-5 rounded-lg border border-sky-200 bg-sky-50/60 p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-normal text-sky-700">{copy.title}</p>
          <h3 className="mt-2 text-xl font-semibold text-slate-950">{pathItem.title}</h3>
          <p className="mt-2 text-sm leading-7 text-slate-600">{pathItem.goal}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border border-slate-200 bg-white p-2 text-slate-500 transition hover:text-slate-900"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-5">
        <p className="text-xs uppercase tracking-normal text-slate-500">{copy.minutes}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {DAILY_MINUTE_OPTIONS.map(minute => {
            const active = minutesToday === minute;
            return (
              <button
                key={minute}
                type="button"
                onClick={() => setMinutesToday(minute)}
                className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${
                  active
                    ? 'border-sky-400 bg-white text-sky-800'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-sky-200'
                }`}
              >
                {minute} min
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-5 rounded-lg border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs uppercase tracking-normal text-slate-500">{copy.recommend}</p>
          {recommendation && (
            <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] text-slate-600">
              {recommendation.generatedBy === 'ai' ? copy.ai : copy.local}
            </span>
          )}
        </div>

        {isLoading ? (
          <p className="mt-4 inline-flex items-center gap-2 text-sm text-slate-600">
            <Loader2 className="h-4 w-4 animate-spin" />
            {copy.generating}
          </p>
        ) : recommendation && recommendation.items.length > 0 ? (
          <>
            <p className="mt-3 text-sm leading-7 text-slate-700">{localize(recommendation.rationale, language)}</p>
            <p className="mt-2 text-sm font-semibold text-slate-950">
              {copy.total(recommendation.totalQuestions, recommendation.totalMinutes)}
            </p>
            <div className="mt-4 space-y-3">
              {recommendation.items.map(entry => {
                const itemRoute = getQuestionBankPracticeRoute(mode, entry.item.section);
                const itemHref = getQuestionBankItemHref(entry.item, mode) ?? itemRoute.href;

                return (
                  <FastLink
                    key={entry.bankItemId}
                    href={itemHref}
                    className="block rounded-lg border border-slate-200 bg-slate-50 p-4 transition hover:border-sky-300 hover:bg-sky-50/80"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[11px] text-slate-600">
                        {getQuestionBankSectionLabel(entry.item.section, language)}
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                          entry.item.difficulty === 'foundation'
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                            : entry.item.difficulty === 'advanced'
                              ? 'border-amber-200 bg-amber-50 text-amber-800'
                              : 'border-sky-200 bg-sky-50 text-sky-700'
                        }`}
                      >
                        {getDifficultyLabel(entry.item.difficulty, language)}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {entry.item.questions.length} · {entry.item.estimatedMinutes} min
                      </span>
                      <ArrowUpRight className="ml-auto h-4 w-4 text-sky-600" />
                    </div>
                    <p className="mt-3 font-semibold text-slate-950">{localize(entry.item.title, language)}</p>
                    <p className="mt-1 text-xs leading-5 text-slate-500">{localize(entry.reason, language)}</p>
                    {entry.item.importNote ? (
                      <p className="mt-2 text-xs leading-5 text-amber-700">
                        {language === 'zh' ? '本地导入资源，进入详情页查看 JSON。' : 'Local import. Open detail page to view JSON.'}
                      </p>
                    ) : null}
                  </FastLink>
                );
              })}
            </div>
          </>
        ) : (
          <div className="mt-4 space-y-3">
            <p className="text-sm text-slate-600">{copy.empty}</p>
            <FastLink href={fallbackRoute.href} className="inline-flex items-center gap-2 text-sm font-semibold text-sky-700">
              {language === 'zh' ? fallbackRoute.labelZh : fallbackRoute.labelEn}
              <ArrowUpRight className="h-4 w-4" />
            </FastLink>
          </div>
        )}
      </div>

      <div className="mt-5 flex flex-wrap gap-3">
        <FastLink
          href={firstHref}
          className="inline-flex items-center gap-2 rounded-lg bg-slate-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
        >
          {recommendation && recommendation.items.length > 0 ? copy.startPractice : copy.browsePractice}
          <ArrowUpRight className="h-4 w-4" />
        </FastLink>
        <button
          type="button"
          onClick={handleCheckin}
          disabled={isCompletedToday || !recommendation || recommendation.items.length === 0}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-3 text-sm font-semibold transition ${
            isCompletedToday
              ? 'border border-emerald-200 bg-emerald-50 text-emerald-700'
              : 'border border-emerald-300 bg-white text-emerald-700 hover:bg-emerald-50'
          }`}
        >
          {isCompletedToday ? <CheckCircle2 className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
          {isCompletedToday ? copy.checkedIn : copy.markDone}
        </button>
        <span className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600">
          <Clock className="h-3.5 w-3.5" />
          {minutesToday} min
        </span>
      </div>
    </div>
  );
}
