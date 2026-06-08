'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock,
  FileText,
  Headphones,
  LogOut,
  Mic,
  RefreshCw,
  Route,
  Settings,
  ShieldCheck,
  Sparkles,
  Target
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { DailyStudyTaskPanel } from '@/components/DailyStudyTaskPanel';
import { IeltsMiniResourcePanel } from '@/components/IeltsMiniResourcePanel';
import { MarkdownContent } from '@/components/MarkdownContent';
import { PreStudyDiagnosticPanel } from '@/components/PreStudyDiagnosticPanel';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import {
  agentStages,
  examTracks,
  getExtraPracticeOptionsForMode,
  getLearningDimensionsForMode,
  getResourceTypesForMode,
  getSortedLearningDimensions,
  getTrackByMode,
  normalizeTargetSettings,
  retargetLearningProfile,
  syncProfileLearningSettings,
  targetScoreConfigs,
  trackBlueprints
} from '@/data/englishLearning';
import {
  getQuestionBankSummary,
  getQuestionBankSectionLabel,
  getRecommendedQuestionBankItems,
} from '@/data/questionBank';
import type { ExamModeId, LearningProfile, LearningTargetSettings } from '@/types/learning';
import {
  createHydrationSafeLearningProfile,
  loadStoredLearningProfile,
  saveStoredLearningProfile,
  summarizeProfile
} from '@/utils/learningProfile';
import {
  getDaysUntilExam,
  getStoredExamDate,
  getStudyPlanMode,
  getTodayDateValue,
  loadStoredStudyPathPlan,
  saveStoredExamDate
} from '@/utils/studyPlanning';
import type { StudyPathPlan } from '@/types/learning';
import type { AgentPipelineResult } from '@/types/agentPipeline';
import { runAgentPipeline } from '@/utils/agentPipeline';
import { loadGeneratedPack } from '@/utils/generatedResources';
import { getRecentPracticeRecords } from '@/utils/practiceRecords';
import { buildFallbackResourceArtifact } from '@/utils/resourceArtifacts';
import { getQuestionBankPracticeRoute, getResourcePracticeRoute } from '@/utils/resourcePracticeRoutes';
import {
  buildPathItemFromBlueprint,
  buildPathItemFromPhase,
  buildPathItemFromSprint
} from '@/utils/dailyStudyTask';
import type { SelectedPathItem } from '@/types/dailyStudyTask';
import {
  getCheckinStreakDays,
  hasCheckinToday,
  isPathItemCompletedOnDate
} from '@/utils/dailyCheckins';

const formatQuestionBankSummary = (
  summary: ReturnType<typeof getQuestionBankSummary>,
  language: 'zh' | 'en'
) => {
  if (language === 'zh') {
    return `当前轨道已接入 ${summary.itemCount} 组样例，覆盖 ${summary.sectionCount} 类题型，共 ${summary.questionCount} 道题，预计 ${summary.minutes} 分钟。`;
  }

  return `Current track has ${summary.itemCount} sample set${summary.itemCount === 1 ? '' : 's'}, covering ${summary.sectionCount} section${summary.sectionCount === 1 ? '' : 's'}, ${summary.questionCount} question${summary.questionCount === 1 ? '' : 's'}, estimated ${summary.minutes} minutes.`;
};

const formatQuestionBankMeta = (
  questionCount: number,
  minutes: number,
  difficulty: string,
  language: 'zh' | 'en'
) => {
  if (language === 'zh') {
    return `${questionCount} 题 · ${minutes} 分钟 · ${difficulty}`;
  }

  return `${questionCount} question${questionCount === 1 ? '' : 's'} · ${minutes} min · ${difficulty}`;
};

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

const resourceIcons: Record<string, typeof BookOpen> = {
  vocabulary: BookOpen,
  reading: FileText,
  listening: Headphones,
  writing: FileText,
  speaking: Mic,
  translation: FileText,
  quiz: Sparkles,
  mock: Sparkles
};

type ResourceCard = {
  id: string;
  title: string;
  description: string;
  tags: string[];
};

type ResourceContext = {
  profile: LearningProfile;
  mode: ExamModeId;
  blueprint: typeof trackBlueprints[ExamModeId];
  trackName: string;
  weakest: ReturnType<typeof getLearningDimensionsForMode>[number];
  secondWeakest: ReturnType<typeof getLearningDimensionsForMode>[number];
};

const buildResourceContext = (profile: LearningProfile, mode: ExamModeId): ResourceContext => {
  const sortedDimensions = getSortedLearningDimensions(mode, profile.dimensions);

  return {
    profile,
    mode,
    blueprint: trackBlueprints[mode],
    trackName: getTrackByMode(mode).name,
    weakest: sortedDimensions[0],
    secondWeakest: sortedDimensions[1] ?? sortedDimensions[0]
  };
};

