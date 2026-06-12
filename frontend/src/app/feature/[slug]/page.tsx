'use client';

import { Suspense } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { ArrowLeft, Construction } from 'lucide-react';
import { getTrackByMode, normalizeExamMode } from '@/data/englishLearning';
import { useLanguage } from '@/contexts/LanguageContext';
import { resolvePracticeRoute } from '@/utils/resourcePracticeRoutes';
import { ui } from '@/utils/uiTheme';
import { FastLink } from '@/components/ui/FastLink';

const featureLabels: Record<string, { zh: string; en: string }> = {
  vocabulary: { zh: '词汇专练', en: 'Vocabulary practice' },
  reading: { zh: '阅读练习', en: 'Reading practice' },
  listening: { zh: '听力练习', en: 'Listening practice' },
  writing: { zh: '写作练习', en: 'Writing practice' },
  speaking: { zh: '口语练习', en: 'Speaking practice' },
  translation: { zh: '翻译训练', en: 'Translation practice' },
  quiz: { zh: '综合测验', en: 'Quiz practice' },
  mock: { zh: '模拟考试', en: 'Mock test' },
  cloze: { zh: '完形填空', en: 'Cloze practice' },
  'new-format': { zh: '新题型训练', en: 'New-format practice' }
};

const FeaturePlaceholderContent = () => {
  const params = useParams();
  const searchParams = useSearchParams();
  const { language } = useLanguage();
  const slug = String(params.slug ?? 'feature');
  const mode = normalizeExamMode(searchParams.get('mode') ?? 'ielts');
  const track = getTrackByMode(mode);
  const label = featureLabels[slug] ?? { zh: slug, en: slug };
  const fallback = resolvePracticeRoute(mode, 'reading');

  const copy =
    language === 'zh'
      ? {
          back: '返回工作台',
          eyebrow: '功能占位',
          title: `${label.zh} · 建设中`,
          body: '该模块的独立练习页尚在完善中。你可以先使用下方已有练习入口，或返回工作台继续其他任务。',
          tryReading: '先去阅读练习',
          tryDashboard: '返回 Dashboard'
        }
      : {
          back: 'Back to workspace',
          eyebrow: 'Placeholder',
          title: `${label.en} · Coming soon`,
          body: 'A dedicated practice page for this module is still being built. Use the links below to continue with available practice.',
          tryReading: 'Open reading practice',
          tryDashboard: 'Back to dashboard'
        };

  return (
    <main className={ui.page}>
      <div className={`${ui.pageInner} ${ui.stack}`}>
        <FastLink href="/dashboard" className={`${ui.btnGhost} w-fit`}>
          <ArrowLeft className="h-4 w-4" />
          {copy.back}
        </FastLink>

        <section className={`${ui.card} p-6 sm:p-8`}>
          <div className="flex items-start gap-4">
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-700">
              <Construction className="h-6 w-6" />
            </div>
            <div>
              <p className={ui.headingEyebrow}>{copy.eyebrow}</p>
              <h1 className="mt-1 text-2xl font-semibold text-slate-950">{copy.title}</h1>
              <p className="mt-2 text-sm text-slate-500">{track.name}</p>
              <p className={`${ui.bodyText} mt-4`}>{copy.body}</p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            <FastLink href={fallback.href} className={ui.btnPrimary}>
              {language === 'zh' ? fallback.labelZh : fallback.labelEn}
            </FastLink>
            <FastLink href="/dashboard#generated-resources" className={ui.btnSecondary}>
              {copy.tryDashboard}
            </FastLink>
          </div>
        </section>
      </div>
    </main>
  );
};

export default function FeaturePlaceholderPage() {
  return (
    <Suspense
      fallback={
        <div className={`${ui.page} flex items-center justify-center text-sm text-slate-500`}>Loading…</div>
      }
    >
      <FeaturePlaceholderContent />
    </Suspense>
  );
}
