'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { FastLink } from '@/components/ui/FastLink';
import {
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Clock,
  FileText,
  Headphones,
  LogOut,
  Mic,
  Route,
  Settings,
  ShieldCheck,
  Sparkles,
  Target
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { DashboardStudioModules } from '@/components/dashboard/DashboardStudioModules';
import { IeltsMiniResourcePanel } from '@/components/IeltsMiniResourcePanel';
import { MarkdownContent } from '@/components/MarkdownContent';
import { PersonalizedPracticePanel } from '@/components/PersonalizedPracticePanel';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import {
  examTracks,
  getLearningDimensionsForMode,
  getResourceTypesForMode,
  getSortedLearningDimensions,
  getTrackByMode,
  trackBlueprints
} from '@/data/englishLearning';
import {
  getQuestionBankItemHref,
  getQuestionBankSummary,
  getQuestionBankSectionLabel,
  getRecommendedQuestionBankItems,
} from '@/data/questionBank';
import type { ExamModeId, LearningProfile } from '@/types/learning';
import type { SelectedPathItem } from '@/types/dailyStudyTask';
import { summarizeProfile } from '@/utils/learningProfile';
import { buildFallbackResourceArtifact } from '@/utils/resourceArtifacts';
import { getDashboardCopy } from '@/utils/dashboardCopy';
import { localize, localizeResourceArtifact, localizeResourceCard } from '@/utils/localize';
import { getDifficultyLabel } from '@/utils/dailyStudyTask';
import {
  collectDashboardPrefetchHrefs,
  getQuestionBankPracticeRoute,
  resolvePracticeRoute
} from '@/utils/resourcePracticeRoutes';
import { useDashboardStudioState } from '@/hooks/useDashboardStudioState';
import { usePrefetchRoutes } from '@/hooks/usePrefetchRoutes';
import { usePageTitle } from '@/utils/usePageTitle';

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
  difficulty: 'foundation' | 'standard' | 'advanced',
  language: 'zh' | 'en'
) => {
  const difficultyLabel = getDifficultyLabel(difficulty, language);

  if (language === 'zh') {
    return `${questionCount} 题 · ${minutes} 分钟 · ${difficultyLabel}`;
  }

  return `${questionCount} question${questionCount === 1 ? '' : 's'} · ${minutes} min · ${difficultyLabel}`;
};

