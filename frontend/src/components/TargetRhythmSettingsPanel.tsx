'use client';

import { useEffect, useMemo, useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import {
  getExtraPracticeOptionsForMode,
  normalizeTargetSettings,
  syncProfileLearningSettings,
  targetScoreConfigs
} from '@/data/englishLearning';
import type { LearningProfile, LearningTargetSettings } from '@/types/learning';
import {
  createHydrationSafeLearningProfile,
  loadStoredLearningProfile,
  saveStoredLearningProfile
} from '@/utils/learningProfile';
import {
  getDaysUntilExam,
  getStoredExamDate,
  getStudyPlanMode,
  getTodayDateValue,
  saveStoredExamDate
} from '@/utils/studyPlanning';

export type TargetRhythmSettingsSection = 'target' | 'rhythm';

const formatDaysUntilExam = (days: number | null, language: 'zh' | 'en') => {
  if (days === null) return language === 'zh' ? '未设置考试日期' : 'Exam date not set';
  if (days < 0) return language === 'zh' ? '考试日期已过期' : 'Exam date has passed';
  if (days === 0) return language === 'zh' ? '今天考试' : 'Exam today';
  return language === 'zh' ? `剩余 ${days} 天` : `${days} days left`;
};

const formatPlanModeFromDays = (days: number | null, language: 'zh' | 'en') => {
  if (days === null || days < 0) return language === 'zh' ? '待生成路径' : 'Plan pending';

  const mode = getStudyPlanMode(days);
  if (mode === 'short_sprint') return language === 'zh' ? '短期冲刺模式' : 'Short sprint mode';
  if (mode === 'compressed_plan') return language === 'zh' ? '压缩备考模式' : 'Compressed plan mode';
  return language === 'zh' ? '完整规划模式' : 'Full plan mode';
};

type TargetRhythmSettingsPanelProps = {
  /** 当前展示的设置分区 */
  section: TargetRhythmSettingsSection;
};

/**
 * 目标分数与学习节奏的可编辑设置面板，供 Dashboard 设置页复用。
 */
export const TargetRhythmSettingsPanel = ({ section }: TargetRhythmSettingsPanelProps) => {
  const { language } = useLanguage();
  const [profile, setProfile] = useState<LearningProfile>(() => createHydrationSafeLearningProfile());
  const [examDate, setExamDate] = useState('');
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setProfile(loadStoredLearningProfile());
    setExamDate(getStoredExamDate());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveStoredLearningProfile(profile);
  }, [hydrated, profile]);

  const activeMode = profile.mode;
  const targetConfig = targetScoreConfigs[activeMode];
  const targetSettings = normalizeTargetSettings(activeMode, profile.targetSettings);
  const selectedExtraPractice = new Set(targetSettings.extraPractice);
  const availableExtraPracticeOptions = useMemo(
    () => getExtraPracticeOptionsForMode(activeMode),
    [activeMode]
  );
  const weeklyMinutes = targetSettings.studyDaysPerWeek * targetSettings.minutesPerDay;
  const daysUntilExam = useMemo(() => (examDate ? getDaysUntilExam(examDate) : null), [examDate]);
  const daysUntilExamLabel = formatDaysUntilExam(daysUntilExam, language);
  const daysUntilExamModeLabel = formatPlanModeFromDays(daysUntilExam, language);

  const updateTargetSettings = (updates: Partial<LearningTargetSettings>) => {
    setProfile(prev => {
      const next = syncProfileLearningSettings({
        ...prev,
        targetSettings: normalizeTargetSettings(prev.mode, {
          ...prev.targetSettings,
          ...updates
        }),
        lastUpdated: new Date().toISOString()
      });
      saveStoredLearningProfile(next);
      return next;
    });
  };

  const handleExamDateChange = (value: string) => {
    setExamDate(value);
    saveStoredExamDate(value);
  };

  const toggleExtraPractice = (optionId: string) => {
    const current = targetSettings.extraPractice;
    if (current.includes(optionId) && current.length <= 1) return;

    const nextExtraPractice = current.includes(optionId)
      ? current.filter(item => item !== optionId)
      : [...current, optionId];

    updateTargetSettings({
      extraPractice: nextExtraPractice
    });
  };

  if (!hydrated) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white p-8 text-sm text-slate-500">
        {language === 'zh' ? '加载设置中…' : 'Loading settings…'}
      </div>
    );
  }

  if (section === 'target') {
    return (
      <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 md:p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="font-semibold text-slate-950">
              {language === 'zh' ? '目标分数' : 'Target score'}
            </p>
            <p className="text-xs text-slate-500">
              {language === 'zh' ? targetConfig.label : targetConfig.labelEn}: {targetConfig.min} -{' '}
              {targetConfig.max}
            </p>
          </div>
          <span className="rounded-full bg-white px-3 py-1 text-sm font-semibold text-emerald-700">
            {profile.targetScore}
          </span>
        </div>
        <p className="mt-3 text-xs leading-5 text-slate-500">
          {language === 'zh'
            ? '分项目标会自动汇总为总目标，四六级、考研英语和托福按分项累加，雅思按四项均分换算。'
            : 'Section targets roll up into the total score. CET/postgrad/TOEFL sum sections; IELTS averages the four bands.'}
        </p>

        <div className="mt-5 space-y-5">
          {targetConfig.sections.map(targetSection => {
            const sectionScore = targetSettings.sectionScores[targetSection.id] ?? targetSection.defaultValue;
            const updateSectionScore = (value: number) =>
              updateTargetSettings({
                sectionScores: {
                  ...targetSettings.sectionScores,
                  [targetSection.id]: value
                }
              });

            return (
              <div key={targetSection.id} className="rounded-lg border border-slate-200 bg-white p-4">
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="font-medium text-slate-700">
                    {language === 'zh' ? targetSection.label : targetSection.labelEn}
                  </span>
                  <input
                    type="number"
                    min={targetSection.min}
                    max={targetSection.max}
                    step={targetSection.step}
                    value={sectionScore}
                    onChange={event => updateSectionScore(Number(event.target.value))}
                    aria-label={language === 'zh' ? targetSection.label : targetSection.labelEn}
                    className="w-24 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-center text-sm font-semibold text-slate-900 outline-none focus:border-emerald-300"
                  />
                </div>
                <input
                  type="range"
                  min={targetSection.min}
                  max={targetSection.max}
                  step={targetSection.step}
                  value={sectionScore}
                  onChange={event => updateSectionScore(Number(event.target.value))}
                  className="mt-4 h-2 w-full cursor-pointer appearance-none rounded-full bg-slate-200 accent-emerald-600"
                />
                <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
                  <span>{targetSection.min}</span>
                  <span>{targetSection.max}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 md:p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="font-semibold text-slate-950">
              {language === 'zh' ? '学习节奏' : 'Study rhythm'}
            </p>
            <p className="text-xs text-slate-500">
              {language === 'zh' ? '每周 3-7 天，每天 20-120 分钟' : '3-7 days/week, 20-120 minutes/day'}
            </p>
          </div>
          <span className="rounded-full bg-white px-3 py-1 text-sm font-semibold text-emerald-700">
            {language === 'zh' ? `每周 ${weeklyMinutes} 分钟` : `${weeklyMinutes} min/week`}
          </span>
        </div>

        <div className="mt-5 space-y-5">
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-600">
                {language === 'zh' ? '每周学习天数' : 'Study days per week'}
              </span>
              <input
                type="number"
                min={3}
                max={7}
                step={1}
                value={targetSettings.studyDaysPerWeek}
                onChange={event => updateTargetSettings({ studyDaysPerWeek: Number(event.target.value) })}
                aria-label={language === 'zh' ? '每周学习天数' : 'Study days per week'}
                className="w-20 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-center text-sm font-semibold text-slate-900 outline-none focus:border-emerald-300"
              />
            </div>
            <input
              type="range"
              min={3}
              max={7}
              step={1}
              value={targetSettings.studyDaysPerWeek}
              onChange={event => updateTargetSettings({ studyDaysPerWeek: Number(event.target.value) })}
              className="mt-3 h-2 w-full cursor-pointer appearance-none rounded-full bg-slate-200 accent-emerald-600"
            />
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-600">
                {language === 'zh' ? '每天学习时长' : 'Minutes per day'}
              </span>
              <input
                type="number"
                min={20}
                max={120}
                step={5}
                value={targetSettings.minutesPerDay}
                onChange={event => updateTargetSettings({ minutesPerDay: Number(event.target.value) })}
                aria-label={language === 'zh' ? '每天学习时长' : 'Minutes per day'}
                className="w-24 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-center text-sm font-semibold text-slate-900 outline-none focus:border-emerald-300"
              />
            </div>
            <input
              type="range"
              min={20}
              max={120}
              step={5}
              value={targetSettings.minutesPerDay}
              onChange={event => updateTargetSettings({ minutesPerDay: Number(event.target.value) })}
              className="mt-3 h-2 w-full cursor-pointer appearance-none rounded-full bg-slate-200 accent-emerald-600"
            />
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-emerald-600" />
                <div>
                  <p className="text-sm font-semibold text-slate-950">
                    {language === 'zh' ? '考试日期' : 'Exam date'}
                  </p>
                  <p className="text-xs text-slate-500">{daysUntilExamModeLabel}</p>
                </div>
              </div>
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  typeof daysUntilExam === 'number' && daysUntilExam <= 14 && daysUntilExam >= 0
                    ? 'bg-amber-50 text-amber-700'
                    : 'bg-emerald-50 text-emerald-700'
                }`}
              >
                {daysUntilExamLabel}
              </span>
            </div>
            <input
              type="date"
              min={getTodayDateValue()}
              value={examDate}
              onChange={event => handleExamDateChange(event.target.value)}
              aria-label={language === 'zh' ? '考试日期' : 'Exam date'}
              className="mt-3 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-900 outline-none focus:border-emerald-300"
            />
            <p className="mt-2 text-xs leading-5 text-slate-500">
              {language === 'zh'
                ? '剩余天数会同步影响画像页的考前路径生成。'
                : 'Days left will sync into profile-based study path planning.'}
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 md:p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="font-semibold text-slate-950">
              {language === 'zh' ? '加练选项' : 'Extra practice'}
            </p>
            <p className="text-xs text-slate-500">
              {language === 'zh'
                ? '至少保留 1 项，资源生成会优先照顾这些任务。'
                : 'Keep at least one option; resource generation prioritizes these drills.'}
            </p>
          </div>
          <span className="rounded-full bg-white px-3 py-1 text-sm font-semibold text-emerald-700">
            {language === 'zh'
              ? `${targetSettings.extraPractice.length} 项`
              : `${targetSettings.extraPractice.length} selected`}
          </span>
        </div>

        <div className="mt-4 grid gap-3">
          {availableExtraPracticeOptions.map(option => {
            const active = selectedExtraPractice.has(option.id);
            const onlySelected = active && targetSettings.extraPractice.length === 1;

            return (
              <label
                key={option.id}
                className={`flex gap-3 rounded-lg border p-3 transition ${
                  onlySelected ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'
                } ${
                  active
                    ? 'border-emerald-300 bg-emerald-50'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <input
                  type="checkbox"
                  checked={active}
                  onChange={() => toggleExtraPractice(option.id)}
                  disabled={onlySelected}
                  className="mt-1 h-4 w-4 rounded border-slate-300 accent-emerald-600"
                />
                <span>
                  <span className="block text-sm font-semibold text-slate-950">{option.label}</span>
                  <span className="mt-1 block text-xs leading-5 text-slate-500">{option.description}</span>
                </span>
              </label>
            );
          })}
        </div>
      </div>
    </div>
  );
};
