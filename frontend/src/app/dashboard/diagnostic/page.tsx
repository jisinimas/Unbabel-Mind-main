'use client';

import { Suspense, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { PreStudyDiagnosticPanel } from '@/components/PreStudyDiagnosticPanel';
import { DashboardStudioPageShell } from '@/components/dashboard/DashboardStudioPageShell';
import { examTracks, normalizeExamMode } from '@/data/englishLearning';
import { useDashboardStudioState } from '@/hooks/useDashboardStudioState';
import { useLanguage } from '@/contexts/LanguageContext';
import { usePageTitle } from '@/utils/usePageTitle';

const DiagnosticPageContent = () => {
  const searchParams = useSearchParams();
  const { language } = useLanguage();
  const studio = useDashboardStudioState();
  const requestedMode = normalizeExamMode(searchParams.get('mode') ?? studio.activeMode);

  usePageTitle(language === 'zh' ? 'English Atlas · 学习前摸底' : 'English Atlas · Pre-study diagnostic');

  useEffect(() => {
    if (studio.hydrated && requestedMode !== studio.activeMode) {
      studio.handleModeChange(requestedMode);
    }
  }, [requestedMode, studio.hydrated, studio.activeMode, studio.handleModeChange]);

  const copy =
    language === 'zh'
      ? {
          eyebrow: '学习前摸底',
          title: '学习前摸底',
          description: '正式学习前先用选项题确认基础、行为和薄弱项，生成初始画像并推荐优先入口。'
        }
      : {
          eyebrow: 'Pre-study diagnostic',
          title: 'Pre-study diagnostic',
          description: 'Answer option-based questions before learning to build the initial profile and priority modules.'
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

      <PreStudyDiagnosticPanel
        language={language}
        mode={studio.activeMode}
        profile={studio.profile}
        onProfileChange={studio.setProfile}
      />
    </DashboardStudioPageShell>
  );
};

export default function DashboardDiagnosticPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f8fafc] text-sm text-slate-500">
          Loading...
        </div>
      }
    >
      <DiagnosticPageContent />
    </Suspense>
  );
}
