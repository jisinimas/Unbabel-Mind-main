'use client';

import { Suspense, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { DashboardStudioPageShell } from '@/components/dashboard/DashboardStudioPageShell';
import { LearningPathPanel } from '@/components/dashboard/LearningPathPanel';
import { examTracks, normalizeExamMode } from '@/data/englishLearning';
import { useDashboardStudioState } from '@/hooks/useDashboardStudioState';
import { useLanguage } from '@/contexts/LanguageContext';
import { usePageTitle } from '@/utils/usePageTitle';

const LearningPathPageContent = () => {
  const searchParams = useSearchParams();
  const { language } = useLanguage();
  const studio = useDashboardStudioState();
  const { activeMode, handleModeChange, hydrated } = studio;
  const requestedMode = normalizeExamMode(searchParams.get('mode') ?? activeMode);

  usePageTitle(language === 'zh' ? 'English Atlas · 学习路径' : 'English Atlas · Learning path');

  useEffect(() => {
    if (hydrated && requestedMode !== activeMode) {
      handleModeChange(requestedMode);
    }
  }, [requestedMode, hydrated, activeMode, handleModeChange]);

  const copy =
    language === 'zh'
      ? {
          eyebrow: '学习路径',
          title: '题型思维导图规划',
          description: '按考试题型、学前画像和临考天数分配每日学习时间，点击节点即可生成今日任务并完成打卡。'
        }
      : {
          eyebrow: 'Learning path',
          title: 'Question-type mind map planning',
          description: 'Allocate daily study time by exam task type, diagnostic profile, and days left. Click a node to plan today’s tasks.'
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

      <LearningPathPanel
        language={language}
        mode={activeMode}
        profile={studio.profile}
        trackChip={studio.track.chip}
        blueprint={studio.blueprint}
        activeStudyPathPlan={studio.activeStudyPathPlan}
        activeStudyPathTitleKey={studio.activeStudyPathTitle}
        checkinStreak={studio.checkinStreak}
        checkedInToday={studio.checkedInToday}
        targetSettings={studio.targetSettings}
        selectedPathItem={studio.selectedPathItem}
        onSelectPathItem={studio.setSelectedPathItem}
        onProfileChange={studio.setProfile}
        onCheckin={() => studio.setCheckinTick(tick => tick + 1)}
        isPathCompletedToday={studio.isPathCompletedToday}
      />
    </DashboardStudioPageShell>
  );
};

export default function DashboardLearningPathPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f8fafc] text-sm text-slate-500">
          Loading...
        </div>
      }
    >
      <LearningPathPageContent />
    </Suspense>
  );
}
