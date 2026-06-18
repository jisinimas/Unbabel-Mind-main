'use client';

import { Brain, Route, Sparkles, Target } from 'lucide-react';
import { StudioModuleCard } from '@/components/dashboard/StudioModuleCard';
import type { ExamModeId, LearningProfile, StudyPathPlan } from '@/types/learning';
import type { AgentPipelineResult } from '@/types/agentPipeline';
import type { PreStudyDiagnosticResult } from '@/types/preStudyDiagnostic';
import { localize } from '@/utils/localize';

type DashboardStudioModulesProps = {
  language: 'zh' | 'en';
  profile: LearningProfile;
  mode: ExamModeId;
  weakestLabel: string;
  diagnosticResult: PreStudyDiagnosticResult | null;
  generatedPack: AgentPipelineResult | null;
  activeStudyPathPlan: StudyPathPlan | null;
  activeStudyPathTitleKey: string;
  blueprintPathTitle: string;
  checkinStreak: number;
};

const resolvePathTitle = (key: string, blueprintTitle: string, language: 'zh' | 'en') => {
  if (key === 'short_sprint') return language === 'zh' ? '短期冲刺' : 'Short sprint';
  if (key === 'compressed_plan') return language === 'zh' ? '压缩备考' : 'Compressed plan';
  if (key === 'full_plan') return language === 'zh' ? '完整规划' : 'Full plan';
  return localize(blueprintTitle, language);
};

/**
 * 工作台四大模块的折叠入口区。
 */