const resourceCardBuilders: Record<string, (context: ResourceContext) => ResourceCard> = {
  vocabulary: ({ profile, mode, trackName, weakest }) => ({
    id: 'vocabulary',
    title: mode === 'postgrad' ? '真题词汇 · 考研英语' : `词汇卡组 · ${trackName}`,
    description:
      mode === 'postgrad'
        ? `围绕 ${profile.weaknesses[0] ?? weakest.label} 输出熟词僻义、词组搭配和同义替换。`
        : `围绕 ${profile.weaknesses[0] ?? weakest.label} 和 ${profile.learningPreferences[0]} 输出同义替换、词块和例句。`,
    tags: [mode === 'postgrad' ? '考研核心词汇卡' : trackBlueprints[mode].previewBullets[0], weakest.label]
  }),
  reading: ({ mode, blueprint, secondWeakest }) => ({
    id: 'reading',
    title: mode === 'postgrad' ? '阅读精读' : '阅读精讲',
    description:
      mode === 'postgrad'
        ? `把 ${blueprint.previewBullets[0]} 变成长难句拆解、段落主旨和题干定位训练。`
        : `把 ${blueprint.previewBullets[1]} 变成长难句拆解、段落逻辑和定位词练习。`,
    tags: [mode === 'postgrad' ? '长难句' : blueprint.pathSteps[1]?.title ?? '阅读', secondWeakest.label]
  }),
  listening: ({ blueprint }) => ({
    id: 'listening',
    title: '听力拆解',
    description: `用 ${blueprint.previewBullets[2]} 设计场景脚本、关键词抓取和复盘提示。`,
    tags: [blueprint.previewBullets[2], '听写']
  }),
  writing: ({ profile, mode }) => ({
    id: 'writing',
    title: mode === 'postgrad' ? '写作输出' : '写作模板',
    description:
      mode === 'postgrad'
        ? `把 ${profile.weaknesses[0] ?? '素材储备'} 和 ${profile.motivation.slice(0, 10)} 结合成大小作文素材库。`
        : `把 ${profile.weaknesses[0] ?? '结构展开'} 和 ${profile.motivation.slice(0, 10)} 结合成可直接套用的段落框架。`,
    tags: mode === 'postgrad' ? ['大小作文素材库', '模板'] : ['Task writing', '模板']
  }),
  speaking: ({ profile }) => ({
    id: 'speaking',
    title: '口语训练',
    description: `把 ${profile.learningPreferences[0]} 变成问答脚本、观点展开和停顿提醒。`,
    tags: ['Part 2', '流利度']
  }),
  translation: ({ profile, mode }) => ({
    id: 'translation',
    title: '翻译训练',
    description:
      mode === 'postgrad'
        ? '拆解英译汉长句，标注主干、修饰关系和自然中文表达。'
        : `围绕 ${profile.weaknesses[0] ?? '表达转换'} 生成拆句、语序调整和译文润色练习。`,
    tags: mode === 'postgrad' ? ['翻译拆句训练', '长难句'] : ['翻译表达', '句式转换']
  }),
  quiz: ({ blueprint, mode }) => ({
    id: 'quiz',
    title: mode === 'postgrad' ? '新题型训练' : '模拟题包',
    description:
      mode === 'postgrad'
        ? '围绕段落排序、标题匹配和信息衔接生成阶段练习。'
        : `按 ${blueprint.samplePrompt} 组装阶段测试和错题回炉。`,
    tags: mode === 'postgrad' ? ['新题型逻辑线索', 'Review'] : ['Mock test', 'Review']
  }),
  mock: () => ({
    id: 'mock',
    title: '模拟题包',
    description: '按阅读、翻译、写作与新题型组装阶段测试和错题回炉。',
    tags: ['Mock test', '错题复盘']
  })
};

const buildResourceDeck = (profile: LearningProfile, mode: ExamModeId) => {
  const context = buildResourceContext(profile, mode);

  return getResourceTypesForMode(mode).map(resource => resourceCardBuilders[resource.id]?.(context) ?? {
    id: resource.id,
    title: resource.title,
    description: resource.description,
    tags: [resource.badge]
  });
};

