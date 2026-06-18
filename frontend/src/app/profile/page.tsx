'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Clock,
  FileText,
  ListChecks,
  RefreshCw,
  Sparkles,
  Target,
  UserCircle2
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { PreStudyDiagnosticPanel } from '@/components/PreStudyDiagnosticPanel';
import { usePageTitle } from '@/utils/usePageTitle';
import { generateAiText } from '@/utils/aiClient';
import { checkTokenAndWarn } from '@/utils/tokenCheck';
import { buildConversationalProfilePrompt, buildStudyPathPrompt } from '@/data/aiPrompts';
import {
  examTracks,
  getLearningDimensionsForMode,
  getTrackByMode,
  normalizeBehaviorSignals,
  normalizeTargetSettings,
  retargetLearningProfile,
  summarizeBehaviorSignals,
  syncProfileLearningSettings,
  targetScoreConfigs
} from '@/data/englishLearning';
import type { ExamModeId, LearningProfile } from '@/types/learning';
import {
  createHydrationSafeLearningProfile,
  loadStoredLearningProfile,
  saveStoredLearningProfile,
  summarizeProfile
} from '@/utils/learningProfile';
import { getRecentPracticeRecords, loadPracticeRecords } from '@/utils/practiceRecords';
import { normalizeLearningProfileFromAi } from '@/utils/profileFromAi';
import { parseAiJson } from '@/utils/parseAiJson';
import {
  buildLocalStudyPathPlan,
  getDaysUntilExam,
  getStoredExamDate,
  getTodayDateValue,
  getWeakDimensions,
  loadStoredStudyPathPlan,
  normalizeStudyPathPlan,
  saveStoredExamDate,
  saveStoredStudyPathPlan
} from '@/utils/studyPlanning';
import type { PracticeRecord, StudyPathPlan } from '@/types/learning';

const validateOpenAIToken = (token: string): { valid: boolean; error?: string } => {
  if (!token) return { valid: false, error: 'Token is required' };
  if (token.length < 20) return { valid: false, error: 'Token is too short' };
  if (token.length > 200) return { valid: false, error: 'Token is too long' };
  return { valid: true };
};

const blurToken = (token: string): string => {
  if (!token || token.length < 10) return token;
  const prefix = token.substring(0, 12);
  const suffix = token.substring(token.length - 4);
  const middle = '*'.repeat(Math.min(8, token.length - 16));
  return `${prefix}${middle}${suffix}`;
};