export function DashboardStudioModules({
  language,
  profile,
  mode,
  weakestLabel,
  diagnosticResult,
  generatedPack,
  activeStudyPathPlan,
  activeStudyPathTitleKey,
  blueprintPathTitle,
  checkinStreak
}: DashboardStudioModulesProps) {
  const copy =
    language === 'zh'
      ? {
          sectionEyebrow: '学习规划',
          sectionTitle: '画像 · 智能体 · 路径',
          sectionDescription: '点击卡片进入完整界面。',
          diagnosticEyebrow: '学习前摸底',
          diagnosticTitle: '学习前摸底',
          diagnosticSummary: diagnosticResult
            ? `已完成摸底，当前优先关注 ${diagnosticResult.weaknesses[0] ?? weakestLabel}。`
            : '正式学习前先完成选项摸底，生成初始六维画像与优先入口。',
          diagnosticReady: '已完成',
          diagnosticPending: '待完成',
          diagnosticAction: '进入摸底',
          portraitEyebrow: '六维画像',
          portraitTitle: '六维学习画像',
          portraitSummary: `目标 ${profile.targetScore}，当前最弱维度 ${weakestLabel}，优势 ${profile.strengths[0] ?? '待补充'}。`,
          portraitAction: '查看完整画像',
          agentsEyebrow: '多智能体',
          agentsTitle: '多智能体协同中心',
          agentsSummary: generatedPack
            ? generatedPack.generatedBy === 'ai' || generatedPack.generatedBy === 'mixed'
              ? `六智能体已打通，当前保留 ${generatedPack.resources.length} 份资源产物，安全审核${generatedPack.safetyReview.passed ? '通过' : '待复核'}。`
              : `六智能体已打通，本地演示资源产物 ${generatedPack.resources.length} 份。`
            : '查看诊断、规划、资源、辅导、批改与安全智能体如何协同。',
          agentsReady: '已接入',
          agentsPending: '待查看',
          agentsAction: '查看协同',
          pathEyebrow: '学习路径',
          pathTitle: '学习路径规划',
          pathSummary: activeStudyPathPlan
            ? `${resolvePathTitle(activeStudyPathTitleKey, blueprintPathTitle, language)} · 连续打卡 ${checkinStreak} 天`
            : `使用默认路径模板「${blueprintPathTitle}」，可在画像页生成个性化规划。`,
          pathReady: '已规划',
          pathPending: '默认模板',
          pathAction: '进入路径'
        }
      : {
          sectionEyebrow: 'Study planning',
          sectionTitle: 'Profile · agents · path',
          sectionDescription: 'Open a card for the full workspace.',
          diagnosticEyebrow: 'Pre-study diagnostic',
          diagnosticTitle: 'Pre-study diagnostic',
          diagnosticSummary: diagnosticResult
            ? `Diagnostic complete. Priority focus: ${diagnosticResult.weaknesses[0] ?? weakestLabel}.`
            : 'Complete option-based questions before learning to build the initial profile.',
          diagnosticReady: 'Complete',
          diagnosticPending: 'Pending',
          diagnosticAction: 'Open diagnostic',
          portraitEyebrow: 'Six dimensions',
          portraitTitle: 'Six-dimensional profile',
          portraitSummary: `Target ${profile.targetScore}, weakest ${weakestLabel}, strength ${profile.strengths[0] ?? 'TBD'}.`,
          portraitAction: 'Open profile',
          agentsEyebrow: 'Multi-agent',
          agentsTitle: 'Multi-agent coordination center',
          agentsSummary: generatedPack
            ? generatedPack.generatedBy === 'ai' || generatedPack.generatedBy === 'mixed'
              ? `Six agents are wired; ${generatedPack.resources.length} artifacts stored and safety ${generatedPack.safetyReview.passed ? 'passed' : 'needs review'}.`
              : `Six agents are wired with ${generatedPack.resources.length} local demo artifacts.`
            : 'See how diagnostic, planning, resource, tutoring, review, and safety agents coordinate.',
          agentsReady: 'Wired',
          agentsPending: 'Open',
          agentsAction: 'View agents',
          pathEyebrow: 'Learning path',
          pathTitle: 'Learning path planning',
          pathSummary: activeStudyPathPlan
            ? `${resolvePathTitle(activeStudyPathTitleKey, blueprintPathTitle, language)} · ${checkinStreak}-day streak`
            : `Default blueprint "${blueprintPathTitle}". Generate a personalized plan on the profile page.`,
          pathReady: 'Planned',
          pathPending: 'Blueprint',
          pathAction: 'Open path'
        };

  return (
    <section className="mt-5">
      <div className="mb-4">
        <p className="text-[11px] uppercase tracking-normal text-slate-500">{copy.sectionEyebrow}</p>
        <h2 className="mt-1 text-xl font-semibold text-slate-950">{copy.sectionTitle}</h2>
        <p className="mt-1 text-sm text-slate-600">{copy.sectionDescription}</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StudioModuleCard
          icon={Brain}
          eyebrow={copy.diagnosticEyebrow}
          title={copy.diagnosticTitle}
          summary={copy.diagnosticSummary}
          statusLabel={diagnosticResult ? copy.diagnosticReady : copy.diagnosticPending}
          statusTone={diagnosticResult ? 'ready' : 'pending'}
          href={`/dashboard/diagnostic?mode=${mode}`}
          actionLabel={copy.diagnosticAction}
        />
        <StudioModuleCard
          icon={Target}
          eyebrow={copy.portraitEyebrow}
          title={copy.portraitTitle}
          summary={copy.portraitSummary}
          statusLabel={language === 'zh' ? '已同步' : 'Synced'}
          statusTone="ready"
          href={`/dashboard/portrait?mode=${mode}`}
          actionLabel={copy.portraitAction}
        />
        <StudioModuleCard
          icon={Sparkles}
          eyebrow={copy.agentsEyebrow}
          title={copy.agentsTitle}
          summary={copy.agentsSummary}
          statusLabel={generatedPack ? copy.agentsReady : copy.agentsPending}
          statusTone={generatedPack ? 'ready' : 'pending'}
          href={`/dashboard/agents?mode=${mode}`}
          actionLabel={copy.agentsAction}
        />
        <StudioModuleCard
          icon={Route}
          eyebrow={copy.pathEyebrow}
          title={copy.pathTitle}
          summary={copy.pathSummary}
          statusLabel={activeStudyPathPlan ? copy.pathReady : copy.pathPending}
          statusTone={activeStudyPathPlan ? 'ready' : 'neutral'}
          href={`/dashboard/learning-path?mode=${mode}`}
          actionLabel={copy.pathAction}
        />
      </div>
    </section>
  );
}
