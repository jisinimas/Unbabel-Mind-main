'use client';

import { Suspense, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { DashboardStudioPageShell } from '@/components/dashboard/DashboardStudioPageShell';
import { LearningProfileSnapshotPanel } from '@/components/dashboard/LearningProfileSnapshotPanel';
import { examTracks, normalizeExamMode } from '@/data/englishLearning';
import { useDashboardStudioState } from '@/hooks/useDashboardStudioState';
import { useLanguage } from '@/contexts/LanguageContext';
import { usePageTitle } from '@/utils/usePageTitle';

const PortraitPageContent = () => {
  const searchParams = useSearchParams();
  const { language } = useLanguage();
  const studio = useDashboardStudioState();
  const requestedMode = normalizeExamMode(searchParams.get('mode') ?? studio.activeMode);

  usePageTitle(language === 'zh' ? 'English Atlas · 六维学习画像' : 'English Atlas · Learning profile');

  useEffect(() => {
    if (studio.hydrated && requestedMode !== studio.activeMode) {
      studio.handleModeChange(requestedMode);
    }
  }, [requestedMode, studio.hydrated, studio.activeMode, studio.handleModeChange]);

  const copy =
    language === 'zh'
      ? {
          eyebrow: '六维画像',
          title: '六维学习画像',
          description: '查看当前考试轨道下的六维能力、优势、薄弱项与学习偏好；如需对话式更新请前往画像页。'
        }
      : {
          eyebrow: 'Six dimensions',
          title: 'Six-dimensional learning profile',
          description: 'Review dimension scores, strengths, weak spots, and preferences for the current exam track.'
        };

  return (
    <DashboardStudioPageShell
      language={language}
      eyebrow={copy.eyebrow}
      title={copy.title}
      description={copy.description}
    >
      <div className="mt-5 flex flex-wrap gap-2">
        {examTracks.map(item => {
          const active = item.id === studio.activeMode;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => studio.handleModeChange(item.id)}
              className={`rounded-full border px-4 py-2 text-sm transition ${
                active
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:text-slate-950'
              }`}
            >
              {item.name}
            </button>
          );
        })}
      </div>

      <LearningProfileSnapshotPanel
        language={language}
        profile={studio.profile}
        modeLearningDimensions={studio.modeLearningDimensions}
      />
    </DashboardStudioPageShell>
  );
};

export default function DashboardPortraitPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f8fafc] text-sm text-slate-500">
          Loading...
        </div>
      }
    >
      <PortraitPageContent />
    </Suspense>
  );
}