const getProfileCopy = (language: 'zh' | 'en') =>
  language === 'zh'
    ? {
        pageTitle: 'English Atlas · 学习画像',
        profileBuilder: '画像构建',
        portraitTitle: '英语学习画像',
        learner: '学习者',
        backToStudio: '返回工作台',
        questionnaire: '学习前摸底',
        questionnaireTitle: '完成学习前摸底，生成初始画像。',
        questionnaireDescription: '系统会把选项转成结构化证据，再生成六维学习画像和推荐入口。',
        currentAnswers: '当前摸底答案',
        lastGeneratedAnswers: '上次摸底选项',
        selected: (count: number) => `已选 ${count} 项`,
        noSelection: '尚未选择任何选项。',
        noGeneratedSelection: '还没有完成摸底。',
        generating: '生成中',
        generateProfile: '生成画像',
        reset: '重置',
        profileSummary: '画像摘要',
        currentSnapshot: '当前学习快照',
        target: '目标',
        pace: '节奏',
        updated: '更新',
        now: '现在',
        sectionTargets: '分项目标',
        strengths: '优势',
        weaknesses: '短板',
        behaviorSignals: '行为信号',
        learningPath: '学习路径',
        learningPathDescription: '根据当前画像自动排序学习方向。',
        learningPathGenerated: '已生成计划',
        learningPathProfileBased: '画像建议',
        learningPathEmpty: '完成摸底后会显示学习方向。',
        dimensions: '六维画像',
        dimensionsTitle: '每次学习后微调画像。',
        profileNote: '画像依据',
        account: '账户',
        name: '姓名',
        email: '邮箱',
        notSet: '未设置',
        aiProviderToken: 'AI 服务 Token',
        configuredToken: '已配置 Token',
        notConfigured: '未配置',
        edit: '编辑',
        add: '添加',
        tokenPlaceholder: '粘贴 OpenAI 兼容接口或服务商 Token',
        save: '保存',
        cancel: '取消',
        tokenSaved: 'Token 已保存。',
        tokenRequired: 'Token 不能为空',
        tokenTooShort: 'Token 太短',
        tokenTooLong: 'Token 太长',
        tokenInvalid: 'Token 格式无效',
        tokenSaveFailed: 'Token 保存失败',
        planningEyebrow: '考前路径',
        planningTitle: '选择考试时间，生成学习路径。',
        planningDescription: '系统会结合目标分数、当前画像和最近做题记录，自动判断短期冲刺、压缩备考或完整规划。',
        examDate: '考试日期',
        examDateRequired: '请先选择考试日期。',
        examDateInvalid: '考试日期不能早于今天。',
        recentPractice: '最近做题记录',
        recordsCount: (count: number) => `${count} 条`,
        generatePlan: '生成学习路径',
        planning: '生成中',
        planGenerated: '学习路径已生成并同步到工作台。',
        planFallback: 'AI 规划暂不可用，已根据本地规则生成基础建议。',
        planMode: '备考模式',
        shortSprint: '短期冲刺',
        compressedPlan: '压缩备考',
        fullPlan: '完整规划',
        adjustedBy: '生成方式',
        aiGenerated: 'AI 生成',
        localGenerated: '本地规则',
        adjustmentReason: '画像微调依据',
        weakPriorities: '薄弱优先级',
        studyPlan: '阶段路径',
        sprintAdvice: '冲刺建议',
        riskNotes: '风险提示',
        dailyAction: '每日动作',
        avoid: '降低优先级',
        checkpoints: '检查指标',
        weeklyFocus: '每周重点',
        conversationalEyebrow: '对话式画像',
        conversationalTitle: '用自然语言描述你的学习情况',
        conversationalDescription:
          '无需繁琐表单，直接说出专业背景、目标分数、短板和偏好。系统会结合行为信号抽取六维画像并随学更新。',
        conversationalPlaceholder:
          '例如：我是大二学生，四级想冲 520，阅读还行但听力和写作偏弱，喜欢图文结合和错题回炉。',
        conversationalGenerate: '从描述更新画像',
        conversationalGenerating: '正在抽取画像...',
        conversationalFallback: 'AI 暂不可用，已保留当前画像。',
        conversationalRequired: '请先输入一段学习描述。',
        high: '高',
        medium: '中',
        low: '低'
      }
    : {
        pageTitle: 'English Atlas · Profile',
        profileBuilder: 'Profile builder',
        portraitTitle: 'English learning portrait',
        learner: 'Learner',
        backToStudio: 'Back to studio',
        questionnaire: 'Pre-study diagnostic',
        questionnaireTitle: 'Complete the pre-study diagnostic to build the initial profile.',
        questionnaireDescription:
          'The system converts choices into structured evidence, then builds a six-dimensional profile and recommended entry points.',
        currentAnswers: 'Current diagnostic answers',
        lastGeneratedAnswers: 'Last diagnostic choices',
        selected: (count: number) => `${count} selected`,
        noSelection: 'No choices selected yet.',
        noGeneratedSelection: 'No diagnostic has been completed yet.',
        generating: 'Generating',
        generateProfile: 'Generate profile',
        reset: 'Reset',
        profileSummary: 'Profile summary',
        currentSnapshot: 'Current learning snapshot',
        target: 'Target',
        pace: 'Pace',
        updated: 'Updated',
        now: 'Now',
        sectionTargets: 'Section targets',
        strengths: 'Strengths',
        weaknesses: 'Weaknesses',
        behaviorSignals: 'Behavior signals',
        learningPath: 'Learning path',
        learningPathDescription: 'Prioritized directions based on the current profile.',
        learningPathGenerated: 'Generated plan',
        learningPathProfileBased: 'Profile-based',
        learningPathEmpty: 'Complete the diagnostic to see learning directions.',
        dimensions: 'Six dimensions',
        dimensionsTitle: 'Fine-tune the profile after each session.',
        profileNote: 'Profile basis',
        account: 'Account',
        name: 'Name',
        email: 'Email',
        notSet: 'Not set',
        aiProviderToken: 'AI provider token',
        configuredToken: 'Configured token',
        notConfigured: 'Not configured',
        edit: 'Edit',
        add: 'Add',
        tokenPlaceholder: 'Paste an OpenAI-compatible or provider token',
        save: 'Save',
        cancel: 'Cancel',
        tokenSaved: 'Token saved successfully.',
        tokenRequired: 'Token is required',
        tokenTooShort: 'Token is too short',
        tokenTooLong: 'Token is too long',
        tokenInvalid: 'Invalid token format',
        tokenSaveFailed: 'Failed to save token',
        planningEyebrow: 'Exam path',
        planningTitle: 'Select an exam date and generate a study path.',
        planningDescription:
          'The system combines target score, current profile, and recent practice records to choose sprint, compressed, or full planning mode.',
        examDate: 'Exam date',
        examDateRequired: 'Please select an exam date first.',
        examDateInvalid: 'Exam date cannot be earlier than today.',
        recentPractice: 'Recent practice records',
        recordsCount: (count: number) => `${count} record${count === 1 ? '' : 's'}`,
        generatePlan: 'Generate study path',
        planning: 'Planning',
        planGenerated: 'Study path generated and synced to the studio.',
        planFallback: 'AI planning is unavailable, so a local baseline plan was generated.',
        planMode: 'Planning mode',
        shortSprint: 'Short sprint',
        compressedPlan: 'Compressed plan',
        fullPlan: 'Full plan',
        adjustedBy: 'Generated by',
        aiGenerated: 'AI',
        localGenerated: 'Local rules',
        adjustmentReason: 'Profile adjustment evidence',
        weakPriorities: 'Weak priorities',
        studyPlan: 'Study path',
        sprintAdvice: 'Sprint advice',
        riskNotes: 'Risk notes',
        dailyAction: 'Daily action',
        avoid: 'Lower priority',
        checkpoints: 'Checkpoints',
        weeklyFocus: 'Weekly focus',
        conversationalEyebrow: 'Conversational profile',
        conversationalTitle: 'Describe your learning situation in natural language',
        conversationalDescription:
          'Skip heavy forms and explain your background, target score, weak spots, and preferences. The system extracts a six-dimensional profile from dialogue evidence.',
        conversationalPlaceholder:
          'Example: I am a sophomore aiming for CET-4 520. Reading is okay, but listening and writing need work. I prefer examples and mistake review.',
        conversationalGenerate: 'Update profile from description',
        conversationalGenerating: 'Extracting profile...',
        conversationalFallback: 'AI is unavailable; the current profile was kept.',
        conversationalRequired: 'Please enter a learning description first.',
        high: 'High',
        medium: 'Medium',
        low: 'Low'
      };

