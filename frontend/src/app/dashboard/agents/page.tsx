'use client';

import { Suspense, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowUpRight } from 'lucide-react';
import { AgentPipelinePanel } from '@/components/dashboard/AgentPipelinePanel';
import { DashboardStudioPageShell } from '@/components/dashboard/DashboardStudioPageShell';
import { examTracks, normalizeExamMode } from '@/data/englishLearning';
import { useDashboardStudioState } from '@/hooks/useDashboardStudioState';
import { useLanguage } from '@/contexts/LanguageContext';
import { usePageTitle } from '@/utils/usePageTitle';

const AgentsPageContent = () => {
  const searchParams = useSearchParams();
  const { language } = useLanguage();
  const studio = useDashboardStudioState();
  const { activeMode, handleModeChange, hydrated } = studio;
  const requestedMode = normalizeExamMode(searchParams.get('mode') ?? activeMode);

  usePageTitle(language === 'zh' ? 'English Atlas · 多智能体协同中心' : 'English Atlas · Multi-agent center');

  useEffect(() => {
    if (hydrated && requestedMode !== activeMode) {
      handleModeChange(requestedMode);
    }
  }, [requestedMode, hydrated, activeMode, handleModeChange]);

  const copy =
    language === 'zh'
      ? {
          eyebrow: '多智能体',
          title: '多智能体协同中心',
          description: '集中展示画像、路径、资源、辅导、批改与安全智能体如何共同完成个性化学习闭环。',
          backResources: '返回工作台'
        }
      : {
          eyebrow: 'Multi-agent',
          title: 'Multi-agent coordination center',
          description: 'See how profile, path, resource, tutoring, review, and safety agents drive the learning loop.',
          backResources: 'Back to workspace'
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
          const active = item.id === activeMode;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleModeChange(item.id)}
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

      <AgentPipelinePanel
        language={language}
        mode={activeMode}
        isGenerating={studio.isGenerating}
        activeStage={studio.activeStage}
        completedStages={studio.completedStages}
        stageNotes={studio.stageNotes}
        stageProgress={studio.stageProgress}
        generateMessage={studio.generateMessage}
        generatedPack={studio.generatedPack}
        onGenerate={() => void studio.handleGenerate(language)}
      />

      <div className="mt-5 flex justify-end">
        <Link
          href="/dashboard#generated-resources"
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-300"
        >
          {copy.backResources}
          <ArrowUpRight className="h-4 w-4" />
        </Link>
      </div>
    </DashboardStudioPageShell>
  );
};

export default function DashboardAgentsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f8fafc] text-sm text-slate-500">
          Loading...
        </div>
      }
    >
      <AgentsPageContent />
    </Suspense>
  );
}
