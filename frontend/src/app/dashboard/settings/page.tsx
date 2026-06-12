'use client';

import { Suspense, useMemo } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, Clock, Target } from 'lucide-react';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import {
  TargetRhythmSettingsPanel,
  type TargetRhythmSettingsSection
} from '@/components/TargetRhythmSettingsPanel';
import { useLanguage } from '@/contexts/LanguageContext';
import { getTrackByMode } from '@/data/englishLearning';
import { loadStoredLearningProfile } from '@/utils/learningProfile';
import { localize } from '@/utils/localize';
import { usePageTitle } from '@/utils/usePageTitle';

const isValidSection = (value: string | null): value is TargetRhythmSettingsSection =>
  value === 'target' || value === 'rhythm';

/**
 * 目标与节奏设置页内容，根据 URL 查询参数展示对应分区。
 */
const SettingsPageContent = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { language } = useLanguage();
  const sectionParam = searchParams.get('section');
  const section: TargetRhythmSettingsSection = isValidSection(sectionParam) ? sectionParam : 'target';
  const profile = useMemo(() => loadStoredLearningProfile(), []);
  const track = getTrackByMode(profile.mode);

  usePageTitle(
    language === 'zh' ? 'English Atlas · 目标与节奏设置' : 'English Atlas · Target & rhythm settings'
  );

  const tabs: Array<{
    id: TargetRhythmSettingsSection;
    label: string;
    labelEn: string;
    icon: typeof Target;
    description: string;
    descriptionEn: string;
  }> = [
    {
      id: 'target',
      label: '目标分数',
      labelEn: 'Target score',
      icon: Target,
      description: '按考试分项设置目标分数，自动汇总为总目标。',
      descriptionEn: 'Set section targets that roll up into your overall goal.'
    },
    {
      id: 'rhythm',
      label: '学习节奏',
      labelEn: 'Study rhythm',
      icon: Clock,
      description: '调整每周学习天数、每日时长、考试日期与加练任务。',
      descriptionEn: 'Adjust weekly schedule, daily minutes, exam date, and extra drills.'
    }
  ];

  const activeTab = tabs.find(tab => tab.id === section) ?? tabs[0];

  const navigateSection = (nextSection: TargetRhythmSettingsSection) => {
    router.push(`/dashboard/settings?section=${nextSection}`);
  };

  return (
    <main className="app-page min-h-screen text-slate-900">
      <div className="mx-auto max-w-5xl px-6 py-6 lg:px-8">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 transition hover:text-slate-950"
        >
          <ArrowLeft className="h-4 w-4" />
          {language === 'zh' ? '返回工作台' : 'Back to workspace'}
        </Link>

        <header className="mt-5 border-b border-slate-200 pb-5">
          <p className="text-[11px] uppercase tracking-normal text-emerald-700">
            {language === 'zh' ? '齿轮设置' : 'Gear settings'}
          </p>
          <h1 className="mt-2 text-3xl font-semibold text-slate-950">
            {language === 'zh' ? '目标与节奏设置' : 'Target and rhythm settings'}
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-7 text-slate-600">
            {language === 'zh'
              ? `当前考试轨道：${track.name}。设置会同步影响学习路径、资源包和加练任务。`
              : `Current track: ${localize(track.name, language)}. Changes sync to study paths, resource packs, and extra drills.`}
          </p>
        </header>

        <div className="mt-5 flex flex-wrap gap-2">
          {tabs.map(tab => {
            const Icon = tab.icon;
            const active = tab.id === section;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => navigateSection(tab.id)}
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition ${
                  active
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-950'
                }`}
              >
                <Icon className="h-4 w-4" />
                {language === 'zh' ? tab.label : tab.labelEn}
              </button>
            );
          })}
        </div>

        <section className="mt-5 surface-card p-5 md:p-6">
          <div className="mb-5">
            <h2 className="text-xl font-semibold text-slate-950">
              {language === 'zh' ? activeTab.label : activeTab.labelEn}
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              {language === 'zh' ? activeTab.description : activeTab.descriptionEn}
            </p>
          </div>

          <TargetRhythmSettingsPanel section={section} />
        </section>

        <div className="mt-5 flex justify-end">
          <Link
            href="/dashboard"
            className="surface-muted px-4 py-2 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-950"
          >
            {language === 'zh' ? '完成并返回' : 'Done'}
          </Link>
        </div>
      </div>
    </main>
  );
};

export default function DashboardSettingsPage() {
  return (
    <ProtectedRoute>
      <Suspense
        fallback={
          <div className="flex min-h-screen items-center justify-center bg-[#f8fafc] text-sm text-slate-500">
            Loading settings...
          </div>
        }
      >
        <SettingsPageContent />
      </Suspense>
    </ProtectedRoute>
  );
}