const localizeTokenError = (error: string | undefined, copy: ReturnType<typeof getProfileCopy>) => {
  if (!error) return copy.tokenInvalid;
  if (error === 'Token is required') return copy.tokenRequired;
  if (error === 'Token is too short') return copy.tokenTooShort;
  if (error === 'Token is too long') return copy.tokenTooLong;
  return error;
};

const getPlanningModeLabel = (mode: StudyPathPlan['mode'], copy: ReturnType<typeof getProfileCopy>) => {
  if (mode === 'short_sprint') return copy.shortSprint;
  if (mode === 'compressed_plan') return copy.compressedPlan;
  return copy.fullPlan;
};

const getPriorityLabel = (priority: 'high' | 'medium' | 'low', copy: ReturnType<typeof getProfileCopy>) => {
  if (priority === 'high') return copy.high;
  if (priority === 'low') return copy.low;
  return copy.medium;
};

const mergeProfileFromStudyPlan = (profile: LearningProfile, plan: StudyPathPlan): LearningProfile => {
  const orderedDimensions = getLearningDimensionsForMode(profile.mode)
    .map(item => ({
      key: item.key,
      label: item.label,
      value: plan.adjustedProfile[item.key]
    }))
    .sort((a, b) => a.value - b.value);

  return syncProfileLearningSettings({
    ...profile,
    dimensions: plan.adjustedProfile,
    weaknesses: orderedDimensions.slice(0, 2).map(item => item.label),
    strengths: orderedDimensions.slice(-2).reverse().map(item => item.label),
    note: plan.adjustmentReason[0] || profile.note,
    lastUpdated: new Date().toISOString()
  });
};

