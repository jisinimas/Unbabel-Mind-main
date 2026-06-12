'use client';

import { CheckCircle2, RefreshCw, ShieldCheck, Sparkles } from 'lucide-react';
import { agentStages } from '@/data/englishLearning';
import type { AgentPipelineResult } from '@/types/agentPipeline';
import { localize } from '@/utils/localize';

type AgentPipelinePanelProps = {
  language: 'zh' | 'en';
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
 * 多智能体资源生成完整面板。
 */
export function AgentPipelinePanel({
  language,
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
          eyebrow: '智能体流水线',
          title: '多智能体资源生成',
          generate: '生成资源包',
          generating: '生成中',
          done: '完成',
          running: '运行中',
          idle: '待运行',
          safetyPassed: '安全智能体：审核通过',
          safetyRisk: '安全智能体：存在风险提示',
          safetyDefault: '生成资源包后将由安全智能体检查事实性、敏感内容与来源标注。'
        }
      : {
          eyebrow: 'Agent pipeline',
          title: 'Multi-agent resource generation',
          generate: 'Generate pack',
          generating: 'Generating',
          done: 'done',
          running: 'running',
          idle: 'idle',
          safetyPassed: 'Safety agent: passed',
          safetyRisk: 'Safety agent: risks flagged',
          safetyDefault: 'After generation, the safety agent checks facts, sensitive content, and citations.'
        };

  return (
    <section className="mt-5 rounded-lg border border-slate-200 bg-white p-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-normal text-slate-500">{copy.eyebrow}</p>
          <h2 className="mt-2 text-2xl font-semibold text-slate-950">{copy.title}</h2>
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
              {copy.generating}
            </>
          ) : (
            <>
              {copy.generate}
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
                  active ? 'bg-emerald-600 text-white' : done ? 'bg-slate-950 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {done ? <CheckCircle2 className="h-4 w-4" /> : index + 1}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-slate-950">{localize(stage.title, language)}</p>
                    <p className="text-xs uppercase tracking-normal text-slate-500">{localize(stage.role, language)}</p>
                  </div>
                  <span className="text-xs text-slate-500">
                    {done ? copy.done : active ? copy.running : copy.idle}
                  </span>
                </div>
                <p className="mt-2 text-sm leading-7 text-slate-600">{localize(stage.description, language)}</p>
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
                        {localize(stageProgress[stage.id], language)}
                      </span>
                    ) : (
                      localize(stageNotes[stage.id], language)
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
          {generatedPack?.safetyReview.passed ? copy.safetyPassed : copy.safetyRisk}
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
    </section>
  );
}
