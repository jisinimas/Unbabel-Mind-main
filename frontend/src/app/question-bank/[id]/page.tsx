'use client';

import { Suspense } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { ArrowLeft, Download, ExternalLink, FileJson, ShieldCheck } from 'lucide-react';
import { FastLink } from '@/components/ui/FastLink';
import { getTrackByMode, normalizeExamMode } from '@/data/englishLearning';
import {
  getQuestionBankItemById,
  getQuestionBankSectionLabel
} from '@/data/questionBank';
import { useLanguage } from '@/contexts/LanguageContext';
import { getDifficultyLabel } from '@/utils/dailyStudyTask';
import { localize } from '@/utils/localize';
import { ui } from '@/utils/uiTheme';

const getCopy = (language: 'zh' | 'en') =>
  language === 'zh'
    ? {
        back: '返回工作台',
        missingTitle: '题库资源暂不可用',
        missingBody: '没有找到对应的本地导入资源，请回到工作台重新选择。',
        eyebrow: '本地题库导入',
        openJson: '打开 JSON',
        downloadJson: '下载 JSON',
        tasks: '任务索引',
        source: '来源',
        note: '接入说明',
        safety: '安全与版权说明',
        raw: '原始文件',
        estimated: (count: number, minutes: number) => `${count} 个任务索引 · 约 ${minutes} 分钟`,
        pending: '当前文件是 PDF 抽取后的 JSON，已归入对应考试板块；答案、音频和逐题判分需要后续结构化。'
      }
    : {
        back: 'Back to workspace',
        missingTitle: 'Question bank resource unavailable',
        missingBody: 'The imported local resource was not found. Return to the dashboard and choose again.',
        eyebrow: 'Local question bank import',
        openJson: 'Open JSON',
        downloadJson: 'Download JSON',
        tasks: 'Task index',
        source: 'Source',
        note: 'Import note',
        safety: 'Safety and license note',
        raw: 'Raw file',
        estimated: (count: number, minutes: number) => `${count} task indexes · about ${minutes} min`,
        pending: 'This file is a PDF-extracted JSON. It is available in the correct exam track; answers, audio, and scoring still need structuring.'
      };

function QuestionBankDetailContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const { language } = useLanguage();
  const copy = getCopy(language);
  const id = String(params.id ?? '');
  const item = getQuestionBankItemById(id);
  const mode = normalizeExamMode(searchParams.get('mode') ?? item?.exam ?? 'cet4');
  const track = getTrackByMode(mode);

  if (!item) {
    return (
      <main className={ui.page}>
        <div className={`${ui.pageInner} ${ui.stack}`}>
          <FastLink href="/dashboard" className={`${ui.btnGhost} w-fit`}>
            <ArrowLeft className="h-4 w-4" />
            {copy.back}
          </FastLink>
          <section className={`${ui.card} p-6 sm:p-8`}>
            <p className={ui.headingEyebrow}>{copy.eyebrow}</p>
            <h1 className="mt-2 text-2xl font-semibold text-slate-950">{copy.missingTitle}</h1>
            <p className={`${ui.bodyText} mt-3`}>{copy.missingBody}</p>
          </section>
        </div>
      </main>
    );
  }

  return (
    <main className={ui.page}>
      <div className={`${ui.pageInner} ${ui.stack}`}>
        <FastLink href="/dashboard" className={`${ui.btnGhost} w-fit`}>
          <ArrowLeft className="h-4 w-4" />
          {copy.back}
        </FastLink>

        <section className={`${ui.card} p-6 sm:p-8`}>
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <p className={ui.headingEyebrow}>{copy.eyebrow}</p>
              <h1 className="mt-2 text-3xl font-semibold text-slate-950">{localize(item.title, language)}</h1>
              <p className={`${ui.bodyText} mt-3`}>
                {track.name} · {getQuestionBankSectionLabel(item.section, language)} ·{' '}
                {getDifficultyLabel(item.difficulty, language)}
              </p>
              <p className="mt-2 text-sm text-slate-500">{copy.estimated(item.questions.length, item.estimatedMinutes)}</p>
            </div>

            {item.resourcePath ? (
              <div className="flex flex-wrap gap-2">
                <a
                  href={item.resourcePath}
                  target="_blank"
                  rel="noreferrer"
                  className={ui.btnPrimary}
                >
                  <ExternalLink className="h-4 w-4" />
                  {copy.openJson}
                </a>
                <a href={item.resourcePath} download className={ui.btnSecondary}>
                  <Download className="h-4 w-4" />
                  {copy.downloadJson}
                </a>
              </div>
            ) : null}
          </div>

          <div className="mt-6 grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-950">
                <FileJson className="h-4 w-4 text-sky-700" />
                {copy.raw}
              </div>
              <p className={`${ui.bodyText} mt-3`}>{item.passage ?? copy.pending}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {item.skills.map(skill => (
                  <span key={skill} className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-slate-600">
                    {localize(skill, language)}
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
              <p className="text-sm font-semibold text-amber-950">{copy.note}</p>
              <p className="mt-3 text-sm leading-7 text-amber-900">{item.importNote ?? copy.pending}</p>
            </div>
          </div>

          <div className="mt-6 rounded-lg border border-slate-200 bg-white p-4">
            <p className="font-semibold text-slate-950">{copy.tasks}</p>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {item.questions.map(task => (
                <div key={task.id} className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <p className="text-sm font-semibold text-slate-950">{task.stem}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {task.skills.map(skill => (
                      <span key={skill} className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[11px] text-slate-500">
                        {localize(skill, language)}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-5 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm leading-7 text-emerald-900">
            <div className="flex items-center gap-2 font-semibold">
              <ShieldCheck className="h-4 w-4" />
              {copy.safety}
            </div>
            <p className="mt-2">{item.safetyNote}</p>
          </div>
        </section>
      </div>
    </main>
  );
}

export default function QuestionBankDetailPage() {
  return (
    <Suspense fallback={<div className={`${ui.page} flex items-center justify-center text-sm text-slate-500`}>Loading...</div>}>
      <QuestionBankDetailContent />
    </Suspense>
  );
}