export default function ProfilePage() {
  const { user } = useAuth();
  const { language } = useLanguage();
  const copy = getProfileCopy(language);
  usePageTitle(copy.pageTitle);
  const [profile, setProfile] = useState<LearningProfile>(() => createHydrationSafeLearningProfile());
  const [selectedMode, setSelectedMode] = useState<ExamModeId>('cet4');
  const [hydrated, setHydrated] = useState(false);
  const [openaiToken, setOpenaiToken] = useState('');
  const [tokenEditing, setTokenEditing] = useState(false);
  const [tokenError, setTokenError] = useState('');
  const [tokenSuccess, setTokenSuccess] = useState(false);
  const [editingToken, setEditingToken] = useState('');
  const [examDate, setExamDate] = useState('');
  const [practiceRecords, setPracticeRecords] = useState<PracticeRecord[]>([]);
  const [studyPlan, setStudyPlan] = useState<StudyPathPlan | null>(null);
  const [isPlanning, setIsPlanning] = useState(false);
  const [planningMessage, setPlanningMessage] = useState('');
  const [planningError, setPlanningError] = useState('');
  const [naturalLanguageInput, setNaturalLanguageInput] = useState('');
  const [isProfileGenerating, setIsProfileGenerating] = useState(false);
  const [profileGenerateMessage, setProfileGenerateMessage] = useState('');

  useEffect(() => {
    const stored = loadStoredLearningProfile();
    setProfile(stored);
    setSelectedMode(stored.mode);
    setExamDate(getStoredExamDate());
    setPracticeRecords(loadPracticeRecords());
    setStudyPlan(loadStoredStudyPathPlan());
    setNaturalLanguageInput(stored.motivation || '');
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveStoredLearningProfile(profile);
  }, [hydrated, profile]);

  useEffect(() => {
    loadConfigs();
  }, []);

  const loadConfigs = async () => {
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const response = await fetch('/api/profile/configs', { headers });
      if (response.ok) {
        const data = await response.json();
        setOpenaiToken(data.tokenPreview || data.openaiToken || '');
      }
    } catch (error) {
      console.warn('Profile config loading skipped:', error);
    }
  };

  const currentMode = useMemo(() => getTrackByMode(selectedMode), [selectedMode]);

  const profileSummary = useMemo(() => summarizeProfile(profile), [profile]);
  const currentTargetConfig = targetScoreConfigs[selectedMode];
  const currentTargetSettings = useMemo(
    () => normalizeTargetSettings(selectedMode, profile.targetSettings),
    [selectedMode, profile.targetSettings]
  );
  const profileBehaviorSignals = useMemo(
    () => normalizeBehaviorSignals(profile.behaviorSignals, selectedMode),
    [profile.behaviorSignals, selectedMode]
  );
  const profileBehaviorSummary = useMemo(
    () => summarizeBehaviorSignals(profileBehaviorSignals, selectedMode),
    [profileBehaviorSignals, selectedMode]
  );
  const recentPracticeRecords = useMemo(
    () => practiceRecords.filter(record => record.examType === selectedMode).slice(0, 10),
    [practiceRecords, selectedMode]
  );
  const daysUntilExam = useMemo(() => (examDate ? getDaysUntilExam(examDate) : null), [examDate]);
  const activeStudyPlan = studyPlan?.examType === selectedMode ? studyPlan : null;
  const profilePathPreview = useMemo(() => {
    if (activeStudyPlan) {
      if (activeStudyPlan.mode === 'short_sprint') {
        return activeStudyPlan.sprintAdvice.slice(0, 3).map((item, index) => ({
          title: item.focus || (language === 'zh' ? `冲刺重点 ${index + 1}` : `Sprint focus ${index + 1}`),
          detail: item.dailyAction || item.avoid,
          badge: language === 'zh' ? '冲刺' : 'Sprint'
        }));
      }

      return activeStudyPlan.studyPlan.slice(0, 3).map((phase, index) => ({
        title: phase.phase || (language === 'zh' ? `阶段 ${index + 1}` : `Phase ${index + 1}`),
        detail: phase.goal || phase.weeklyFocus[0] || phase.practiceFrequency,
        badge: phase.dateRange
      }));
    }

    const weakDimensions = getWeakDimensions(profile, 3);
    return weakDimensions.map((dimension, index) => ({
      title:
        language === 'zh'
          ? `${index + 1}. 优先提升 ${dimension.label}`
          : `${index + 1}. Improve ${dimension.label}`,
      detail:
        language === 'zh'
          ? `${dimension.hint} 当前 ${dimension.value}/100，建议先用专项练习和错题复盘建立稳定动作。`
          : `${dimension.hint} is ${dimension.value}/100. Start with focused drills and mistake review.`,
      badge: language === 'zh' ? '画像建议' : 'Profile'
    }));
  }, [activeStudyPlan, language, profile]);

  const handleModeChange = (mode: ExamModeId) => {
    setSelectedMode(mode);
    setProfile(prev => retargetLearningProfile(prev, mode));
  };

  const handleDimensionChange = (key: keyof LearningProfile['dimensions'], value: number) => {
    setProfile(prev => ({
      ...prev,
      dimensions: {
        ...prev.dimensions,
        [key]: value
      },
      lastUpdated: new Date().toISOString()
    }));
  };

  const handleExamDateChange = (value: string) => {
    setExamDate(value);
    saveStoredExamDate(value);
    setPlanningError('');
    setPlanningMessage('');
  };

  const handleConversationalProfile = async () => {
    setProfileGenerateMessage('');

    if (!naturalLanguageInput.trim()) {
      setProfileGenerateMessage(copy.conversationalRequired);
      return;
    }

    setIsProfileGenerating(true);

    try {
      const hasToken = await checkTokenAndWarn();
      if (!hasToken) {
        setProfile(prev => ({
          ...prev,
          motivation: naturalLanguageInput.trim(),
          note: naturalLanguageInput.trim(),
          lastUpdated: new Date().toISOString()
        }));
        setProfileGenerateMessage(copy.conversationalFallback);
        return;
      }

      const prompt = buildConversationalProfilePrompt({
        modeId: selectedMode,
        modeName: currentMode.name,
        profileEvidence: profileBehaviorSummary,
        naturalLanguageInput: naturalLanguageInput.trim(),
        fallbackProfile: profile,
        language
      });

      const generatedText = await generateAiText(prompt.userPrompt, {
        task: 'conversational-profile',
        systemPrompt: prompt.systemPrompt,
        responseFormat: 'json'
      });

      const nextProfile = normalizeLearningProfileFromAi(
        parseAiJson(generatedText),
        {
          ...profile,
          motivation: naturalLanguageInput.trim()
        },
        selectedMode
      );

      setProfile(nextProfile);
      setProfileGenerateMessage(
        language === 'zh' ? '对话式画像已更新并同步到工作台。' : 'Conversational profile updated and synced to the workspace.'
      );
    } catch (error) {
      console.warn('Conversational profile fallback:', error);
      setProfile(prev => ({
        ...prev,
        motivation: naturalLanguageInput.trim(),
        lastUpdated: new Date().toISOString()
      }));
      setProfileGenerateMessage(copy.conversationalFallback);
    } finally {
      setIsProfileGenerating(false);
    }
  };

  const handleGenerateStudyPath = async () => {
    setPlanningError('');
    setPlanningMessage('');

    const days = getDaysUntilExam(examDate);
    if (!examDate) {
      setPlanningError(copy.examDateRequired);
      return;
    }
    if (days === null || days < 0) {
      setPlanningError(copy.examDateInvalid);
      return;
    }

    setIsPlanning(true);

    const records = getRecentPracticeRecords(selectedMode, 10);
    setPracticeRecords(loadPracticeRecords());
    const weakDimensions = getWeakDimensions(profile, 3).map(item => `${item.label}:${item.value}`);
    const fallbackPlan = buildLocalStudyPathPlan({
      profile,
      examDate,
      daysUntilExam: days,
      practiceRecords: records,
      language
    });
    let nextPlan = fallbackPlan;
    let usedFallback = false;

    try {
      const hasToken = await checkTokenAndWarn();

      if (!hasToken) {
        usedFallback = true;
      } else {
        const studyPathPrompt = buildStudyPathPrompt({
          modeId: selectedMode,
          modeName: currentMode.name,
          profile,
          recentPracticeRecords: records,
          weakDimensions,
          examDate,
          daysUntilExam: days,
          targetScore: profile.targetScore,
          fallbackPlan,
          language
        });

        const generatedText = await generateAiText(studyPathPrompt.userPrompt, {
          task: 'study-path-planning',
          responseFormat: 'json',
          systemPrompt: studyPathPrompt.systemPrompt
        });

        if (generatedText.trim()) {
          nextPlan = normalizeStudyPathPlan(parseAiJson(generatedText), fallbackPlan);
        } else {
          usedFallback = true;
        }
      }
    } catch (error) {
      usedFallback = true;
      console.warn('Study path generation used local fallback:', error);
    }

    const nextProfile = mergeProfileFromStudyPlan(profile, nextPlan);
    setProfile(nextProfile);
    setStudyPlan(nextPlan);
    saveStoredLearningProfile(nextProfile);
    saveStoredStudyPathPlan(nextPlan);
    saveStoredExamDate(examDate);
    setPlanningMessage(usedFallback || nextPlan.generatedBy === 'local' ? copy.planFallback : copy.planGenerated);
    setIsPlanning(false);
  };

  const handleTokenSave = async () => {
    setTokenError('');
    setTokenSuccess(false);

    const validation = validateOpenAIToken(editingToken);
    if (!validation.valid) {
      setTokenError(localizeTokenError(validation.error, copy));
      return;
    }

    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const response = await fetch('/api/profile/token', {
        method: 'POST',
        headers,
        body: JSON.stringify({ openaiToken: editingToken })
      });

      if (response.ok) {
        setOpenaiToken(blurToken(editingToken));
        setTokenEditing(false);
        setTokenSuccess(true);
        setTimeout(() => setTokenSuccess(false), 3000);
      } else {
        const data = await response.json();
        setTokenError(data.error || copy.tokenSaveFailed);
      }
    } catch (error) {
      console.warn('AI token save failed:', error);
      setTokenError(copy.tokenSaveFailed);
    }
  };

  const dimensionList = getLearningDimensionsForMode(selectedMode).map(item => ({
    ...item,
    value: profile.dimensions[item.key]
  }));

  return (
    <main className="app-page min-h-screen text-slate-900">
      <div className="mx-auto max-w-6xl px-6 py-6 lg:px-8">
        <header className="border-b border-slate-200 pb-5">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-[11px] uppercase tracking-normal text-slate-500">{copy.profileBuilder}</p>
              <h1 className="mt-2 text-3xl font-semibold text-slate-950">{copy.portraitTitle}</h1>
              <p className="mt-2 max-w-3xl text-sm leading-7 text-slate-600">{profileSummary}</p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-3 surface-muted px-4 py-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-slate-950 text-white">
                  <UserCircle2 className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-semibold text-slate-950">
                    {user?.firstName ? `${user.firstName}${user.lastName ? ` ${user.lastName}` : ''}` : copy.learner}
                  </p>
                  <p className="text-xs uppercase tracking-normal text-slate-500">{currentMode.chip}</p>
                </div>
              </div>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:text-slate-950"
              >
                {copy.backToStudio}
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </header>

        <section className="mt-5 grid gap-5 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="-mt-5">
            <PreStudyDiagnosticPanel
              language={language}
              mode={selectedMode}
              profile={profile}
              onProfileChange={nextProfile => {
                setProfile(nextProfile);
                setSelectedMode(nextProfile.mode);
              }}
            />
          </div>

          <div className="surface-card p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] uppercase tracking-normal text-slate-500">{copy.profileSummary}</p>
                <h2 className="mt-2 text-2xl font-semibold text-slate-950">{copy.currentSnapshot}</h2>
              </div>
              <Target className="h-5 w-5 text-emerald-600" />
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              {examTracks.map(track => {
                const active = track.id === selectedMode;
                return (
                  <button
                    key={track.id}
                    onClick={() => handleModeChange(track.id)}
                    className={`rounded-full border px-4 py-2 text-sm transition ${
                      active
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:text-slate-950'
                    }`}
                  >
                    {track.name}
                  </button>
                );
              })}
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              <div className="surface-muted p-4">
                <p className="text-[11px] uppercase tracking-normal text-slate-500">{copy.target}</p>
                <p className="mt-2 text-lg font-semibold text-slate-950">{profile.targetScore}</p>
              </div>
              <div className="surface-muted p-4">
                <p className="text-[11px] uppercase tracking-normal text-slate-500">{copy.pace}</p>
                <p className="mt-2 text-lg font-semibold text-slate-950">{profile.studyPace}</p>
              </div>
              <div className="surface-muted p-4">
                <p className="text-[11px] uppercase tracking-normal text-slate-500">{copy.updated}</p>
                <p className="mt-2 text-lg font-semibold text-slate-950">
                  {profile.lastUpdated ? new Date(profile.lastUpdated).toLocaleDateString(language === 'zh' ? 'zh-CN' : 'en-US') : copy.now}
                </p>
              </div>
            </div>

            <div className="mt-5 surface-muted p-4">
              <p className="text-xs uppercase tracking-normal text-slate-500">{copy.sectionTargets}</p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {currentTargetConfig.sections.map(section => (
                  <div key={section.id} className="flex items-center justify-between surface-card px-3 py-2 text-sm">
                    <span className="text-slate-600">{section.label}</span>
                    <span className="font-semibold text-slate-950">{currentTargetSettings.sectionScores[section.id]}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-5 surface-muted p-4">
              <p className="text-xs uppercase tracking-normal text-slate-500">{copy.strengths}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {profile.strengths.map(item => (
                  <span key={item} className="rounded-full border border-emerald-200 bg-white px-3 py-1 text-xs text-emerald-700">
                    {item}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-4 surface-muted p-4">
              <p className="text-xs uppercase tracking-normal text-slate-500">{copy.weaknesses}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {profile.weaknesses.map(item => (
                  <span key={item} className="rounded-full border border-amber-200 bg-white px-3 py-1 text-xs text-amber-700">
                    {item}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-4 surface-muted p-4">
              <p className="text-xs uppercase tracking-normal text-slate-500">{copy.behaviorSignals}</p>
              <p className="mt-3 text-sm leading-7 text-slate-700">{profileBehaviorSummary}</p>
            </div>

            <div className="mt-4 surface-muted p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-normal text-slate-500">{copy.learningPath}</p>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{copy.learningPathDescription}</p>
                </div>
                <span className="shrink-0 rounded-full border border-emerald-200 bg-white px-3 py-1 text-xs font-semibold text-emerald-700">
                  {activeStudyPlan ? copy.learningPathGenerated : copy.learningPathProfileBased}
                </span>
              </div>

              {profilePathPreview.length ? (
                <div className="mt-3 space-y-2">
                  {profilePathPreview.map((step, index) => (
                    <div key={`${step.title}-${index}`} className="surface-card p-3">
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-sm font-semibold text-slate-950">{step.title}</p>
                        <span className="rounded-full border border-slate-200 px-2 py-0.5 text-[11px] text-slate-500">
                          {step.badge}
                        </span>
                      </div>
                      <p className="mt-2 text-xs leading-5 text-slate-600">{step.detail}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-3 text-sm text-slate-500">{copy.learningPathEmpty}</p>
              )}
            </div>
          </div>
        </section>

        <section className="mt-5 surface-card p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <p className="text-[11px] uppercase tracking-normal text-slate-500">{copy.planningEyebrow}</p>
              <h2 className="mt-2 text-2xl font-semibold text-slate-950">{copy.planningTitle}</h2>
              <p className="mt-2 max-w-3xl text-sm leading-7 text-slate-600">{copy.planningDescription}</p>
            </div>
            <CalendarDays className="h-5 w-5 text-emerald-600" />
          </div>

          <div className="mt-5 grid gap-4 lg:grid-cols-[1fr_1fr_1fr_auto] lg:items-end">
            <label className="block surface-muted p-4">
              <span className="text-xs uppercase tracking-normal text-slate-500">{copy.examDate}</span>
              <input
                type="date"
                min={getTodayDateValue()}
                value={examDate}
                onChange={event => handleExamDateChange(event.target.value)}
                className="mt-3 w-full surface-card px-3 py-2 text-sm font-semibold text-slate-900 outline-none focus:border-emerald-300"
              />
            </label>

            <div className="surface-muted p-4">
              <p className="text-xs uppercase tracking-normal text-slate-500">{copy.recentPractice}</p>
              <p className="mt-3 text-lg font-semibold text-slate-950">{copy.recordsCount(recentPracticeRecords.length)}</p>
            </div>

            <div className="surface-muted p-4">
              <p className="text-xs uppercase tracking-normal text-slate-500">{copy.planMode}</p>
              <p className="mt-3 text-lg font-semibold text-slate-950">
                {typeof daysUntilExam === 'number' && daysUntilExam >= 0
                  ? getPlanningModeLabel(
                      daysUntilExam <= 14 ? 'short_sprint' : daysUntilExam <= 45 ? 'compressed_plan' : 'full_plan',
                      copy
                    )
                  : copy.notSet}
              </p>
            </div>

            <button
              type="button"
              onClick={handleGenerateStudyPath}
              disabled={isPlanning}
              className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-lg px-5 py-3 text-sm font-semibold transition ${
                isPlanning
                  ? 'cursor-not-allowed border border-slate-200 bg-slate-50 text-slate-400'
                  : 'bg-slate-950 text-white hover:bg-slate-800'
              }`}
            >
              {isPlanning ? <RefreshCw className="h-4 w-4 animate-spin" /> : <ListChecks className="h-4 w-4" />}
              {isPlanning ? copy.planning : copy.generatePlan}
            </button>
          </div>

          {planningMessage && (
            <div className="mt-5 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
              {planningMessage}
            </div>
          )}

          {planningError && (
            <div className="mt-5 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              <AlertTriangle className="h-4 w-4" />
              {planningError}
            </div>
          )}

          {activeStudyPlan && (
            <div className="mt-5 space-y-4">
              <div className="grid gap-3 md:grid-cols-3">
                <div className="surface-muted p-4">
                  <p className="text-xs uppercase tracking-normal text-slate-500">{copy.planMode}</p>
                  <p className="mt-2 text-sm font-semibold text-slate-950">
                    {getPlanningModeLabel(activeStudyPlan.mode, copy)}
                  </p>
                </div>
                <div className="surface-muted p-4">
                  <p className="text-xs uppercase tracking-normal text-slate-500">{copy.examDate}</p>
                  <p className="mt-2 text-sm font-semibold text-slate-950">
                    {activeStudyPlan.examDate} ·{' '}
                    {language === 'zh' ? `${activeStudyPlan.daysUntilExam} 天` : `${activeStudyPlan.daysUntilExam}d`}
                  </p>
                </div>
                <div className="surface-muted p-4">
                  <p className="text-xs uppercase tracking-normal text-slate-500">{copy.adjustedBy}</p>
                  <p className="mt-2 text-sm font-semibold text-slate-950">
                    {activeStudyPlan.generatedBy === 'ai' ? copy.aiGenerated : copy.localGenerated}
                  </p>
                </div>
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                <div className="surface-muted p-4">
                  <p className="text-xs uppercase tracking-normal text-slate-500">{copy.adjustmentReason}</p>
                  <ul className="mt-3 space-y-2 text-sm leading-7 text-slate-700">
                    {activeStudyPlan.adjustmentReason.map((item, index) => (
                      <li key={`${item}-${index}`}>{item}</li>
                    ))}
                  </ul>
                </div>

                <div className="surface-muted p-4">
                  <p className="text-xs uppercase tracking-normal text-slate-500">{copy.weakPriorities}</p>
                  <div className="mt-3 space-y-2">
                    {activeStudyPlan.weakPriorities.map(item => (
                      <div key={`${item.dimension}-${item.priority}`} className="surface-card p-3">
                        <div className="flex items-center justify-between gap-3">
                          <p className="text-sm font-semibold text-slate-950">{item.dimension}</p>
                          <span className="rounded-full border border-emerald-200 px-2 py-0.5 text-[11px] uppercase tracking-normal text-emerald-700">
                            {getPriorityLabel(item.priority, copy)}
                          </span>
                        </div>
                        <p className="mt-2 text-xs leading-5 text-slate-600">{item.reason}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {activeStudyPlan.mode === 'short_sprint' ? (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
                  <p className="text-xs uppercase tracking-normal text-amber-700">{copy.sprintAdvice}</p>
                  <div className="mt-3 grid gap-3 lg:grid-cols-3">
                    {activeStudyPlan.sprintAdvice.map(item => (
                      <article key={item.focus} className="rounded-lg border border-amber-200 bg-white p-4">
                        <p className="font-semibold text-slate-950">{item.focus}</p>
                        <p className="mt-3 text-xs font-semibold uppercase tracking-normal text-slate-500">{copy.dailyAction}</p>
                        <p className="mt-1 text-sm leading-7 text-slate-700">{item.dailyAction}</p>
                        <p className="mt-3 text-xs font-semibold uppercase tracking-normal text-slate-500">{copy.avoid}</p>
                        <p className="mt-1 text-sm leading-7 text-slate-700">{item.avoid}</p>
                      </article>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="surface-muted p-4">
                  <p className="text-xs uppercase tracking-normal text-slate-500">{copy.studyPlan}</p>
                  <div className="mt-3 grid gap-3 lg:grid-cols-2">
                    {activeStudyPlan.studyPlan.map(phase => (
                      <article key={`${phase.phase}-${phase.dateRange}`} className="surface-card p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="font-semibold text-slate-950">{phase.phase}</p>
                          <span className="rounded-full border border-slate-200 px-2 py-0.5 text-[11px] text-slate-500">
                            {phase.dateRange}
                          </span>
                        </div>
                        <p className="mt-3 text-sm leading-7 text-slate-700">{phase.goal}</p>
                        <p className="mt-3 text-xs font-semibold uppercase tracking-normal text-slate-500">{copy.weeklyFocus}</p>
                        <ul className="mt-1 space-y-1 text-sm leading-6 text-slate-600">
                          {phase.weeklyFocus.map(item => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                        <div className="mt-3 flex flex-wrap gap-2">
                          {phase.recommendedResourceTypes.map(resource => (
                            <span key={resource} className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] text-emerald-700">
                              {resource}
                            </span>
                          ))}
                        </div>
                        <p className="mt-3 text-xs font-semibold uppercase tracking-normal text-slate-500">
                          {phase.practiceFrequency}
                        </p>
                        <p className="mt-3 text-xs font-semibold uppercase tracking-normal text-slate-500">{copy.checkpoints}</p>
                        <ul className="mt-1 space-y-1 text-sm leading-6 text-slate-600">
                          {phase.checkpoints.map(item => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      </article>
                    ))}
                  </div>
                </div>
              )}

              <div className="surface-muted p-4">
                <p className="text-xs uppercase tracking-normal text-slate-500">{copy.riskNotes}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {activeStudyPlan.riskNotes.map(item => (
                    <span key={item} className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-slate-600">
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>

        <section className="mt-5 surface-card p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <p className="text-[11px] uppercase tracking-normal text-emerald-700">{copy.conversationalEyebrow}</p>
              <h2 className="mt-2 text-2xl font-semibold text-slate-950">{copy.conversationalTitle}</h2>
              <p className="mt-2 max-w-3xl text-sm leading-7 text-slate-600">{copy.conversationalDescription}</p>
            </div>
            <button
              type="button"
              onClick={handleConversationalProfile}
              disabled={isProfileGenerating}
              className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-5 py-3 text-sm font-semibold transition ${
                isProfileGenerating
                  ? 'cursor-not-allowed border border-slate-200 bg-slate-50 text-slate-400'
                  : 'bg-slate-950 text-white hover:bg-slate-800'
              }`}
            >
              {isProfileGenerating ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              {isProfileGenerating ? copy.conversationalGenerating : copy.conversationalGenerate}
            </button>
          </div>

          <textarea
            value={naturalLanguageInput}
            onChange={event => setNaturalLanguageInput(event.target.value)}
            placeholder={copy.conversationalPlaceholder}
            rows={4}
            className="mt-5 w-full surface-muted px-4 py-3 text-sm leading-7 text-slate-800 outline-none focus:border-emerald-300"
          />

          {profileGenerateMessage && (
            <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              {profileGenerateMessage}
            </div>
          )}
        </section>

        <section className="mt-5 surface-card p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] uppercase tracking-normal text-slate-500">{copy.dimensions}</p>
              <h2 className="mt-2 text-2xl font-semibold text-slate-950">{copy.dimensionsTitle}</h2>
            </div>
            <Clock className="h-5 w-5 text-emerald-600" />
          </div>

          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            {dimensionList.map(item => (
              <div key={item.key} className="surface-muted p-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="font-semibold text-slate-950">{item.label}</p>
                    <p className="text-xs text-slate-500">{item.hint}</p>
                  </div>
                  <span className="text-sm font-semibold text-slate-950">{item.value}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={item.value}
                  onChange={e => handleDimensionChange(item.key, Number(e.target.value))}
                  className="mt-4 h-2 w-full cursor-pointer appearance-none rounded-full bg-slate-200 accent-emerald-600"
                />
              </div>
            ))}
          </div>

          <div className="mt-5 surface-muted p-4">
            <p className="text-xs uppercase tracking-normal text-slate-500">{copy.profileNote}</p>
            <p className="mt-3 text-sm leading-7 text-slate-700">{profile.note}</p>
          </div>
        </section>

        <section className="mt-5 grid gap-5 lg:grid-cols-2">
          <div className="surface-card p-6">
            <p className="text-[11px] uppercase tracking-normal text-slate-500">{copy.account}</p>
            <div className="mt-4 space-y-4">
              <div className="flex items-center justify-between gap-4 surface-muted p-4">
                <div>
                  <p className="text-sm text-slate-500">{copy.name}</p>
                  <p className="mt-1 font-semibold text-slate-950">
                    {user?.firstName ? `${user.firstName}${user.lastName ? ` ${user.lastName}` : ''}` : copy.learner}
                  </p>
                </div>
                <UserCircle2 className="h-5 w-5 text-slate-500" />
              </div>
              <div className="flex items-center justify-between gap-4 surface-muted p-4">
                <div>
                  <p className="text-sm text-slate-500">{copy.email}</p>
                  <p className="mt-1 font-semibold text-slate-950">{user?.email || copy.notSet}</p>
                </div>
                <FileText className="h-5 w-5 text-slate-500" />
              </div>
              <div className="surface-muted p-4 text-sm leading-7 text-slate-600">
                {profileSummary}
              </div>
            </div>
          </div>

          <div className="surface-card p-6">
            <p className="text-[11px] uppercase tracking-normal text-slate-500">{copy.aiProviderToken}</p>
            <div className="mt-4 surface-muted p-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm text-slate-500">{copy.configuredToken}</p>
                  <p className="mt-1 text-sm font-semibold text-slate-950">
                    {openaiToken ? openaiToken : copy.notConfigured}
                  </p>
                </div>
                <button
                  onClick={() => {
                    setTokenEditing(true);
                    setEditingToken('');
                  }}
                  className="rounded-lg bg-slate-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
                >
                  {openaiToken ? copy.edit : copy.add}
                </button>
              </div>

              {tokenEditing && (
                <div className="mt-4 space-y-3">
                  <input
                    type="text"
                    value={editingToken}
                    onChange={e => {
                      setEditingToken(e.target.value);
                      setTokenError('');
                    }}
                    placeholder={copy.tokenPlaceholder}
                    className="w-full surface-card px-4 py-3 text-sm text-slate-700 outline-none focus:border-emerald-300"
                  />
                  {tokenError && <p className="text-sm text-rose-600">{tokenError}</p>}
                  <div className="flex gap-3">
                    <button
                      onClick={handleTokenSave}
                      className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-500"
                    >
                      {copy.save}
                    </button>
                    <button
                      onClick={() => {
                        setTokenEditing(false);
                        setTokenError('');
                        setEditingToken('');
                      }}
                      className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:text-slate-950"
                    >
                      {copy.cancel}
                    </button>
                  </div>
                </div>
              )}

              {tokenSuccess && (
                <div className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" />
                  {copy.tokenSaved}
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
