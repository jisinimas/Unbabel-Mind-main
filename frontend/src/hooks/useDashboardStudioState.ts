'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  getLearningDimensionsForMode,
  getResourceTypesForMode,
  getSortedLearningDimensions,
  getTrackByMode,
  normalizeTargetSettings,
  retargetLearningProfile,
  targetScoreConfigs,
  trackBlueprints
} from '@/data/englishLearning';
import { loadPreStudyDiagnostic } from '@/data/preStudyDiagnostic';
import type { AgentPipelineResult } from '@/types/agentPipeline';
import type { ExamModeId, LearningProfile, StudyPathPlan } from '@/types/learning';
import type { SelectedPathItem } from '@/types/dailyStudyTask';
import { runAgentPipeline } from '@/utils/agentPipeline';
import { loadGeneratedPack } from '@/utils/generatedResources';
import {
  createHydrationSafeLearningProfile,
  loadStoredLearningProfile,
  saveStoredLearningProfile
} from '@/utils/learningProfile';
import { getRecentPracticeRecords } from '@/utils/practiceRecords';
import {
  getDaysUntilExam,
  getStoredExamDate,
  loadStoredStudyPathPlan
} from '@/utils/studyPlanning';
import {
  getCheckinStreakDays,
  hasCheckinToday,
  isPathItemCompletedOnDate
} from '@/utils/dailyCheckins';

/**
 * 工作台画像、多智能体与学习路径的共享状态。
 */
export const useDashboardStudioState = () => {
  const [activeMode, setActiveMode] = useState<ExamModeId>('cet4');
  const [profile, setProfile] = useState<LearningProfile>(() => createHydrationSafeLearningProfile());
  const [hydrated, setHydrated] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [activeStage, setActiveStage] = useState('');
  const [completedStages, setCompletedStages] = useState<string[]>([]);
  const [stageNotes, setStageNotes] = useState<Record<string, string>>({});
  const [stageProgress, setStageProgress] = useState<Record<string, string>>({});
  const [generateMessage, setGenerateMessage] = useState('');
  const [studyPathPlan, setStudyPathPlan] = useState<StudyPathPlan | null>(null);
  const [examDate, setExamDate] = useState('');
  const [generatedPack, setGeneratedPack] = useState<AgentPipelineResult | null>(null);
  const [selectedPathItem, setSelectedPathItem] = useState<SelectedPathItem | null>(null);
  const [checkinTick, setCheckinTick] = useState(0);

  useEffect(() => {
    const stored = loadStoredLearningProfile();
    setProfile(stored);
    setActiveMode(stored.mode);
    setExamDate(getStoredExamDate());
    setStudyPathPlan(loadStoredStudyPathPlan());
    setGeneratedPack(loadGeneratedPack(stored.mode));
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveStoredLearningProfile(profile);
  }, [hydrated, profile]);

  const track = useMemo(() => getTrackByMode(activeMode), [activeMode]);
  const blueprint = trackBlueprints[activeMode];
  const targetSettings = normalizeTargetSettings(activeMode, profile.targetSettings);
  const modeLearningDimensions = useMemo(
    () => getLearningDimensionsForMode(activeMode),
    [activeMode]
  );
  const sortedDimensions = useMemo(
    () => getSortedLearningDimensions(activeMode, profile.dimensions),
    [activeMode, profile.dimensions]
  );
  const availableResourceTypes = useMemo(() => getResourceTypesForMode(activeMode), [activeMode]);
  const daysUntilExam = useMemo(() => (examDate ? getDaysUntilExam(examDate) : null), [examDate]);
  const activeStudyPathPlan = studyPathPlan?.examType === activeMode ? studyPathPlan : null;
  void checkinTick;
  const checkinStreak = getCheckinStreakDays(activeMode);
  const checkedInToday = hasCheckinToday(activeMode);
  const isPathCompletedToday = (pathItemId: string) =>
    isPathItemCompletedOnDate(activeMode, pathItemId);
  const activeStudyPathTitle = activeStudyPathPlan
    ? activeStudyPathPlan.mode === 'short_sprint'
      ? 'short_sprint'
      : activeStudyPathPlan.mode === 'compressed_plan'
        ? 'compressed_plan'
        : 'full_plan'
    : 'blueprint';

  const handleModeChange = useCallback((mode: ExamModeId) => {
    setActiveMode(mode);
    setGeneratedPack(loadGeneratedPack(mode));
    setSelectedPathItem(null);
    setProfile(prev => {
      const next = retargetLearningProfile(prev, mode);
      saveStoredLearningProfile(next);
      return next;
    });
  }, []);

  const handleGenerate = useCallback(async (language: 'zh' | 'en') => {
    setIsGenerating(true);
    setCompletedStages([]);
    setStageNotes({});
    setStageProgress({});
    setGenerateMessage('');
    setActiveStage('diagnostic');

    try {
      const practiceRecords = getRecentPracticeRecords(activeMode, 10);
      const { result, profile: nextProfile } = await runAgentPipeline({
        profile,
        mode: activeMode,
        language,
        studyPathPlan: activeStudyPathPlan,
        practiceRecords,
        callbacks: {
          onStageStart: stageId => setActiveStage(stageId),
          onStageProgress: (stageId, message) => {
            setStageProgress(prev => ({ ...prev, [stageId]: message }));
            setStageNotes(prev => ({ ...prev, [stageId]: message }));
          },
          onStageComplete: (stageId, note) => {
            setStageNotes(prev => ({ ...prev, [stageId]: note }));
            setStageProgress(prev => {
              const next = { ...prev };
              delete next[stageId];
              return next;
            });
            setCompletedStages(prev => (prev.includes(stageId) ? prev : [...prev, stageId]));
          }
        }
      });

      setGeneratedPack(result);
      setProfile(nextProfile);
      saveStoredLearningProfile(nextProfile);
      setGenerateMessage(
        result.generatedBy === 'ai' || result.generatedBy === 'mixed'
          ? language === 'zh'
            ? '多智能体流水线已完成，资源包已按画像生成并通过安全审核。'
            : 'Multi-agent pipeline finished; resources were generated and safety-reviewed.'
          : language === 'zh'
            ? 'AI 暂不可用，已使用本地规则生成可演示资源包。'
            : 'AI unavailable; a local fallback resource pack was generated.'
      );
    } catch (error) {
      console.warn('Agent pipeline failed:', error);
      setGenerateMessage(
        language === 'zh' ? '生成失败，请检查 AI 配置后重试。' : 'Generation failed. Check AI configuration and retry.'
      );
    } finally {
      setIsGenerating(false);
      setActiveStage('');
    }
  }, [activeMode, activeStudyPathPlan, profile]);

  const diagnosticResult = loadPreStudyDiagnostic(activeMode).result;

  return {
    activeMode,
    profile,
    setProfile,
    hydrated,
    handleModeChange,
    track,
    blueprint,
    targetConfig: targetScoreConfigs[activeMode],
    targetSettings,
    modeLearningDimensions,
    sortedDimensions,
    availableResourceTypes,
    daysUntilExam,
    examDate,
    activeStudyPathPlan,
    activeStudyPathTitle,
    checkinStreak,
    checkedInToday,
    isPathCompletedToday,
    selectedPathItem,
    setSelectedPathItem,
    setCheckinTick,
    isGenerating,
    handleGenerate,
    activeStage,
    completedStages,
    stageNotes,
    stageProgress,
    generateMessage,
    generatedPack,
    diagnosticResult
  };
};
