'use client';

import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  BookOpenCheck,
  Brain,
  CheckCircle2,
  FileQuestion,
  RefreshCw,
  Sparkles
} from 'lucide-react';
import { DashboardStudioPageShell } from '@/components/dashboard/DashboardStudioPageShell';
import { examTracks, getTrackByMode, normalizeExamMode } from '@/data/englishLearning';
import { buildMistakeNotebookAnalysisPrompt } from '@/data/aiPrompts';
import { useLanguage } from '@/contexts/LanguageContext';
import { useDashboardStudioState } from '@/hooks/useDashboardStudioState';
import { loadPracticeRecords } from '@/utils/practiceRecords';
import { getQuestionBankPracticeRoute } from '@/utils/resourcePracticeRoutes';
import { generateAiText } from '@/utils/aiClient';
import { usePageTitle } from '@/utils/usePageTitle';
import type { PracticeRecord, PracticeSection } from '@/types/learning';

const sectionLabels: Record<PracticeSection, { zh: string; en: string }> = {
  reading: { zh: '阅读', en: 'Reading' },
  listening: { zh: '听力', en: 'Listening' },
  writing: { zh: '写作', en: 'Writing' },
  translation: { zh: '翻译', en: 'Translation' },
  vocabulary: { zh: '词汇', en: 'Vocabulary' },
  grammar: { zh: '语法', en: 'Grammar' },
  speaking: { zh: '口语', en: 'Speaking' },
  quiz: { zh: '综合练习', en: 'Quiz' },
  mock: { zh: '阶段测试', en: 'Mock' }
};

const getWrongCount = (record: PracticeRecord) =>
  record.wrongQuestionIds.length || Math.max(0, record.totalQuestions - record.correctCount);

const formatPercent = (value: number) => `${Math.round(Math.max(0, Math.min(1, value)) * 100)}%`;

const buildLocalAnalysis = (
  records: PracticeRecord[],
  language: 'zh' | 'en'
) => {
  if (records.length === 0) {
    return language === 'zh'
      ? '暂无错题记录。先完成一次练习，系统会把错题写入错题集。'
      : 'No mistake records yet. Complete one practice session to populate the notebook.';
  }

  const bySection = new Map<PracticeSection, { wrong: number; total: number; accuracySum: number; count: number }>();
  records.forEach(record => {
    const previous = bySection.get(record.section) ?? { wrong: 0, total: 0, accuracySum: 0, count: 0 };
    bySection.set(record.section, {
      wrong: previous.wrong + getWrongCount(record),
      total: previous.total + record.totalQuestions,
      accuracySum: previous.accuracySum + record.accuracy,
      count: previous.count + 1
    });
  });

  const weakest = [...bySection.entries()].sort((a, b) => {
    const wrongDelta = b[1].wrong - a[1].wrong;
    if (wrongDelta !== 0) return wrongDelta;
    return a[1].accuracySum / a[1].count - b[1].accuracySum / b[1].count;
  })[0];

  const label = weakest ? sectionLabels[weakest[0]][language] : language === 'zh' ? '综合模块' : 'mixed sections';
  const totalWrong = records.reduce((sum, record) => sum + getWrongCount(record), 0);

  if (language === 'en') {
    return [
      `Overall diagnosis: ${totalWrong} wrong or unanswered items are currently active.`,
      `Weakest section: ${label}, with the highest recent error load.`,
      'Likely pattern: accuracy is being pulled down by repeated section-level mistakes.',
      'Next review action: revisit the original question, mark the evidence, then redo only the wrong item.',
      'Next practice: use one easier set first, then return to the current difficulty after accuracy stabilizes.'
    ].join('\n');
  }

  return [
    `总体诊断：当前错题集中有 ${totalWrong} 道错题或未作答题。`,
    `最薄弱模块：${label}，最近错题负担最高。`,
    '可能错因：同一模块反复失分，说明定位、审题或表达步骤还不稳定。',
    '下一步复盘动作：回看原题，标出证据句或关键词，再只重做错题。',
    '下一轮练习建议：先降一档巩固，再回到当前难度验证正确率。'
  ].join('\n');
};

