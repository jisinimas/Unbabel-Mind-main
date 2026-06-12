'use client';

import Link from 'next/link';
import { ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { DailyStudyTaskPanel } from '@/components/DailyStudyTaskPanel';
import { PersonalizedPracticePanel } from '@/components/PersonalizedPracticePanel';
import {
  buildPathItemFromBlueprint,
  buildPathItemFromPhase,
  buildPathItemFromSprint
} from '@/utils/dailyStudyTask';
import type { ExamModeId, LearningProfile, StudyPathPlan } from '@/types/learning';
import type { LearningTargetSettings } from '@/types/learning';
import type { SelectedPathItem } from '@/types/dailyStudyTask';
import type { trackBlueprints } from '@/data/englishLearning';
import { localize } from '@/utils/localize';

type LearningPathPanelProps = {
  language: 'zh' | 'en';
  mode: ExamModeId;
  profile: LearningProfile;
  trackChip: string;
  blueprint: (typeof trackBlueprints)[ExamModeId];
  activeStudyPathPlan: StudyPathPlan | null;
  activeStudyPathTitleKey: string;
  checkinStreak: number;
  checkedInToday: boolean;
  targetSettings: LearningTargetSettings;
  selectedPathItem: SelectedPathItem | null;
  onSelectPathItem: (item: SelectedPathItem | null) => void;
  onProfileChange: (profile: LearningProfile) => void;
  onCheckin: () => void;
  isPathCompletedToday: (pathItemId: string) => boolean;
};

const resolvePathTitle = (key: string, blueprintTitle: string, language: 'zh' | 'en') => {
  if (key === 'short_sprint') return language === 'zh' ? '短期冲刺' : 'Short sprint';
  if (key === 'compressed_plan') return language === 'zh' ? '压缩备考' : 'Compressed plan';
  if (key === 'full_plan') return language === 'zh' ? '完整规划' : 'Full plan';
  return localize(blueprintTitle, language);
};

/**
 * 学习路径完整展示与打卡面板。
 */
export function LearningPathPanel({
  language,
  mode,
  profile,
  trackChip,
  blueprint,
  activeStudyPathPlan,
  activeStudyPathTitleKey,
  checkinStreak,
  checkedInToday,
  targetSettings,
  selectedPathItem,
  onSelectPathItem,
  onProfileChange,
  onCheckin,
  isPathCompletedToday
}: LearningPathPanelProps) {
  const copy =
    language === 'zh'
      ? {
          eyebrow: '学习路径',
          hint: '点击任一路径步骤，系统会按今日学习时长推荐题库并支持打卡。',
          streakToday: `今日已打卡 · 连续 ${checkinStreak} 天`,
          streak: `连续打卡 ${checkinStreak} 天`,
          planEvidence: '规划依据',
          currentPrompt: '当前提示',
          regenerate: '重新生成路径',
          regenerateHint: '需要调整考试日期或重新规划时，前往画像页生成新路径。'
        }
      : {
          eyebrow: 'Learning path',
          hint: 'Click a path step to get question recommendations for today and check in when done.',
          streakToday: `Checked in · ${checkinStreak}-day streak`,
          streak: `${checkinStreak}-day streak`,
          planEvidence: 'Plan evidence',
          currentPrompt: 'Current prompt',
          regenerate: 'Regenerate path',
          regenerateHint: 'Go to the profile page to set exam date and regenerate the study path.'
        };

  const pathTitle = resolvePathTitle(activeStudyPathTitleKey, blueprint.pathTitle, language);

  return (
    <section className="mt-5 rounded-lg border border-slate-200 bg-white p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-normal text-slate-500">{copy.eyebrow}</p>
          <h2 className="mt-2 text-2xl font-semibold text-slate-950">{pathTitle}</h2>
          <p className="mt-2 text-sm text-slate-600">{copy.hint}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
            {checkedInToday ? copy.streakToday : copy.streak}
          </span>
          <div className="rounded-lg bg-slate-950 px-3 py-2 text-xs font-semibold uppercase tracking-normal text-white">
            {localize(trackChip, language)}
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
        <p className="text-sm text-slate-600">{copy.regenerateHint}</p>
        <Link
          href="/profile"
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-300"
        >
          {copy.regenerate}
          <ArrowUpRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="mt-5 space-y-3">
        {activeStudyPathPlan?.mode === 'short_sprint' &&
          activeStudyPathPlan.sprintAdvice.map((item, index) => {
            const pathItem = buildPathItemFromSprint(item, index);
            const completed = isPathCompletedToday(pathItem.id);
            const active = selectedPathItem?.id === pathItem.id;
            return (
              <button
                key={`${item.focus}-${index}`}
                type="button"
                onClick={() => onSelectPathItem(pathItem)}
                className={`flex w-full items-start gap-3 rounded-lg border p-4 text-left transition ${
                  active
                    ? 'border-sky-300 bg-sky-50'
                    : completed
                      ? 'border-emerald-200 bg-emerald-50/60'
                      : 'border-amber-200 bg-amber-50 hover:border-amber-300'
                }`}
              >
                <div
                  className={`mt-0.5 flex h-9 w-9 items-center justify-center rounded-lg text-sm font-semibold ${
                    completed ? 'bg-emerald-600 text-white' : 'bg-white text-amber-700'
                  }`}
                >
                  {completed ? <CheckCircle2 className="h-4 w-4" /> : index + 1}
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-slate-950">{localize(item.focus, language)}</p>
                  <p className="mt-2 text-sm leading-7 text-slate-600">{localize(item.dailyAction, language)}</p>
                  <p className="mt-1 text-xs leading-5 text-slate-500">{localize(item.avoid, language)}</p>
                </div>
              </button>
            );
          })}

        {activeStudyPathPlan &&
          activeStudyPathPlan.mode !== 'short_sprint' &&
          activeStudyPathPlan.studyPlan.map((phase, index) => {
            const pathItem = buildPathItemFromPhase(phase, index);
            const completed = isPathCompletedToday(pathItem.id);
            const active = selectedPathItem?.id === pathItem.id;
            return (
              <button
                key={`${phase.phase}-${phase.dateRange}`}
                type="button"
                onClick={() => onSelectPathItem(pathItem)}
                className={`flex w-full items-start gap-3 rounded-lg border p-4 text-left transition ${
                  active
                    ? 'border-sky-300 bg-sky-50'
                    : completed
                      ? 'border-emerald-200 bg-emerald-50/60'
                      : 'border-slate-200 bg-slate-50 hover:border-slate-300'
                }`}
              >
                <div
                  className={`mt-0.5 flex h-9 w-9 items-center justify-center rounded-lg text-sm font-semibold ${
                    completed ? 'bg-emerald-600 text-white' : 'bg-white text-slate-700'
                  }`}
                >
                  {completed ? <CheckCircle2 className="h-4 w-4" /> : index + 1}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-slate-950">{localize(phase.phase, language)}</p>
                    <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[11px] tracking-normal text-slate-500">
                      {phase.dateRange}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-7 text-slate-600">{localize(phase.goal, language)}</p>
                  <p className="mt-1 text-xs leading-5 text-slate-500">{localize(phase.practiceFrequency, language)}</p>
                </div>
              </button>
            );
          })}

        {!activeStudyPathPlan &&
          blueprint.pathSteps.map((step, index) => {
            const pathItem = buildPathItemFromBlueprint(step, index);
            const completed = isPathCompletedToday(pathItem.id);
            const active = selectedPathItem?.id === pathItem.id;
            return (
              <button
                key={step.title}
                type="button"
                onClick={() => onSelectPathItem(pathItem)}
                className={`flex w-full items-start gap-3 rounded-lg border p-4 text-left transition ${
                  active
                    ? 'border-sky-300 bg-sky-50'
                    : completed
                      ? 'border-emerald-200 bg-emerald-50/60'
                      : 'border-slate-200 bg-slate-50 hover:border-slate-300'
                }`}
              >
                <div
                  className={`mt-0.5 flex h-9 w-9 items-center justify-center rounded-lg text-sm font-semibold ${
                    completed ? 'bg-emerald-600 text-white' : 'bg-white text-slate-700'
                  }`}
                >
                  {completed ? <CheckCircle2 className="h-4 w-4" /> : index + 1}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-slate-950">{localize(step.title, language)}</p>
                    <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[11px] uppercase tracking-normal text-slate-500">
                      {step.time}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-7 text-slate-600">{localize(step.detail, language)}</p>
                </div>
              </button>
            );
          })}
      </div>

      {selectedPathItem && (
        <>
          <DailyStudyTaskPanel
            language={language}
            mode={mode}
            profile={profile}
            plan={activeStudyPathPlan}
            pathItem={selectedPathItem}
            defaultMinutes={targetSettings.minutesPerDay}
            isCompletedToday={isPathCompletedToday(selectedPathItem.id)}
            onClose={() => onSelectPathItem(null)}
            onCheckin={onCheckin}
          />
          <PersonalizedPracticePanel
            language={language}
            mode={mode}
            profile={profile}
            plan={activeStudyPathPlan}
            pathItem={selectedPathItem}
            defaultMinutes={targetSettings.minutesPerDay}
            isCompletedToday={isPathCompletedToday(selectedPathItem.id)}
            onProfileChange={onProfileChange}
            onCheckin={onCheckin}
          />
        </>
      )}

      <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-4">
        <p className="text-xs uppercase tracking-normal text-slate-500">
          {activeStudyPathPlan ? copy.planEvidence : copy.currentPrompt}
        </p>
        <p className="mt-3 text-sm leading-7 text-slate-700">
          {localize(
            activeStudyPathPlan
              ? activeStudyPathPlan.adjustmentReason[0] ?? activeStudyPathPlan.riskNotes[0] ?? ''
              : blueprint.samplePrompt,
            language
          )}
        </p>
      </div>
    </section>
  );
}