export default function DashboardPage() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const { language } = useLanguage();
  const [activeMode, setActiveMode] = useState<ExamModeId>('cet4');
  const [profile, setProfile] = useState<LearningProfile>(() => createHydrationSafeLearningProfile());
  const [hydrated, setHydrated] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [activeStage, setActiveStage] = useState<string>('');
  const [completedStages, setCompletedStages] = useState<string[]>([]);
  const [stageNotes, setStageNotes] = useState<Record<string, string>>({});
  const [selectedResourceId, setSelectedResourceId] = useState('vocabulary');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [studyPathPlan, setStudyPathPlan] = useState<StudyPathPlan | null>(null);
  const [examDate, setExamDate] = useState('');
  const [generatedPack, setGeneratedPack] = useState<AgentPipelineResult | null>(null);
  const [generateMessage, setGenerateMessage] = useState('');
  const [stageProgress, setStageProgress] = useState<Record<string, string>>({});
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
  const targetConfig = targetScoreConfigs[activeMode];
  const targetSettings = normalizeTargetSettings(activeMode, profile.targetSettings);
  const selectedExtraPractice = new Set(targetSettings.extraPractice);
  const availableExtraPracticeOptions = useMemo(
    () => getExtraPracticeOptionsForMode(activeMode),
    [activeMode]
  );
  const weeklyMinutes = targetSettings.studyDaysPerWeek * targetSettings.minutesPerDay;
  const modeLearningDimensions = useMemo(
    () => getLearningDimensionsForMode(activeMode),
    [activeMode]
  );
  const sortedDimensions = useMemo(
    () => getSortedLearningDimensions(activeMode, profile.dimensions),
    [activeMode, profile.dimensions]
  );
  const strongestDimension = sortedDimensions[sortedDimensions.length - 1];
  const availableResourceTypes = useMemo(() => getResourceTypesForMode(activeMode), [activeMode]);
  const resourceTypeById = useMemo(
    () => new Map(availableResourceTypes.map(resource => [resource.id, resource])),
    [availableResourceTypes]
  );
  const resourceDeck = useMemo(() => buildResourceDeck(profile, activeMode), [profile, activeMode]);
  const selectedResource = resourceDeck.find(resource => resource.id === selectedResourceId) ?? resourceDeck[0];
  const resourceArtifact = useMemo(() => {
    const generated = generatedPack?.resources.find(resource => resource.id === selectedResource.id);
    if (generated) return generated;
    return buildFallbackResourceArtifact(selectedResource.id, profile, activeMode);
  }, [generatedPack, selectedResource.id, profile, activeMode]);
  const practiceRoute = useMemo(
    () => getResourcePracticeRoute(activeMode, selectedResource.id),
    [activeMode, selectedResource.id]
  );
  const questionBankSummary = useMemo(() => getQuestionBankSummary(activeMode), [activeMode]);
  const recommendedQuestionBankItems = useMemo(
    () => getRecommendedQuestionBankItems(activeMode, profile, 3),
    [activeMode, profile]
  );
  const profileSummary = summarizeProfile(profile, language);
  const daysUntilExam = useMemo(() => (examDate ? getDaysUntilExam(examDate) : null), [examDate]);
  const daysUntilExamLabel = formatDaysUntilExam(daysUntilExam, language);
  const daysUntilExamModeLabel = formatPlanModeFromDays(daysUntilExam, language);
  const activeStudyPathPlan = studyPathPlan?.examType === activeMode ? studyPathPlan : null;
  void checkinTick;
  const checkinStreak = getCheckinStreakDays(activeMode);
  const checkedInToday = hasCheckinToday(activeMode);
  const isPathCompletedToday = (pathItemId: string) =>
    isPathItemCompletedOnDate(activeMode, pathItemId);
  const activeStudyPathTitle = activeStudyPathPlan
    ? activeStudyPathPlan.mode === 'short_sprint'
      ? language === 'zh'
        ? '短期冲刺'
        : 'Short sprint'
      : activeStudyPathPlan.mode === 'compressed_plan'
        ? language === 'zh'
          ? '压缩备考'
          : 'Compressed plan'
        : language === 'zh'
          ? '完整规划'
          : 'Full plan'
    : blueprint.pathTitle;

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  const handleModeChange = (mode: ExamModeId) => {
    setActiveMode(mode);
    setSelectedResourceId('vocabulary');
    setGeneratedPack(loadGeneratedPack(mode));
    setSelectedPathItem(null);
    setProfile(prev => {
      const next = retargetLearningProfile(prev, mode);
      saveStoredLearningProfile(next);
      return next;
    });
  };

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

  const handleGenerate = async () => {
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
  };

  const userInitial = user?.firstName?.charAt(0)?.toUpperCase() || 'A';
  const displayName = user?.firstName
    ? `${user.firstName}${user?.lastName ? ` ${user.lastName}` : ''}`
    : 'Learning pilot';

  const stats = [
    {
      id: 'target',
      label: 'Target',
      value: profile.targetScore,
      detail:
        language === 'zh'
          ? `${targetConfig.label} · ${targetConfig.sections.length} 项分目标`
          : `${targetConfig.labelEn} · ${targetConfig.sections.length} section targets`,
      icon: Target,
      configurable: true
    },
    {
      id: 'rhythm',
      label: 'Rhythm',
      value:
        language === 'zh'
          ? profile.studyPace
          : `${targetSettings.studyDaysPerWeek} days/week, ${targetSettings.minutesPerDay} minutes/day`,
      detail:
        language === 'zh'
          ? `每周 ${weeklyMinutes} 分钟 · ${targetSettings.extraPractice.length} 项加练${examDate ? ` · ${daysUntilExamLabel}` : ''}`
          : `${weeklyMinutes} min/week · ${targetSettings.extraPractice.length} extra drills${examDate ? ` · ${daysUntilExamLabel}` : ''}`,
      icon: Clock,
      configurable: true
    },
    { label: 'Strongest', value: strongestDimension.label, detail: `${profile.dimensions[strongestDimension.key]} / 100`, icon: ShieldCheck }
  ];

  return (
    <ProtectedRoute>
      <main className="min-h-screen bg-[#f8fafc] text-slate-900">
        <div className="mx-auto max-w-7xl px-6 py-6 lg:px-8">
          <header className="border-b border-slate-200 pb-5">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-2">
                <p className="text-[11px] uppercase tracking-normal text-slate-500">Learning studio</p>
                <h1 className="text-3xl font-semibold text-slate-950">Personalized English workspace</h1>
                <p className="max-w-3xl text-sm leading-7 text-slate-600">{profileSummary}</p>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-slate-950 text-white">
                    {userInitial}
                  </div>
                  <div>
                    <p className="font-semibold text-slate-950">{displayName}</p>
                    <p className="text-xs uppercase tracking-normal text-slate-500">{track.chip}</p>
                  </div>
                </div>
                <button
                  onClick={() => router.push('/profile')}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:text-slate-950"
                >
                  Profile
                  <Route className="h-4 w-4" />
                </button>
                <button
                  onClick={handleLogout}
                  className="inline-flex items-center gap-2 rounded-lg bg-slate-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
                >
                  Logout
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              {examTracks.map(item => {
                const active = item.id === activeMode;
                return (
                  <button
                    key={item.id}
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
          </header>

          <section className="mt-5 grid gap-4 md:grid-cols-3">
            {stats.map(stat => {
              const Icon = stat.icon;
              return (
                <div key={stat.label} className="rounded-lg border border-slate-200 bg-white p-5">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] uppercase tracking-normal text-slate-500">{stat.label}</p>
                    <div className="flex items-center gap-2">
                      {stat.configurable && (
                        <button
                          type="button"
                          onClick={() => setSettingsOpen(prev => !prev)}
                          className={`flex h-8 w-8 items-center justify-center rounded-full border transition ${
                            settingsOpen
                              ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                              : 'border-slate-200 bg-slate-50 text-slate-500 hover:border-slate-300 hover:text-slate-900'
                          }`}
                          aria-label={language === 'zh' ? '目标与节奏设置' : 'Target and rhythm settings'}
                          title={language === 'zh' ? '目标与节奏设置' : 'Target and rhythm settings'}
                        >
                          <Settings className="h-4 w-4" />
                        </button>
                      )}
                      <Icon className="h-4 w-4 text-emerald-600" />
                    </div>
                  </div>
                  <p className="mt-3 text-xl font-semibold text-slate-950">{stat.value}</p>
                  <p className="mt-2 text-sm text-slate-600">{stat.detail}</p>
                </div>
              );
            })}
          </section>

          <PreStudyDiagnosticPanel
            language={language}
            mode={activeMode}
            profile={profile}
            onProfileChange={setProfile}
          />

          {settingsOpen && (
            <section className="mt-4 rounded-lg border border-slate-200 bg-white p-5">
              <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                <div>
                  <p className="text-[11px] uppercase tracking-normal text-emerald-700">Gear settings</p>
                  <h2 className="mt-2 text-2xl font-semibold text-slate-950">目标与节奏设置</h2>
                  <p className="mt-2 max-w-3xl text-sm leading-7 text-slate-600">
                    根据考试类型限定合理上下限，设置会同步影响学习路径、资源包和加练任务。
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(false)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-950"
                >
                  完成
                </button>
              </div>

              <div className="mt-5 grid gap-4 lg:grid-cols-[1fr_1fr_1.2fr]">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-slate-950">目标分数</p>
                      <p className="text-xs text-slate-500">
                        {language === 'zh' ? targetConfig.label : targetConfig.labelEn}: {targetConfig.min} - {targetConfig.max}
                      </p>
                    </div>
                    <span className="rounded-full bg-white px-3 py-1 text-sm font-semibold text-emerald-700">
                      {profile.targetScore}
                    </span>
                  </div>
                  <p className="mt-3 text-xs leading-5 text-slate-500">
                    分项目标会自动汇总为总目标，四六级、考研英语和托福按分项累加，雅思按四项均分换算。
                  </p>

                  <div className="mt-4 space-y-4">
                    {targetConfig.sections.map(section => {
                      const sectionScore = targetSettings.sectionScores[section.id] ?? section.defaultValue;
                      const updateSectionScore = (value: number) =>
                        updateTargetSettings({
                          sectionScores: {
                            ...targetSettings.sectionScores,
                            [section.id]: value
                          }
                        });

                      return (
                        <div key={section.id}>
                          <div className="flex items-center justify-between gap-3 text-sm">
                            <span className="text-slate-600">
                              {language === 'zh' ? section.label : section.labelEn}
                            </span>
                            <input
                              type="number"
                              min={section.min}
                              max={section.max}
                              step={section.step}
                              value={sectionScore}
                              onChange={event => updateSectionScore(Number(event.target.value))}
                              aria-label={language === 'zh' ? section.label : section.labelEn}
                              className="w-24 rounded-lg border border-slate-200 bg-white px-3 py-2 text-center text-sm font-semibold text-slate-900 outline-none focus:border-emerald-300"
                            />
                          </div>
                          <input
                            type="range"
                            min={section.min}
                            max={section.max}
                            step={section.step}
                            value={sectionScore}
                            onChange={event => updateSectionScore(Number(event.target.value))}
                            className="mt-3 h-2 w-full cursor-pointer appearance-none rounded-full bg-slate-200 accent-emerald-600"
                          />
                          <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
                            <span>{section.min}</span>
                            <span>{section.max}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-slate-950">学习节奏</p>
                      <p className="text-xs text-slate-500">每周 3-7 天，每天 20-120 分钟</p>
                    </div>
                    <span className="rounded-full bg-white px-3 py-1 text-sm font-semibold text-emerald-700">
                      {language === 'zh' ? `每周 ${weeklyMinutes} 分钟` : `${weeklyMinutes} min/week`}
                    </span>
                  </div>

                  <div className="mt-5 space-y-4">
                    <div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-slate-600">每周学习天数</span>
                        <input
                          type="number"
                          min={3}
                          max={7}
                          step={1}
                          value={targetSettings.studyDaysPerWeek}
                          onChange={event => updateTargetSettings({ studyDaysPerWeek: Number(event.target.value) })}
                          aria-label={language === 'zh' ? '每周学习天数' : 'Study days per week'}
                          className="w-20 rounded-lg border border-slate-200 bg-white px-3 py-2 text-center text-sm font-semibold text-slate-900 outline-none focus:border-emerald-300"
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

                    <div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-slate-600">每天学习时长</span>
                        <input
                          type="number"
                          min={20}
                          max={120}
                          step={5}
                          value={targetSettings.minutesPerDay}
                          onChange={event => updateTargetSettings({ minutesPerDay: Number(event.target.value) })}
                          aria-label={language === 'zh' ? '每天学习时长' : 'Minutes per day'}
                          className="w-24 rounded-lg border border-slate-200 bg-white px-3 py-2 text-center text-sm font-semibold text-slate-900 outline-none focus:border-emerald-300"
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

                    <div className="rounded-lg border border-slate-200 bg-white p-3">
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
                        className="mt-3 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-900 outline-none focus:border-emerald-300"
                      />
                      <p className="mt-2 text-xs leading-5 text-slate-500">
                        {language === 'zh'
                          ? '剩余天数会同步影响画像页的考前路径生成。'
                          : 'Days left will sync into profile-based study path planning.'}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-slate-950">加练选项</p>
                      <p className="text-xs text-slate-500">至少保留 1 项，资源生成会优先照顾这些任务。</p>
                    </div>
                    <span className="rounded-full bg-white px-3 py-1 text-sm font-semibold text-emerald-700">
                      {language === 'zh'
                        ? `${targetSettings.extraPractice.length} 项`
                        : `${targetSettings.extraPractice.length} selected`}
                    </span>
                  </div>

                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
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
            </section>
          )}

          <section className="mt-5 grid gap-5 xl:grid-cols-[1fr_1.05fr_0.9fr]">
            <div className="rounded-lg border border-slate-200 bg-white p-6">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] uppercase tracking-normal text-slate-500">Profile snapshot</p>
                  <h2 className="mt-2 text-2xl font-semibold text-slate-950">Six-dimensional learning profile</h2>
                </div>
                <button
                  onClick={() => router.push('/profile')}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600 transition hover:border-slate-300 hover:text-slate-950"
                >
                  Edit
                  <ArrowUpRight className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-5 space-y-4">
                {modeLearningDimensions.map(dimension => {
                  const value = profile.dimensions[dimension.key];
                  return (
                    <div key={dimension.key} className="space-y-2">
                      <div className="flex items-center justify-between gap-4 text-sm">
                        <div>
                          <p className="font-medium text-slate-800">{dimension.label}</p>
                          <p className="text-xs text-slate-500">{dimension.hint}</p>
                        </div>
                        <span className="text-sm font-semibold text-slate-950">{value}</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full ${
                            value >= 75
                              ? 'bg-emerald-500'
                              : value >= 60
                                ? 'bg-sky-500'
                                : 'bg-amber-500'
                          }`}
                          style={{ width: `${value}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs uppercase tracking-normal text-slate-500">Strengths</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {profile.strengths.map(item => (
                    <span key={item} className="rounded-full border border-emerald-200 bg-white px-3 py-1 text-xs text-emerald-700">
                      {item}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs uppercase tracking-normal text-slate-500">Weak spots</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {profile.weaknesses.map(item => (
                    <span key={item} className="rounded-full border border-amber-200 bg-white px-3 py-1 text-xs text-amber-700">
                      {item}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs uppercase tracking-normal text-slate-500">Preferences</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {profile.learningPreferences.map(item => (
                    <span key={item} className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-slate-600">
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-6">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] uppercase tracking-normal text-slate-500">Agent pipeline</p>
                  <h2 className="mt-2 text-2xl font-semibold text-slate-950">Multi-agent resource generation</h2>
                </div>
                <button
                  onClick={handleGenerate}
                  disabled={isGenerating}
                  className={`inline-flex items-center gap-2 whitespace-nowrap rounded-lg px-4 py-3 text-sm font-semibold transition ${
                    isGenerating
                      ? 'cursor-not-allowed border border-slate-200 bg-slate-50 text-slate-400'
                      : 'bg-slate-950 text-white hover:bg-slate-800'
                  }`}
                >
                  {isGenerating ? (
                    <>
                      <RefreshCw className="h-4 w-4 animate-spin" />
                      Generating
                    </>
                  ) : (
                    <>
                      Generate pack
                      <Sparkles className="h-4 w-4" />
                    </>
                  )}
                </button>
              </div>

              {generateMessage && (
                <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                  {generateMessage}
                </div>
              )}

              <div className="mt-5 space-y-3">
                {agentStages.map((stage, index) => {
                  const active = isGenerating && activeStage === stage.id;
                  const done = completedStages.includes(stage.id);
                  return (
                    <div
                      key={stage.id}
                      className={`flex items-start gap-4 rounded-lg border p-4 transition ${
                        active
                          ? 'border-emerald-300 bg-emerald-50'
                          : done
                            ? 'border-slate-200 bg-slate-50'
                            : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div
                        className={`mt-0.5 flex h-9 w-9 items-center justify-center rounded-lg text-sm font-semibold ${
                          active
                            ? 'bg-emerald-600 text-white'
                            : done
                              ? 'bg-slate-950 text-white'
                              : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {done ? <CheckCircle2 className="h-4 w-4" /> : index + 1}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-sm font-semibold text-slate-950">{stage.title}</p>
                            <p className="text-xs uppercase tracking-normal text-slate-500">{stage.role}</p>
                          </div>
                          <span className="text-xs text-slate-500">
                            {done ? 'done' : active ? 'running' : 'idle'}
                          </span>
                        </div>
                        <p className="mt-2 text-sm leading-7 text-slate-600">{stage.description}</p>
                        {(stageNotes[stage.id] || stageProgress[stage.id]) && (
                          <div
                            className={`mt-3 rounded-lg border bg-white p-3 text-sm leading-7 ${
                              stageProgress[stage.id] && !completedStages.includes(stage.id)
                                ? 'border-sky-200 text-sky-800'
                                : 'border-slate-200 text-slate-700'
                            }`}
                          >
                            {stageProgress[stage.id] && !completedStages.includes(stage.id) ? (
                              <span className="inline-flex items-center gap-2">
                                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                                {stageProgress[stage.id]}
                              </span>
                            ) : (
                              stageNotes[stage.id]
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
                <div className="flex items-center gap-2 text-slate-500">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  {generatedPack?.safetyReview.passed
                    ? language === 'zh'
                      ? '安全智能体：审核通过'
                      : 'Safety agent: passed'
                    : language === 'zh'
                      ? '安全智能体：存在风险提示'
                      : 'Safety agent: risks flagged'}
                </div>
                <p className="mt-2 leading-7">
                  {generatedPack?.safetyReview.sanitizedNote ??
                    (language === 'zh'
                      ? '生成资源包后将由安全智能体检查事实性、敏感内容与来源标注。'
                      : 'After generation, the safety agent checks facts, sensitive content, and citations.')}
                </p>
                {generatedPack?.safetyReview.risks.length ? (
                  <ul className="mt-3 space-y-1 text-xs text-amber-800">
                    {generatedPack.safetyReview.risks.map(risk => (
                      <li key={risk}>· {risk}</li>
                    ))}
                  </ul>
                ) : null}
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] uppercase tracking-normal text-slate-500">Learning path</p>
                  <h2 className="mt-2 text-2xl font-semibold text-slate-950">{activeStudyPathTitle}</h2>
                  <p className="mt-2 text-sm text-slate-600">
                    {language === 'zh'
                      ? '点击任一路径步骤，系统会按今日学习时长推荐题库并支持打卡。'
                      : 'Click a path step to get question recommendations for today and check in when done.'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
                    {language === 'zh'
                      ? checkedInToday
                        ? `今日已打卡 · 连续 ${checkinStreak} 天`
                        : `连续打卡 ${checkinStreak} 天`
                      : checkedInToday
                        ? `Checked in · ${checkinStreak}-day streak`
                        : `${checkinStreak}-day streak`}
                  </span>
                  <div className="rounded-lg bg-slate-950 px-3 py-2 text-xs font-semibold uppercase tracking-normal text-white">
                    {track.chip}
                  </div>
                </div>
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
                        onClick={() => setSelectedPathItem(pathItem)}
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
                          <p className="font-semibold text-slate-950">{item.focus}</p>
                          <p className="mt-2 text-sm leading-7 text-slate-600">{item.dailyAction}</p>
                          <p className="mt-1 text-xs leading-5 text-slate-500">{item.avoid}</p>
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
                        onClick={() => setSelectedPathItem(pathItem)}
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
                            <p className="font-semibold text-slate-950">{phase.phase}</p>
                            <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[11px] tracking-normal text-slate-500">
                              {phase.dateRange}
                            </span>
                          </div>
                          <p className="mt-2 text-sm leading-7 text-slate-600">{phase.goal}</p>
                          <p className="mt-1 text-xs leading-5 text-slate-500">{phase.practiceFrequency}</p>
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
                        onClick={() => setSelectedPathItem(pathItem)}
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
                            <p className="font-semibold text-slate-950">{step.title}</p>
                            <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[11px] uppercase tracking-normal text-slate-500">
                              {step.time}
                            </span>
                          </div>
                          <p className="mt-2 text-sm leading-7 text-slate-600">{step.detail}</p>
                        </div>
                      </button>
                    );
                  })}
              </div>

              {selectedPathItem && (
                <DailyStudyTaskPanel
                  language={language}
                  mode={activeMode}
                  profile={profile}
                  plan={activeStudyPathPlan}
                  pathItem={selectedPathItem}
                  defaultMinutes={targetSettings.minutesPerDay}
                  isCompletedToday={isPathCompletedToday(selectedPathItem.id)}
                  onClose={() => setSelectedPathItem(null)}
                  onCheckin={() => setCheckinTick(tick => tick + 1)}
                />
              )}

              <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs uppercase tracking-normal text-slate-500">
                  {activeStudyPathPlan ? (language === 'zh' ? '规划依据' : 'Plan evidence') : 'Current prompt'}
                </p>
                <p className="mt-3 text-sm leading-7 text-slate-700">
                  {activeStudyPathPlan
                    ? activeStudyPathPlan.adjustmentReason[0] ?? activeStudyPathPlan.riskNotes[0]
                    : blueprint.samplePrompt}
                </p>
              </div>
            </div>
          </section>

          <section className="mt-5 rounded-lg border border-slate-200 bg-white p-6">
            <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="text-[11px] uppercase tracking-normal text-slate-500">Generated resources</p>
                <h2 className="mt-2 text-2xl font-semibold text-slate-950">{blueprint.resourceLead}</h2>
              </div>
              <p className="max-w-3xl text-sm leading-7 text-slate-600">
                These resource cards are generated from the current mode and profile state, so changing the learner
                setup immediately reshapes the content.
              </p>
            </div>

            {generatedPack?.stageNotes.coach && (
              <div className="mt-5 rounded-lg border border-violet-200 bg-violet-50 p-4">
                <p className="text-[11px] uppercase tracking-normal text-violet-700">
                  {language === 'zh' ? '辅导智能体' : 'Coach agent'}
                </p>
                <p className="mt-2 text-sm leading-7 text-slate-800">{generatedPack.stageNotes.coach}</p>
              </div>
            )}

            <div className="mt-6 grid gap-4 lg:grid-cols-3">
              {resourceDeck.map(resource => {
                const Icon = resourceIcons[resource.id] ?? FileText;
                const accent = resourceTypeById.get(resource.id)?.accent ?? 'bg-slate-50 text-slate-700 border-slate-200';
                const hasPractice = Boolean(getResourcePracticeRoute(activeMode, resource.id));

                return (
                  <button
                    key={resource.id}
                    onClick={() => setSelectedResourceId(resource.id)}
                    className={`rounded-lg border p-5 text-left transition ${
                      selectedResource.id === resource.id
                        ? 'border-emerald-300 bg-emerald-50'
                        : 'border-slate-200 bg-slate-50 hover:border-slate-300 hover:bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className={`rounded-lg border px-3 py-2 text-xs font-semibold uppercase tracking-normal ${accent}`}>
                        {resource.id}
                      </div>
                      <Icon className="h-5 w-5 text-slate-500" />
                    </div>
                    <h3 className="mt-4 text-xl font-semibold text-slate-950">{resource.title}</h3>
                    <p className="mt-3 text-sm leading-7 text-slate-600">{resource.description}</p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {resource.tags.map(tag => (
                        <span key={tag} className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-slate-600">
                          {tag}
                        </span>
                      ))}
                      {hasPractice && (
                        <span className="rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs text-sky-700">
                          {language === 'zh' ? '可进入练习' : 'Practice ready'}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-6 rounded-lg border border-slate-200 bg-slate-50 p-5">
              <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                <div>
                  <p className="text-[11px] uppercase tracking-normal text-slate-500">Resource detail</p>
                  <h3 className="mt-2 text-2xl font-semibold text-slate-950">{resourceArtifact.title}</h3>
                  <p className="mt-2 text-sm text-slate-600">{resourceArtifact.modality}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {practiceRoute && (
                    <button
                      type="button"
                      onClick={() => router.push(practiceRoute.href)}
                      className="inline-flex items-center gap-2 rounded-lg border border-sky-300 bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-800 transition hover:bg-sky-100"
                    >
                      {language === 'zh' ? practiceRoute.labelZh : practiceRoute.labelEn}
                      <ArrowUpRight className="h-4 w-4" />
                    </button>
                  )}
                  <div
                    className={`inline-flex items-center gap-2 rounded-lg border bg-white px-3 py-2 text-xs font-semibold uppercase tracking-normal ${
                      generatedPack?.safetyReview.passed === false
                        ? 'border-amber-300 text-amber-800'
                        : 'border-emerald-200 text-emerald-700'
                    }`}
                  >
                    <ShieldCheck className="h-4 w-4" />
                    {generatedPack?.safetyReview.passed === false ? 'review' : 'checked'}
                  </div>
                </div>
              </div>

              {resourceArtifact.markdown ? (
                <div className="mt-5 rounded-lg border border-slate-200 bg-white p-4">
                  <MarkdownContent content={resourceArtifact.markdown} />
                </div>
              ) : null}

              <div className="mt-5 grid gap-4 lg:grid-cols-2">
                {resourceArtifact.sections.map(section => (
                  <div key={section.title} className="rounded-lg border border-slate-200 bg-white p-4">
                    <p className="font-semibold text-slate-950">{section.title}</p>
                    <ul className="mt-3 space-y-2 text-sm leading-7 text-slate-600">
                      {section.items.map((item, index) => (
                        <li key={`${section.title}-${index}`} className="flex gap-2">
                          <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-emerald-600" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              <div className="mt-4 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm leading-7 text-slate-600">
                {resourceArtifact.safetyNote}
                {generatedPack?.safetyReview.citationsNeeded.length ? (
                  <p className="mt-2 text-xs text-amber-700">
                    {language === 'zh' ? '需引用来源：' : 'Citations needed: '}
                    {generatedPack.safetyReview.citationsNeeded.join(' · ')}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="mt-6 rounded-lg border border-slate-200 bg-slate-50 p-5">
              <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                <div>
                  <p className="text-[11px] uppercase tracking-normal text-slate-500">Built-in question bank</p>
                  <h3 className="mt-2 text-2xl font-semibold text-slate-950">题库接入预览</h3>
                  <p className="mt-2 text-sm leading-7 text-slate-600">
                    {formatQuestionBankSummary(questionBankSummary, language)}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold uppercase tracking-normal text-slate-500">
                  {track.chip}
                </div>
              </div>

              <div className="mt-5 grid gap-3 lg:grid-cols-3">
                {recommendedQuestionBankItems.length > 0 ? (
                  recommendedQuestionBankItems.map(item => {
                    const bankPracticeRoute = getQuestionBankPracticeRoute(activeMode, item.section);

                    return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => bankPracticeRoute && router.push(bankPracticeRoute.href)}
                      disabled={!bankPracticeRoute}
                      className={`rounded-lg border p-4 text-left transition ${
                        bankPracticeRoute
                          ? 'border-slate-200 bg-white hover:border-sky-300 hover:bg-sky-50'
                          : 'cursor-default border-slate-200 bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs text-slate-600">
                          {getQuestionBankSectionLabel(item.section, language)}
                        </span>
                        <span className="text-xs uppercase tracking-normal text-slate-400">{item.source}</span>
                      </div>
                      <p className="mt-3 font-semibold text-slate-950">{item.title}</p>
                      <p className="mt-2 text-xs leading-5 text-slate-500">
                        {formatQuestionBankMeta(item.questions.length, item.estimatedMinutes, item.difficulty, language)}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {item.skills.slice(0, 3).map(skill => (
                          <span key={skill} className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-500">
                            {skill}
                          </span>
                        ))}
                      </div>
                      {bankPracticeRoute && (
                        <p className="mt-3 text-xs font-semibold text-sky-700">
                          {language === 'zh' ? bankPracticeRoute.labelZh : bankPracticeRoute.labelEn}
                        </p>
                      )}
                    </button>
                  );
                  })
                ) : (
                  <div className="rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-600 lg:col-span-3">
                    当前轨道还没有题库样例，可以按 JSON schema 导入自建题目。
                  </div>
                )}
              </div>
            </div>

            {activeMode === 'ielts' && <IeltsMiniResourcePanel language={language} />}
          </section>
        </div>
      </main>
    </ProtectedRoute>
  );
}
