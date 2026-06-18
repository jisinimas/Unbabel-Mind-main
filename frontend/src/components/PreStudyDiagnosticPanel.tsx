'use client';

import { useEffect, useMemo, useState } from 'react';
import { Brain, CheckCircle2, Loader2, RotateCcw, Sparkles } from 'lucide-react';
import { buildPreStudyDiagnosticPrompt } from '@/data/aiPrompts';
import {
  buildLocalPreStudyDiagnosticResult,
  clearPreStudyDiagnostic,
  diagnosticDimensionLabels,
  diagnosticModuleLabels,
  getAvailableDiagnosticDimensions,
  getDiagnosticChoiceSummaries,
  getDiagnosticQuestionsForMode,
  hasCompletedDiagnosticChoices,
  loadPreStudyDiagnostic,
  mergeDiagnosticIntoLearningProfile,
  normalizePreStudyDiagnosticResult,
  postgradEnglishTrackLabels,
  savePreStudyDiagnostic
} from '@/data/preStudyDiagnostic';
import { getTrackByMode } from '@/data/englishLearning';
import type { ExamModeId, LearningProfile } from '@/types/learning';
import type { DiagnosticChoices, PreStudyDiagnosticResult } from '@/types/preStudyDiagnostic';
import { generateAiText } from '@/utils/aiClient';
import { saveStoredLearningProfile } from '@/utils/learningProfile';
import { parseAiJson } from '@/utils/parseAiJson';
import { checkTokenAndWarn } from '@/utils/tokenCheck';

type PreStudyDiagnosticPanelProps = {
  language: 'zh' | 'en';
  mode: ExamModeId;
  profile: LearningProfile;
  onProfileChange: (profile: LearningProfile) => void;
};

const getCopy = (language: 'zh' | 'en') =>
  language === 'zh'
    ? {
        eyebrow: 'Pre-study diagnostic',
        title: '学习前摸底',
        description: '正式学习前先用选项题确认基础、行为和薄弱项。系统会生成初始画像，并推荐优先入口。',
        resultTitle: '摸底画像',
        startAgain: '清空重做',
        submit: '生成摸底画像',
        updateSubmit: '更新摸底画像',
        generating: '正在生成摸底画像...',
        fallback: 'AI 摸底暂不可用，已使用本地规则生成基础画像。',
        incomplete: '请先完成所有摸底题。',
        changed: '选项已变更，请重新生成以更新画像。',
        selected: '已选',
        single: '单选',
        multi: '可多选',
        strengths: '优势',
        weaknesses: '薄弱项',
        recommended: '优先入口',
        studyPace: '学习节奏',
        postgradTrack: '考研方向',
        riskNotes: '提示',
        conservative: '保守估计',
        aiGenerated: 'AI 生成',
        localGenerated: '本地规则',
        emptyResult: '完成摸底后这里会显示初始画像。',
        hiddenNote: '已根据当前考试类型隐藏无关模块。'
      }
    : {
        eyebrow: 'Pre-study diagnostic',
        title: 'Before-study check',
        description:
          'Answer option-based questions before learning starts. The system builds an initial profile and recommends priority modules.',
        resultTitle: 'Diagnostic profile',
        startAgain: 'Clear and retake',
        submit: 'Generate profile',
        updateSubmit: 'Update profile',
        generating: 'Generating profile...',
        fallback: 'AI diagnostic is unavailable, so a local profile was generated.',
        incomplete: 'Please complete all diagnostic questions first.',
        changed: 'Choices changed. Regenerate the profile to update the result.',
        selected: 'Selected',
        single: 'Single choice',
        multi: 'Multiple choice',
        strengths: 'Strengths',
        weaknesses: 'Weaknesses',
        recommended: 'Priority modules',
        studyPace: 'Study pace',
        postgradTrack: 'Postgraduate track',
        riskNotes: 'Notes',
        conservative: 'Conservative',
        aiGenerated: 'AI generated',
        localGenerated: 'Local rules',
        emptyResult: 'Complete the diagnostic to see the initial profile here.',
        hiddenNote: 'Irrelevant modules are hidden for the current exam.'
      };