const formatDaysUntilExam = (days: number | null, language: 'zh' | 'en') => {
  if (days === null) return language === 'zh' ? '未设置考试日期' : 'Exam date not set';
  if (days < 0) return language === 'zh' ? '考试日期已过期' : 'Exam date has passed';
  if (days === 0) return language === 'zh' ? '今天考试' : 'Exam today';
  return language === 'zh' ? `剩余 ${days} 天` : `${days} days left`;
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
  const copy = useMemo(() => getDashboardCopy(language), [language]);
  usePageTitle(copy.pageTitle);
  const studio = useDashboardStudioState();
  const {
    activeMode,
    profile,
    handleModeChange,
    track,
    blueprint,
    targetConfig,
    targetSettings,
    sortedDimensions,
    generatedPack,
    diagnosticResult,
    activeStudyPathPlan,
    activeStudyPathTitle,
    checkinStreak,
    daysUntilExam,
    examDate,
    setProfile,
    setCheckinTick,
    isPathCompletedToday
  } = studio;
  const [selectedResourceId, setSelectedResourceId] = useState('vocabulary');

  const weeklyMinutes = targetSettings.studyDaysPerWeek * targetSettings.minutesPerDay;
  const strongestDimension = sortedDimensions[sortedDimensions.length - 1];
  const availableResourceTypes = useMemo(() => getResourceTypesForMode(activeMode), [activeMode]);
  const resourceTypeById = useMemo(
    () => new Map(availableResourceTypes.map(resource => [resource.id, resource])),
    [availableResourceTypes]
  );
  const resourceDeck = useMemo(() => {
    const deck = buildResourceDeck(profile, activeMode);
    return deck.map(card => localizeResourceCard(card, language));
  }, [profile, activeMode, language]);
  const selectedResource = resourceDeck.find(resource => resource.id === selectedResourceId) ?? resourceDeck[0];
  const resourceArtifact = useMemo(() => {
    const generated = generatedPack?.resources.find(resource => resource.id === selectedResource.id);
    const artifact = generated ?? buildFallbackResourceArtifact(selectedResource.id, profile, activeMode);
    return localizeResourceArtifact(artifact, language);
  }, [generatedPack, selectedResource.id, profile, activeMode, language]);
  const practiceRoute = useMemo(
    () => resolvePracticeRoute(activeMode, selectedResource.id),
    [activeMode, selectedResource.id]
  );
  const questionBankSummary = useMemo(() => getQuestionBankSummary(activeMode), [activeMode]);
  const recommendedQuestionBankItems = useMemo(
    () => getRecommendedQuestionBankItems(activeMode, profile, 3),
    [activeMode, profile]
  );
  const prefetchHrefs = useMemo(
    () =>
      collectDashboardPrefetchHrefs(
        activeMode,
        resourceDeck.map(resource => resource.id),
        recommendedQuestionBankItems.map(item => item.section)
      ),
    [activeMode, resourceDeck, recommendedQuestionBankItems]
  );
  usePrefetchRoutes(prefetchHrefs);
  const profileSummary = summarizeProfile(profile, language);
  const daysUntilExamLabel = formatDaysUntilExam(daysUntilExam, language);
  const aiPracticePathItem = useMemo<SelectedPathItem>(() => {
    const weakest = sortedDimensions[0];
    const secondWeakest = sortedDimensions[1] ?? weakest;
    const title = language === 'zh'
      ? `AI 个性化出题：${localize(weakest.label, language)}`
      : `AI personalized drill: ${localize(weakest.label, language)}`;
    const goal = language === 'zh'
      ? `根据当前画像、最近做题记录和 ${localize(secondWeakest.label, language)} 状态生成匹配难度的小题组。`
      : `Generate a level-matched drill from the current profile, recent practice records, and ${localize(secondWeakest.label, language)} status.`;

    return {
      id: `dashboard-ai-practice-${activeMode}`,
      kind: 'blueprint',
      title,
      goal,
      keywords: [
        weakest.key,
        weakest.label,
        secondWeakest.key,
        secondWeakest.label,
        ...profile.weaknesses,
        ...profile.learningPreferences
      ]
    };
  }, [activeMode, language, profile.learningPreferences, profile.weaknesses, sortedDimensions]);

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  const onModeChange = (mode: ExamModeId) => {
    handleModeChange(mode);
    setSelectedResourceId('vocabulary');
  };

  const userInitial = user?.firstName?.charAt(0)?.toUpperCase() || 'A';
  const displayName = user?.firstName
    ? `${user.firstName}${user?.lastName ? ` ${user.lastName}` : ''}`
    : copy.learningPilot;

  const examSuffix = examDate ? ` · ${daysUntilExamLabel}` : '';

  const stats = [
    {
      id: 'target',
      label: copy.target,
      value: profile.targetScore,
      detail:
        language === 'zh'
          ? `${targetConfig.label} · ${copy.sectionTargets(targetConfig.sections.length)}`
          : `${targetConfig.labelEn} · ${copy.sectionTargetsEn(targetConfig.sections.length)}`,
      icon: Target,
      configurable: true
    },
    {
      id: 'rhythm',
      label: copy.rhythm,
      value:
        language === 'zh'
          ? profile.studyPace
          : `${targetSettings.studyDaysPerWeek} days/week, ${targetSettings.minutesPerDay} minutes/day`,
      detail: copy.weeklyMinutes(weeklyMinutes, targetSettings.extraPractice.length, examSuffix),
      icon: Clock,
      configurable: true
    },
    {
      label: copy.strongest,
      value: localize(strongestDimension.label, language),
      detail: `${profile.dimensions[strongestDimension.key]} / 100`,
      icon: ShieldCheck
    }
  ];

  return (
    <ProtectedRoute>
      <main className="app-page min-h-screen text-slate-900">
        <div className="mx-auto max-w-7xl px-6 py-6 lg:px-8">
          <header className="border-b border-slate-200 pb-5">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-2">
                <p className="text-[11px] uppercase tracking-normal text-slate-500">{copy.eyebrow}</p>
                <h1 className="text-3xl font-semibold text-slate-950">{copy.title}</h1>
                <p className="max-w-3xl text-sm leading-7 text-slate-600">{profileSummary}</p>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex items-center gap-3 surface-muted px-4 py-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-slate-950 text-white">
                    {userInitial}
                  </div>
                  <div>
                    <p className="font-semibold text-slate-950">{displayName}</p>
                    <p className="text-xs uppercase tracking-normal text-slate-500">{localize(track.chip, language)}</p>
                  </div>
                </div>
                <FastLink
                  href="/profile"
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:text-slate-950"
                >
                  {copy.profile}
                  <Route className="h-4 w-4" />
                </FastLink>
                <button
                  onClick={handleLogout}
                  className="inline-flex items-center gap-2 rounded-lg bg-slate-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
                >
                  {copy.logout}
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
                    onClick={() => onModeChange(item.id)}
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
                <div key={stat.label} className="surface-card p-5">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] uppercase tracking-normal text-slate-500">{stat.label}</p>
                    <div className="flex items-center gap-2">
                      {stat.configurable && (
                        <FastLink
                          href={`/dashboard/settings?section=${stat.id === 'rhythm' ? 'rhythm' : 'target'}`}
                          className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-500 transition hover:border-slate-300 hover:text-slate-900"
                          aria-label={copy.settingsAria}
                          title={copy.settingsAria}
                        >
                          <Settings className="h-4 w-4" />
                        </FastLink>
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

          <section id="ai-personalized-practice" className="scroll-mt-24">
            <PersonalizedPracticePanel
              language={language}
              mode={activeMode}
              profile={profile}
              plan={activeStudyPathPlan}
              pathItem={aiPracticePathItem}
              defaultMinutes={targetSettings.minutesPerDay}
              isCompletedToday={isPathCompletedToday(aiPracticePathItem.id)}
              onProfileChange={setProfile}
              onCheckin={() => setCheckinTick(tick => tick + 1)}
            />
          </section>

          <DashboardStudioModules
            language={language}
            profile={profile}
            mode={activeMode}
            weakestLabel={localize(sortedDimensions[0].label, language)}
            diagnosticResult={diagnosticResult}
            generatedPack={generatedPack}
            activeStudyPathPlan={activeStudyPathPlan}
            activeStudyPathTitleKey={activeStudyPathTitle}
            blueprintPathTitle={blueprint.pathTitle}
            checkinStreak={checkinStreak}
          />

          <section id="generated-resources" className="mt-5 surface-card p-6 scroll-mt-24">
            <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="text-[11px] uppercase tracking-normal text-slate-500">{copy.generatedResources}</p>
                <h2 className="mt-2 text-2xl font-semibold text-slate-950">{localize(blueprint.resourceLead, language)}</h2>
              </div>
              <p className="max-w-3xl text-sm leading-7 text-slate-600">{copy.generatedResourcesHint}</p>
            </div>

            {generatedPack?.stageNotes.coach && (
              <div className="mt-5 rounded-lg border border-violet-200 bg-violet-50 p-4">
                <p className="text-[11px] uppercase tracking-normal text-violet-700">
                  {copy.coachAgent}
                </p>
                <p className="mt-2 text-sm leading-7 text-slate-800">{localize(generatedPack.stageNotes.coach, language)}</p>
              </div>
            )}

            <div className="mt-6 grid gap-4 lg:grid-cols-3">
              {resourceDeck.map(resource => {
                const Icon = resourceIcons[resource.id] ?? FileText;
                const accent = resourceTypeById.get(resource.id)?.accent ?? 'bg-slate-50 text-slate-700 border-slate-200';
                const cardRoute = resolvePracticeRoute(activeMode, resource.id);

                return (
                  <FastLink
                    key={resource.id}
                    href={cardRoute.href}
                    className="interactive block rounded-lg border border-slate-200 bg-slate-50 p-5 text-left hover:border-sky-300 hover:bg-white"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className={`rounded-lg border px-3 py-2 text-xs font-semibold uppercase tracking-normal ${accent}`}>
                        {resource.id}
                      </div>
                      <div className="flex items-center gap-2">
                        <ArrowUpRight className="h-4 w-4 text-sky-600" />
                        <Icon className="h-5 w-5 text-slate-500" />
                      </div>
                    </div>
                    <h3 className="mt-4 text-xl font-semibold text-slate-950">{resource.title}</h3>
                    <p className="mt-3 text-sm leading-7 text-slate-600">{resource.description}</p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {resource.tags.map(tag => (
                        <span key={tag} className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-slate-600">
                          {tag}
                        </span>
                      ))}
                      <span
                        className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                          cardRoute.ready
                            ? 'border-sky-200 bg-sky-50 text-sky-700'
                            : 'border-amber-200 bg-amber-50 text-amber-800'
                        }`}
                      >
                        {language === 'zh' ? cardRoute.labelZh : cardRoute.labelEn}
                      </span>
                    </div>
                  </FastLink>
                );
              })}
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {resourceDeck.map(resource => {
                const active = selectedResource.id === resource.id;
                return (
                  <button
                    key={resource.id}
                    type="button"
                    onClick={() => setSelectedResourceId(resource.id)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                      active
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    {resource.id}
                  </button>
                );
              })}
            </div>

            <div id="resource-detail" className="mt-4 surface-muted scroll-mt-24 p-5">
              <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                <div>
                  <p className="text-[11px] uppercase tracking-normal text-slate-500">{copy.resourceDetail}</p>
                  <h3 className="mt-2 text-2xl font-semibold text-slate-950">{resourceArtifact.title}</h3>
                  <p className="mt-2 text-sm text-slate-600">{resourceArtifact.modality}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <FastLink
                    href={practiceRoute.href}
                    className="inline-flex items-center gap-2 rounded-lg border border-sky-300 bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-800 transition hover:bg-sky-100"
                  >
                    {language === 'zh' ? practiceRoute.labelZh : practiceRoute.labelEn}
                    <ArrowUpRight className="h-4 w-4" />
                  </FastLink>
                  <div
                    className={`inline-flex items-center gap-2 rounded-lg border bg-white px-3 py-2 text-xs font-semibold uppercase tracking-normal ${
                      generatedPack?.safetyReview.passed === false
                        ? 'border-amber-300 text-amber-800'
                        : 'border-emerald-200 text-emerald-700'
                    }`}
                  >
                    <ShieldCheck className="h-4 w-4" />
                    {generatedPack?.safetyReview.passed === false ? copy.safetyReview : copy.safetyChecked}
                  </div>
                </div>
              </div>

              {resourceArtifact.markdown ? (
                <div className="mt-5 surface-card p-4">
                  <MarkdownContent content={resourceArtifact.markdown} />
                </div>
              ) : null}

              <div className="mt-5 grid gap-4 lg:grid-cols-2">
                {resourceArtifact.sections.map(section => (
                  <div key={section.title} className="surface-card p-4">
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

              <div className="mt-4 surface-card px-4 py-3 text-sm leading-7 text-slate-600">
                {resourceArtifact.safetyNote}
                {generatedPack?.safetyReview.citationsNeeded.length ? (
                  <p className="mt-2 text-xs text-amber-700">
                    {copy.citationsNeeded}
                    {generatedPack.safetyReview.citationsNeeded.join(' · ')}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="mt-6 surface-muted p-5">
              <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                <div>
                  <p className="text-[11px] uppercase tracking-normal text-slate-500">{copy.questionBankEyebrow}</p>
                  <h3 className="mt-2 text-2xl font-semibold text-slate-950">{copy.questionBankTitle}</h3>
                  <p className="mt-2 text-sm leading-7 text-slate-600">
                    {formatQuestionBankSummary(questionBankSummary, language)}
                  </p>
                </div>
                <div className="surface-card px-3 py-2 text-xs font-semibold uppercase tracking-normal text-slate-500">
                  {localize(track.chip, language)}
                </div>
              </div>

              <div className="mt-5 grid gap-3 lg:grid-cols-3">
                {recommendedQuestionBankItems.length > 0 ? (
                  recommendedQuestionBankItems.map(item => {
                    const bankPracticeRoute = getQuestionBankPracticeRoute(activeMode, item.section);
                    const bankItemHref = getQuestionBankItemHref(item, activeMode) ?? bankPracticeRoute.href;

                    return (
                      <FastLink
                        key={item.id}
                        href={bankItemHref}
                        className="block rounded-lg border border-slate-200 bg-white p-4 text-left transition hover:border-sky-300 hover:bg-sky-50"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs text-slate-600">
                            {getQuestionBankSectionLabel(item.section, language)}
                          </span>
                          <ArrowUpRight className="h-4 w-4 text-sky-600" />
                        </div>
                        <p className="mt-3 font-semibold text-slate-950">{localize(item.title, language)}</p>
                        <p className="mt-2 text-xs leading-5 text-slate-500">
                          {formatQuestionBankMeta(item.questions.length, item.estimatedMinutes, item.difficulty, language)}
                        </p>
                        {item.importNote ? (
                          <p className="mt-2 text-xs leading-5 text-amber-700">
                            {language === 'zh' ? '本地导入 · 待结构化答案' : 'Local import · answers pending'}
                          </p>
                        ) : null}
                        <div className="mt-3 flex flex-wrap gap-2">
                          {item.skills.slice(0, 3).map(skill => (
                            <span key={skill} className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-500">
                              {localize(skill, language)}
                            </span>
                          ))}
                        </div>
                        <p className="mt-3 text-xs font-semibold text-sky-700">
                          {item.resourcePath
                            ? language === 'zh'
                              ? '查看导入资源'
                              : 'Open imported resource'
                            : language === 'zh'
                              ? bankPracticeRoute.labelZh
                              : bankPracticeRoute.labelEn}
                        </p>
                      </FastLink>
                    );
                  })
                ) : (
                  <div className="surface-card p-4 text-sm text-slate-600 lg:col-span-3">
                    {copy.questionBankEmpty}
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