const MistakeNotebookContent = () => {
  const searchParams = useSearchParams();
  const { language } = useLanguage();
  const studio = useDashboardStudioState();
  const { activeMode, handleModeChange, hydrated } = studio;
  const requestedMode = normalizeExamMode(searchParams.get('mode') ?? activeMode);
  const [records, setRecords] = useState<PracticeRecord[]>([]);
  const [aiAnalysis, setAiAnalysis] = useState('');
  const [aiStatus, setAiStatus] = useState<'idle' | 'loading' | 'ready' | 'fallback'>('idle');
  const [aiError, setAiError] = useState('');

  usePageTitle(language === 'zh' ? 'English Atlas · 错题集' : 'English Atlas · Mistake notebook');

  useEffect(() => {
    if (hydrated && requestedMode !== activeMode) {
      handleModeChange(requestedMode);
    }
  }, [requestedMode, hydrated, activeMode, handleModeChange]);

  const refreshRecords = useCallback(() => {
    setRecords(loadPracticeRecords());
  }, []);

  useEffect(() => {
    refreshRecords();
  }, [refreshRecords]);

  const modeRecords = useMemo(
    () => records.filter(record => record.examType === activeMode),
    [activeMode, records]
  );

  const mistakeRecords = useMemo(
    () => modeRecords.filter(record => getWrongCount(record) > 0),
    [modeRecords]
  );

  const totalWrong = useMemo(
    () => mistakeRecords.reduce((sum, record) => sum + getWrongCount(record), 0),
    [mistakeRecords]
  );

  const sectionStats = useMemo(() => {
    const map = new Map<PracticeSection, { wrong: number; attempts: number; averageAccuracy: number; count: number }>();
    mistakeRecords.forEach(record => {
      const previous = map.get(record.section) ?? { wrong: 0, attempts: 0, averageAccuracy: 0, count: 0 };
      map.set(record.section, {
        wrong: previous.wrong + getWrongCount(record),
        attempts: previous.attempts + record.totalQuestions,
        averageAccuracy: previous.averageAccuracy + record.accuracy,
        count: previous.count + 1
      });
    });

    return [...map.entries()]
      .map(([section, stat]) => ({
        section,
        wrong: stat.wrong,
        attempts: stat.attempts,
        averageAccuracy: stat.count ? stat.averageAccuracy / stat.count : 0
      }))
      .sort((a, b) => b.wrong - a.wrong || a.averageAccuracy - b.averageAccuracy);
  }, [mistakeRecords]);

  const weakestSection = sectionStats[0];
  const latestDate = mistakeRecords[0]?.submittedAt.slice(0, 10) ?? '--';
  const track = getTrackByMode(activeMode);

  const copy =
    language === 'zh'
      ? {
          eyebrow: '错题集',
          title: '错题集与 AI 复盘',
          description: '自动汇总本地做题记录中的错题，按模块沉淀错因，并让 AI 给出下一轮回炉建议。',
          tabs: '考试类型',
          rescan: '重新扫描错题记录',
          aiButton: 'AI 分析错题',
          aiLoading: 'AI 正在分析最近错题...',
          aiFallback: 'AI 分析暂不可用，已使用本地规则生成建议。',
          noMistakes: '暂无错题记录',
          noMistakesHint: '完成阅读、听力、词汇或翻译练习后，错题会自动出现在这里。',
          totalWrong: '错题总数',
          weakest: '最薄弱模块',
          latest: '最近提交',
          records: '错题记录',
          sectionMap: '模块分布',
          aiPanel: 'AI 错题分析',
          source: '来源',
          wrongIds: '错题编号',
          unmarked: '未记录题号',
          openPractice: '回到对应练习',
          accuracy: '正确率',
          emptyAi: '点击按钮后，系统会只基于最近错题记录生成复盘建议。',
          localAdvice: '本地建议'
        }
      : {
          eyebrow: 'Mistake notebook',
          title: 'Mistake Notebook And AI Review',
          description: 'Collect wrong answers from local practice records, group them by section, and ask AI for the next review action.',
          tabs: 'Exam track',
          rescan: 'Rescan practice records',
          aiButton: 'Analyze mistakes',
          aiLoading: 'AI is analyzing recent mistakes...',
          aiFallback: 'AI analysis is unavailable. Local rules generated the advice instead.',
          noMistakes: 'No mistake records yet',
          noMistakesHint: 'Finish reading, listening, vocabulary, or translation practice to populate this notebook.',
          totalWrong: 'Wrong items',
          weakest: 'Weakest section',
          latest: 'Latest submit',
          records: 'Mistake records',
          sectionMap: 'Section map',
          aiPanel: 'AI mistake analysis',
          source: 'Source',
          wrongIds: 'Wrong IDs',
          unmarked: 'Unmarked IDs',
          openPractice: 'Back to practice',
          accuracy: 'Accuracy',
          emptyAi: 'Click the button to generate a review plan from recent mistake records only.',
          localAdvice: 'Local advice'
        };

  const runAiAnalysis = async () => {
    if (mistakeRecords.length === 0) {
      setAiAnalysis(buildLocalAnalysis([], language));
      setAiStatus('fallback');
      return;
    }

    setAiStatus('loading');
    setAiError('');

    try {
      const { systemPrompt, userPrompt } = buildMistakeNotebookAnalysisPrompt({
        modeId: activeMode,
        modeName: track.name,
        records: mistakeRecords,
        language
      });
      const text = await generateAiText(userPrompt, {
        task: 'mistake-notebook-analysis',
        systemPrompt,
        maxTokens: 700,
        temperature: 0.18,
        outputProfile: 'short'
      });
      const cleaned = text.trim();
      setAiAnalysis(cleaned || buildLocalAnalysis(mistakeRecords, language));
      setAiStatus(cleaned ? 'ready' : 'fallback');
    } catch (error) {
      setAiError(error instanceof Error ? error.message : String(error));
      setAiAnalysis(buildLocalAnalysis(mistakeRecords, language));
      setAiStatus('fallback');
    }
  };

  return (
    <DashboardStudioPageShell
      language={language}
      eyebrow={copy.eyebrow}
      title={copy.title}
      description={copy.description}
    >
      <section className="mt-5">
        <p className="text-[11px] uppercase tracking-normal text-slate-500">{copy.tabs}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {examTracks.map(item => {
            const active = item.id === activeMode;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleModeChange(item.id)}
                className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${
                  active
                    ? 'border-rose-300 bg-rose-50 text-rose-700'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:text-slate-950'
                }`}
              >
                {item.name}
              </button>
            );
          })}
        </div>
      </section>

      <section className="mt-5 grid gap-3 md:grid-cols-3">
        {[
          {
            icon: FileQuestion,
            label: copy.totalWrong,
            value: String(totalWrong),
            detail: `${mistakeRecords.length} ${language === 'zh' ? '条记录' : 'records'}`
          },
          {
            icon: BarChart3,
            label: copy.weakest,
            value: weakestSection ? sectionLabels[weakestSection.section][language] : '--',
            detail: weakestSection ? `${copy.accuracy} ${formatPercent(weakestSection.averageAccuracy)}` : copy.noMistakesHint
          },
          {
            icon: BookOpenCheck,
            label: copy.latest,
            value: latestDate,
            detail: track.name
          }
        ].map(item => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="surface-card p-5">
              <div className="flex items-start gap-3">
                <div className="rounded-lg bg-rose-50 p-2 text-rose-600">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-normal text-slate-500">{item.label}</p>
                  <p className="mt-1 text-2xl font-semibold text-slate-950">{item.value}</p>
                  <p className="mt-1 text-sm text-slate-600">{item.detail}</p>
                </div>
              </div>
            </div>
          );
        })}
      </section>

      <section className="mt-5 grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="surface-card p-5">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-[11px] uppercase tracking-normal text-slate-500">{copy.records}</p>
              <h2 className="mt-2 text-2xl font-semibold text-slate-950">{track.name}</h2>
            </div>
            <button
              type="button"
              onClick={refreshRecords}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-white"
            >
              <RefreshCw className="h-4 w-4" />
              {copy.rescan}
            </button>
          </div>

          {mistakeRecords.length === 0 ? (
            <div className="mt-5 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
              <AlertTriangle className="mx-auto h-8 w-8 text-amber-500" />
              <p className="mt-3 text-lg font-semibold text-slate-950">{copy.noMistakes}</p>
              <p className="mt-2 text-sm leading-7 text-slate-600">{copy.noMistakesHint}</p>
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              {mistakeRecords.map(record => {
                const route = getQuestionBankPracticeRoute(activeMode, record.section);
                const wrongIds = record.wrongQuestionIds.length ? record.wrongQuestionIds.join(', ') : copy.unmarked;
                return (
                  <article key={record.id} className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                    <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700">
                            {sectionLabels[record.section][language]}
                          </span>
                          {record.difficulty ? (
                            <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-slate-600">
                              {record.difficulty}
                            </span>
                          ) : null}
                          <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-slate-600">
                            {record.submittedAt.slice(0, 10)}
                          </span>
                        </div>
                        <h3 className="mt-3 text-lg font-semibold text-slate-950">{record.source}</h3>
                        <p className="mt-2 text-sm leading-7 text-slate-600">
                          {copy.accuracy} {formatPercent(record.accuracy)} · {record.correctCount}/{record.totalQuestions}
                        </p>
                        <p className="mt-1 text-sm leading-7 text-slate-600">
                          {copy.wrongIds}: <span className="font-semibold text-rose-700">{wrongIds}</span>
                        </p>
                      </div>
                      <Link
                        href={route.href}
                        className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:text-slate-950"
                      >
                        {copy.openPractice}
                        <ArrowUpRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        <div className="space-y-5">
          <section className="surface-card p-5">
            <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
              <div>
                <p className="text-[11px] uppercase tracking-normal text-slate-500">{copy.aiPanel}</p>
                <h2 className="mt-2 text-2xl font-semibold text-slate-950">
                  {language === 'zh' ? '错因聚合' : 'Error Pattern Review'}
                </h2>
              </div>
              <button
                type="button"
                onClick={runAiAnalysis}
                disabled={aiStatus === 'loading'}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {aiStatus === 'loading' ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                {copy.aiButton}
              </button>
            </div>

            <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-4">
              {aiStatus === 'loading' ? (
                <p className="text-sm leading-7 text-slate-600">{copy.aiLoading}</p>
              ) : aiAnalysis ? (
                <>
                  {aiStatus === 'fallback' ? (
                    <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
                      <Brain className="h-4 w-4" />
                      {copy.aiFallback}
                    </p>
                  ) : null}
                  <div className="whitespace-pre-line text-sm leading-7 text-slate-700">{aiAnalysis}</div>
                  {aiError ? <p className="mt-3 text-xs text-amber-700">{aiError}</p> : null}
                </>
              ) : (
                <p className="text-sm leading-7 text-slate-600">{copy.emptyAi}</p>
              )}
            </div>
          </section>

          <section className="surface-card p-5">
            <p className="text-[11px] uppercase tracking-normal text-slate-500">{copy.sectionMap}</p>
            <div className="mt-4 space-y-3">
              {sectionStats.length === 0 ? (
                <p className="text-sm leading-7 text-slate-600">{copy.noMistakesHint}</p>
              ) : (
                sectionStats.map(stat => (
                  <div key={stat.section} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-semibold text-slate-950">{sectionLabels[stat.section][language]}</p>
                      <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-rose-700">
                        {stat.wrong} {language === 'zh' ? '错' : 'wrong'}
                      </span>
                    </div>
                    <div className="mt-3 h-2 rounded-full bg-white">
                      <div
                        className="h-2 rounded-full bg-rose-400"
                        style={{ width: `${Math.max(8, Math.min(100, stat.averageAccuracy * 100))}%` }}
                      />
                    </div>
                    <p className="mt-2 flex items-center gap-2 text-xs text-slate-600">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      {copy.accuracy} {formatPercent(stat.averageAccuracy)}
                    </p>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      </section>
    </DashboardStudioPageShell>
  );
};

export default function DashboardMistakesPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f8fafc] text-sm text-slate-500">
          Loading...
        </div>
      }
    >
      <MistakeNotebookContent />
    </Suspense>
  );
}