export function PreStudyDiagnosticPanel({
  language,
  mode,
  profile,
  onProfileChange
}: PreStudyDiagnosticPanelProps) {
  const copy = getCopy(language);
  const track = getTrackByMode(mode);
  const questions = useMemo(() => getDiagnosticQuestionsForMode(mode), [mode]);
  const availableDimensions = useMemo(() => getAvailableDiagnosticDimensions(mode), [mode]);
  const [choices, setChoices] = useState<DiagnosticChoices>({});
  const [result, setResult] = useState<PreStudyDiagnosticResult | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [message, setMessage] = useState('');
  const [hasEditedAfterResult, setHasEditedAfterResult] = useState(false);

  useEffect(() => {
    const stored = loadPreStudyDiagnostic(mode);
    setChoices(stored.choices);
    setResult(stored.result);
    setMessage('');
    setHasEditedAfterResult(false);
  }, [mode]);

  const completed = hasCompletedDiagnosticChoices(mode, choices);
  const selectedCount = Object.values(choices).reduce((sum, selected) => sum + selected.length, 0);

  const updateChoice = (questionId: string, optionId: string, multi?: boolean) => {
    setMessage('');
    setChoices(current => {
      const currentSelected = current[questionId] ?? [];
      const nextSelected = multi
        ? currentSelected.includes(optionId)
          ? currentSelected.filter(item => item !== optionId)
          : [...currentSelected, optionId]
        : [optionId];
      const nextChoices = {
        ...current,
        [questionId]: nextSelected
      };
      savePreStudyDiagnostic(mode, { choices: nextChoices, result });
      if (result) {
        setHasEditedAfterResult(true);
      }
      return nextChoices;
    });
  };

  const applyResultToProfile = (nextResult: PreStudyDiagnosticResult) => {
    const nextProfile = mergeDiagnosticIntoLearningProfile(profile, nextResult);
    onProfileChange(nextProfile);
    saveStoredLearningProfile(nextProfile);
  };

  const handleGenerate = async () => {
    if (!completed) {
      setMessage(copy.incomplete);
      return;
    }

    setIsGenerating(true);
    setMessage('');

    const fallback = buildLocalPreStudyDiagnosticResult({
      mode,
      targetScore: profile.targetScore,
      choices,
      language
    });
    let nextResult = fallback;
    let usedFallback = false;

    try {
      const hasToken = await checkTokenAndWarn();
      if (!hasToken) {
        usedFallback = true;
      } else {
        const prompt = buildPreStudyDiagnosticPrompt({
          modeId: mode,
          modeName: track.name,
          targetScore: profile.targetScore,
          diagnosticChoices: getDiagnosticChoiceSummaries(mode, choices, language),
          fallbackResult: fallback,
          language
        });

        const generatedText = await generateAiText(prompt.userPrompt, {
          task: 'pre-study-diagnostic',
          systemPrompt: prompt.systemPrompt
        });

        nextResult = normalizePreStudyDiagnosticResult(
          parseAiJson(generatedText),
          fallback,
          mode,
          profile.targetScore
        );
      }
    } catch (error) {
      usedFallback = true;
      console.warn('Pre-study diagnostic used local fallback:', error);
    }

    setResult(nextResult);
    savePreStudyDiagnostic(mode, { choices, result: nextResult });
    applyResultToProfile(nextResult);
    setMessage(usedFallback || nextResult.generatedBy === 'local' ? copy.fallback : '');
    setHasEditedAfterResult(false);
    setIsGenerating(false);
  };

  const handleReset = () => {
    clearPreStudyDiagnostic(mode);
    setChoices({});
    setResult(null);
    setMessage('');
    setHasEditedAfterResult(false);
  };

  return (
    <section className="mt-5 rounded-lg border border-slate-200 bg-white p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="text-[11px] uppercase tracking-normal text-emerald-700">{copy.eyebrow}</p>
          <h2 className="mt-2 text-2xl font-semibold text-slate-950">{copy.title}</h2>
          <p className="mt-2 max-w-3xl text-sm leading-7 text-slate-600">{copy.description}</p>
          <p className="mt-1 text-xs text-slate-500">{copy.hiddenNote}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600">
            <Brain className="h-4 w-4 text-emerald-600" />
            {track.chip}
          </span>
          <span className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600">
            {copy.selected} {selectedCount}
          </span>
          {result && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-950"
            >
              <RotateCcw className="h-4 w-4" />
              {copy.startAgain}
            </button>
          )}
        </div>
      </div>

      {message && (
        <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {message}
        </div>
      )}

      {hasEditedAfterResult && (
        <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {copy.changed}
        </div>
      )}

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        {questions.map((question, index) => {
          const selected = choices[question.id] ?? [];
          return (
            <article key={question.id} className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-emerald-700">
                    {language === 'zh' ? `第 ${index + 1} 题` : `Question ${index + 1}`}
                  </p>
                  <h3 className="mt-2 text-lg font-semibold text-slate-950">
                    {language === 'zh' ? question.title : question.titleEn}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    {language === 'zh' ? question.prompt : question.promptEn}
                  </p>
                </div>
                <span className="shrink-0 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-slate-500">
                  {question.multi ? copy.multi : copy.single}
                </span>
              </div>

              <div className="mt-4 grid gap-2">
                {question.options.map(option => {
                  const active = selected.includes(option.id);
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => updateChoice(question.id, option.id, question.multi)}
                      className={`rounded-lg border p-3 text-left transition ${
                        active
                          ? 'border-emerald-300 bg-emerald-50'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <span
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                            active ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-slate-300'
                          }`}
                        >
                          {active && <CheckCircle2 className="h-3.5 w-3.5" />}
                        </span>
                        <span>
                          <span className="block text-sm font-semibold text-slate-950">
                            {language === 'zh' ? option.label : option.labelEn}
                          </span>
                          <span className="mt-1 block text-xs leading-5 text-slate-500">
                            {language === 'zh' ? option.detail : option.detailEn}
                          </span>
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </article>
          );
        })}
      </div>

      <div className="mt-5 flex justify-end">
        <button
          type="button"
          onClick={() => void handleGenerate()}
          disabled={isGenerating}
          className="inline-flex items-center gap-2 rounded-lg bg-slate-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isGenerating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {isGenerating ? copy.generating : result ? copy.updateSubmit : copy.submit}
        </button>
      </div>

      {result ? (
        <div className="mt-5 grid gap-4 lg:grid-cols-[1fr_1.2fr]">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-semibold text-slate-950">{copy.resultTitle}</h3>
              <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-emerald-700">
                {result.generatedBy === 'ai' ? copy.aiGenerated : copy.localGenerated}
                {result.conservative ? ` · ${copy.conservative}` : ''}
              </span>
            </div>
            <div className="mt-4 space-y-3">
              {result.postgradTrack && (
                <div className="rounded-lg border border-emerald-200 bg-white px-3 py-2">
                  <p className="text-xs text-slate-500">{copy.postgradTrack}</p>
                  <p className="mt-1 text-sm font-semibold text-emerald-700">
                    {postgradEnglishTrackLabels[result.postgradTrack][language]}
                  </p>
                </div>
              )}
              {availableDimensions.map(dimension => (
                <div key={dimension}>
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>{diagnosticDimensionLabels[dimension][language]}</span>
                    <span>{result.dimensions[dimension]} / 100</span>
                  </div>
                  <div className="mt-2 h-2 rounded-full bg-white">
                    <div
                      className="h-full rounded-full bg-emerald-500"
                      style={{ width: `${result.dimensions[dimension]}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <p className="font-semibold text-slate-950">{copy.strengths}</p>
              <ul className="mt-3 space-y-2 text-sm leading-6 text-slate-600">
                {result.strengths.map(item => (
                  <li key={item}>· {item}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <p className="font-semibold text-slate-950">{copy.weaknesses}</p>
              <ul className="mt-3 space-y-2 text-sm leading-6 text-slate-600">
                {result.weaknesses.map(item => (
                  <li key={item}>· {item}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <p className="font-semibold text-slate-950">{copy.recommended}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {result.recommendedModules.map(module => (
                  <span key={module} className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-slate-600">
                    {diagnosticModuleLabels[module][language]}
                  </span>
                ))}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <p className="font-semibold text-slate-950">{copy.studyPace}</p>
              <p className="mt-3 text-sm leading-6 text-slate-600">{result.studyPace || copy.emptyResult}</p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-4 md:col-span-2">
              <p className="font-semibold text-slate-950">{copy.riskNotes}</p>
              <ul className="mt-3 space-y-2 text-sm leading-6 text-slate-600">
                {result.riskNotes.map(item => (
                  <li key={item}>· {item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
