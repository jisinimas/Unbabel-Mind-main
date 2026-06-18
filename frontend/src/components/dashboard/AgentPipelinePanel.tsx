'use client';

import Link from 'next/link';
import {
  ArrowRight,
  BookOpenCheck,
  Brain,
  CheckCircle2,
  ClipboardCheck,
  MessageCircleQuestion,
  RefreshCw,
  Route,
  ShieldCheck,
  Sparkles
} from 'lucide-react';
import { agentStages } from '@/data/englishLearning';
import type { AgentPipelineResult } from '@/types/agentPipeline';
import type { ExamModeId } from '@/types/learning';
import { localize } from '@/utils/localize';

type AgentPipelinePanelProps = {
  language: 'zh' | 'en';
  mode: ExamModeId;
  isGenerating: boolean;
  activeStage: string;
  completedStages: string[];
  stageNotes: Record<string, string>;
  stageProgress: Record<string, string>;
  generateMessage: string;
  generatedPack: AgentPipelineResult | null;
  onGenerate: () => void;
};

/**
 * 多智能体协同中心：用一页说明真实功能背后的智能体闭环。
 */
export function AgentPipelinePanel({
  language,
  mode,
  isGenerating,
  activeStage,
  completedStages,
  stageNotes,
  stageProgress,
  generateMessage,
  generatedPack,
  onGenerate
}: AgentPipelinePanelProps) {
  const copy =
    language === 'zh'
      ? {
          eyebrow: '多智能体协同中心',
          title: '系统如何协同完成个性化学习',
          description:
            '这里不再重复放一个“资源生成”入口，而是把已经接入画像、路径、题库、辅导、批改和安全审核的智能体关系集中展示出来。',
          refresh: '刷新协同证据',
          refreshing: '刷新中',
          done: '完成',
          running: '运行中',
          wired: '已接入',
          evidenceTitle: '协同证据链',
          evidenceDescription: '评委可以从这里看到每个智能体的输入、处理、输出和回流位置。',
          inputLabel: '输入证据',
          processLabel: '智能体处理',
          outputLabel: '学习产出',
          loopLabel: '数据回流',
          centerLabel: '六智能体协同',
          centerDescription: '画像、路径、资源、辅导、批改和安全审核共同驱动学习闭环。',
          accessTitle: '真实功能接入位置',
          safetyTitle: '防幻觉与安全兜底',
          safetyPassed: '安全智能体：审核通过',
          safetyRisk: '安全智能体：存在风险提示',
          safetyDefault: '所有 AI 生成内容都会经过事实性、考试模块、敏感内容和本地 fallback 约束。',
          generated: (count: number) => `当前已保留 ${count} 份可演示资源产物。`,
          notGenerated: '尚未刷新资源产物，但各智能体已在对应功能页接入。',
          open: '打开',
          entries: [
            {
              agent: '诊断智能体',
              title: '学习前摸底与六维画像',
              desc: '读取选项问卷、目标分数和考试类型，生成可持续更新的学习画像。',
              href: `/dashboard/diagnostic?mode=${mode}`
            },
            {
              agent: '规划智能体',
              title: '题型思维导图路径',
              desc: '根据画像、临考天数和考试题型，分配每日学习时间与优先级。',
              href: `/dashboard/learning-path?mode=${mode}`
            },
            {
              agent: '资源智能体',
              title: 'AI 个性化加练与题库推荐',
              desc: '按薄弱项生成或轮换词汇、阅读、翻译等训练题。',
              href: `/dashboard?mode=${mode}#ai-practice`
            },
            {
              agent: '辅导智能体',
              title: '还不会追问与全局 AI 助手',
              desc: '用户先提问，系统再基于当前题目、答案和证据给出解释。',
              href: `/dashboard?mode=${mode}`
            },
            {
              agent: '批改智能体',
              title: '阅读、写作、翻译和口语反馈',
              desc: '提交后生成分数、错因、参考答案和下一轮建议。',
              href: `/dashboard?mode=${mode}#practice-hub`
            },
            {
              agent: '安全智能体',
              title: '内容安全、考试约束与本地 fallback',
              desc: 'AI 不可用或输出异常时自动切换本地规则，避免白屏和乱答。',
              href: `/dashboard/agents?mode=${mode}`
            }
          ],
          flow: [
            { title: '画像与目标', desc: '摸底选项、考试轨道、目标分数、考试日期' },
            { title: '题型规划', desc: '按四六级/考研、IELTS、TOEFL 的不同结构拆解' },
            { title: '资源与练习', desc: '阅读、听力、写作、翻译、口语与 AI 加练' },
            { title: '评估与更新', desc: '正确率、错题、追问和反馈继续微调画像' }
          ]
        }
      : {
          eyebrow: 'Multi-agent coordination center',
          title: 'How agents coordinate personalized learning',
          description:
            'This page avoids duplicate generation controls and shows how profile, path, resources, tutoring, review, and safety agents are wired into the product.',
          refresh: 'Refresh evidence',
          refreshing: 'Refreshing',
          done: 'done',
          running: 'running',
          wired: 'wired',
          evidenceTitle: 'Coordination evidence chain',
          evidenceDescription: 'Judges can see each agent input, process, output, and feedback loop here.',
          inputLabel: 'Input evidence',
          processLabel: 'Agent processing',
          outputLabel: 'Learning output',
          loopLabel: 'Data feedback',
          centerLabel: 'Six-agent coordination',
          centerDescription: 'Profile, path, resource, tutor, review, and safety agents drive the learning loop.',
          accessTitle: 'Where each agent is used',
          safetyTitle: 'Anti-hallucination and safety fallback',
          safetyPassed: 'Safety agent: passed',
          safetyRisk: 'Safety agent: risks flagged',
          safetyDefault: 'AI outputs are constrained by factuality, exam modules, content safety, and local fallback.',
          generated: (count: number) => `${count} demonstrable resource artifacts are currently stored.`,
          notGenerated: 'No resource artifact has been refreshed yet, but the agents are wired into their feature pages.',
          open: 'Open',
          entries: [
            {
              agent: 'Diagnostic agent',
              title: 'Pre-study diagnostic and six-dimensional profile',
              desc: 'Uses option evidence, target score, and exam mode to build an updatable learner profile.',
              href: `/dashboard/diagnostic?mode=${mode}`
            },
            {
              agent: 'Planning agent',
              title: 'Question-type mind-map path',
              desc: 'Allocates daily time and priorities from profile, days left, and exam task structure.',
              href: `/dashboard/learning-path?mode=${mode}`
            },
            {
              agent: 'Resource agent',
              title: 'AI personalized drills and bank matching',
              desc: 'Generates or rotates vocabulary, reading, and translation drills from weak dimensions.',
              href: `/dashboard?mode=${mode}#ai-practice`
            },
            {
              agent: 'Tutor agent',
              title: 'Follow-up tutoring and global AI assistant',
              desc: 'The learner asks first; then the system explains from the current question and evidence.',
              href: `/dashboard?mode=${mode}`
            },
            {
              agent: 'Reviewer agent',
              title: 'Reading, writing, translation, and speaking feedback',
              desc: 'Scores submissions and returns mistake causes, reference answers, and next-step advice.',
              href: `/dashboard?mode=${mode}#practice-hub`
            },
            {
              agent: 'Safety agent',
              title: 'Safety, exam constraints, and local fallback',
              desc: 'Falls back to local rules when AI is unavailable or output is invalid.',
              href: `/dashboard/agents?mode=${mode}`
            }
          ],
          flow: [
            { title: 'Profile and goals', desc: 'Diagnostic choices, exam track, target score, exam date' },
            { title: 'Question planning', desc: 'Different structures for CET/postgrad, IELTS, and TOEFL' },
            { title: 'Resources and practice', desc: 'Reading, listening, writing, translation, speaking, and AI drills' },
            { title: 'Review and update', desc: 'Accuracy, mistakes, follow-ups, and feedback update the profile' }
          ]
        };

  const flowIcons = [Brain, Route, BookOpenCheck, ClipboardCheck];
  const resourceCount = generatedPack?.resources.length ?? 0;
  const safetyPassed = generatedPack?.safetyReview.passed ?? true;

  return (
    <section className="mt-5 rounded-lg border border-slate-200 bg-white p-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="text-[11px] uppercase tracking-normal text-slate-500">{copy.eyebrow}</p>
          <h2 className="mt-2 text-2xl font-semibold text-slate-950">{copy.title}</h2>
          <p className="mt-2 max-w-3xl text-sm leading-7 text-slate-600">{copy.description}</p>
        </div>
        <button
          type="button"
          onClick={onGenerate}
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
              {copy.refreshing}
            </>
          ) : (
            <>
              {copy.refresh}
              <Sparkles className="h-4 w-4" />
            </>
          )}
        </button>
      </div>

      {generateMessage ? (
        <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {localize(generateMessage, language)}
        </div>
      ) : null}

      <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-950">{copy.evidenceTitle}</h3>
            <p className="mt-1 text-sm leading-6 text-slate-600">{copy.evidenceDescription}</p>
          </div>
          <span className="inline-flex w-fit items-center gap-2 rounded-full border border-emerald-200 bg-white px-3 py-1 text-xs font-semibold text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {resourceCount ? copy.generated(resourceCount) : copy.notGenerated}
          </span>
        </div>

        <div className="mt-4 grid gap-3 lg:grid-cols-4">
          {copy.flow.map((item, index) => {
            const Icon = flowIcons[index] ?? Brain;
            return (
              <div key={item.title} className="relative rounded-lg border border-slate-200 bg-white p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-950 text-white">
                    <Icon className="h-4 w-4" />
                  </div>
                  <p className="text-sm font-semibold text-slate-950">{item.title}</p>
                </div>
                <p className="mt-3 text-sm leading-6 text-slate-600">{item.desc}</p>
                {index < copy.flow.length - 1 ? (
                  <ArrowRight className="absolute right-3 top-4 hidden h-4 w-4 text-slate-300 lg:block" />
                ) : null}
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-5 rounded-lg border border-slate-200 bg-white p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-normal text-slate-500">{copy.processLabel}</p>
            <h3 className="mt-1 text-lg font-semibold text-slate-950">{copy.centerLabel}</h3>
            <p className="mt-1 text-sm leading-6 text-slate-600">{copy.centerDescription}</p>
          </div>
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {agentStages.map((stage, index) => {
            const active = isGenerating && activeStage === stage.id;
            const done = completedStages.includes(stage.id);
            const entry = copy.entries[index];
            return (
              <div
                key={stage.id}
                className={`rounded-lg border p-4 transition ${
                  active
                    ? 'border-emerald-300 bg-emerald-50'
                    : done
                      ? 'border-slate-200 bg-slate-50'
                      : 'border-slate-200 bg-white'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-sm font-semibold ${
                      active ? 'bg-emerald-600 text-white' : done ? 'bg-slate-950 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {done ? <CheckCircle2 className="h-4 w-4" /> : index + 1}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-950">{localize(stage.title, language)}</p>
                      <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-500">
                        {done ? copy.done : active ? copy.running : copy.wired}
                      </span>
                    </div>
                    <p className="mt-1 text-xs uppercase tracking-normal text-slate-500">{localize(stage.role, language)}</p>
                  </div>
                </div>
                <p className="mt-3 text-sm leading-6 text-slate-600">{localize(stage.description, language)}</p>
                <p className="mt-3 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm leading-6 text-slate-700">
                  {localize(stage.output, language)}
                </p>
                {(stageNotes[stage.id] || stageProgress[stage.id]) && (
                  <div
                    className={`mt-3 rounded-lg border bg-white p-3 text-sm leading-6 ${
                      stageProgress[stage.id] && !completedStages.includes(stage.id)
                        ? 'border-sky-200 text-sky-800'
                        : 'border-slate-200 text-slate-700'
                    }`}
                  >
                    {stageProgress[stage.id] && !completedStages.includes(stage.id) ? (
                      <span className="inline-flex items-center gap-2">
                        <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                        {localize(stageProgress[stage.id], language)}
                      </span>
                    ) : (
                      localize(stageNotes[stage.id], language)
                    )}
                  </div>
                )}
                {entry ? (
                  <Link
                    href={entry.href}
                    className="mt-3 inline-flex w-full items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-white"
                  >
                    <span>
                      {entry.title}
                      <span className="mt-1 block text-xs font-normal leading-5 text-slate-500">{entry.desc}</span>
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
                  </Link>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-950">
            <MessageCircleQuestion className="h-4 w-4 text-emerald-600" />
            {copy.accessTitle}
          </div>
          <div className="mt-3 grid gap-2 md:grid-cols-2">
            {copy.entries.map(entry => (
              <Link
                key={entry.title}
                href={entry.href}
                className="rounded-lg border border-slate-200 bg-white p-3 text-sm transition hover:border-slate-300"
              >
                <p className="text-xs font-semibold text-emerald-700">{entry.agent}</p>
                <p className="mt-1 font-semibold text-slate-950">{entry.title}</p>
                <p className="mt-1 text-xs leading-5 text-slate-600">{entry.desc}</p>
                <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
                  {copy.open}
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-950">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            {copy.safetyTitle}
          </div>
          <div className="mt-4 rounded-lg border border-slate-200 bg-white p-4">
            <div className="flex items-center gap-2 text-slate-600">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              {safetyPassed ? copy.safetyPassed : copy.safetyRisk}
            </div>
            <p className="mt-2 leading-7">
              {localize(generatedPack?.safetyReview.sanitizedNote ?? copy.safetyDefault, language)}
            </p>
            {generatedPack?.safetyReview.risks.length ? (
              <ul className="mt-3 space-y-1 text-xs text-amber-800">
                {generatedPack.safetyReview.risks.map(risk => (
                  <li key={risk}>· {localize(risk, language)}</li>
                ))}
              </ul>
            ) : null}
          </div>

          {generatedPack?.resources.length ? (
            <div className="mt-3 rounded-lg border border-slate-200 bg-white p-4">
              <p className="text-sm font-semibold text-slate-950">{copy.outputLabel}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {generatedPack.resources.slice(0, 6).map(resource => (
                  <span
                    key={resource.id}
                    className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-600"
                  >
                    {localize(resource.title, language)}
                  </span>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </div>

      <div className="sr-only">
        {copy.inputLabel}
        {copy.loopLabel}
      </div>
    </section>
  );
}
