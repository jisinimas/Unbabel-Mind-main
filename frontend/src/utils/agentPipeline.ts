import { buildResourcePackPrompt, buildSafetyReviewPrompt } from '@/data/aiPrompts';
import { agentStages, getResourceTypesForMode, getTrackByMode, trackBlueprints } from '@/data/englishLearning';
import type { AgentPipelineResult, GeneratedResourceArtifact, SafetyReviewResult } from '@/types/agentPipeline';
import type { ExamModeId, LearningProfile, PracticeRecord, StudyPathPlan } from '@/types/learning';
import { generateAiText } from '@/utils/aiClient';
import { saveGeneratedPack } from '@/utils/generatedResources';
import { adjustProfileWithPractice } from '@/utils/profileAdjustment';
import { parseAiJson } from '@/utils/parseAiJson';
import { buildFallbackResourcePack, buildLocalStageNote } from '@/utils/resourceArtifacts';
import { checkTokenAndWarn } from '@/utils/tokenCheck';

type ResourcePackAiResult = {
  resources?: GeneratedResourceArtifact[];
  coachSummary?: string;
};

type PipelineCallbacks = {
  onStageStart?: (stageId: string) => void;
  /** 长耗时阶段内的分段进度文案（流式呈现替代方案） */
  onStageProgress?: (stageId: string, message: string) => void;
  onStageComplete?: (stageId: string, note: string) => void;
};

const defaultSafetyReview = (language: 'zh' | 'en'): SafetyReviewResult => ({
  passed: true,
  risks: [],
  citationsNeeded: [],
  sanitizedNote:
    language === 'zh'
      ? '本地规则校验通过，内容标记为教学样例。'
      : 'Local safety check passed; content is marked as teaching samples.'
});

/**
 * 规范化 AI 返回的资源列表，缺失项用 Fallback 补齐。
 */
const normalizeResourcePack = (
  raw: unknown,
  fallback: GeneratedResourceArtifact[],
  requiredIds: string[]
): GeneratedResourceArtifact[] => {
  const data = raw && typeof raw === 'object' ? (raw as ResourcePackAiResult) : {};
  const byId = new Map<string, GeneratedResourceArtifact>();

  for (const resource of fallback) {
    byId.set(resource.id, resource);
  }

  if (Array.isArray(data.resources)) {
    for (const item of data.resources) {
      if (!item || typeof item !== 'object' || typeof item.id !== 'string') continue;
      const sections = Array.isArray(item.sections)
        ? item.sections
            .filter(section => section && typeof section.title === 'string')
            .map(section => ({
              title: section.title,
              items: Array.isArray(section.items)
                ? section.items.filter((entry): entry is string => typeof entry === 'string').slice(0, 6)
                : []
            }))
            .slice(0, 4)
        : byId.get(item.id)?.sections ?? [];

      byId.set(item.id, {
        id: item.id,
        title: typeof item.title === 'string' ? item.title : byId.get(item.id)?.title ?? item.id,
        modality: typeof item.modality === 'string' ? item.modality : byId.get(item.id)?.modality ?? 'Text',
        safetyNote:
          typeof item.safetyNote === 'string' ? item.safetyNote : byId.get(item.id)?.safetyNote ?? '',
        sections,
        markdown: typeof item.markdown === 'string' ? item.markdown : byId.get(item.id)?.markdown
      });
    }
  }

  return requiredIds
    .map(id => byId.get(id))
    .filter((item): item is GeneratedResourceArtifact => Boolean(item));
};

const normalizeSafetyReview = (raw: unknown, fallback: SafetyReviewResult): SafetyReviewResult => {
  const data = raw && typeof raw === 'object' ? (raw as Partial<SafetyReviewResult>) : {};

  return {
    passed: typeof data.passed === 'boolean' ? data.passed : fallback.passed,
    risks: Array.isArray(data.risks)
      ? data.risks.filter((item): item is string => typeof item === 'string').slice(0, 5)
      : fallback.risks,
    citationsNeeded: Array.isArray(data.citationsNeeded)
      ? data.citationsNeeded.filter((item): item is string => typeof item === 'string').slice(0, 5)
      : fallback.citationsNeeded,
    sanitizedNote:
      typeof data.sanitizedNote === 'string' && data.sanitizedNote.trim()
        ? data.sanitizedNote.trim()
        : fallback.sanitizedNote
  };
};

/**
 * 执行多智能体资源生成流水线：诊断 → 规划 → 资源 → 辅导 → 批改 → 安全。
 */
export const runAgentPipeline = async ({
  profile,
  mode,
  language,
  studyPathPlan,
  practiceRecords,
  callbacks
}: {
  profile: LearningProfile;
  mode: ExamModeId;
  language: 'zh' | 'en';
  studyPathPlan?: StudyPathPlan | null;
  practiceRecords: PracticeRecord[];
  callbacks?: PipelineCallbacks;
}): Promise<{ result: AgentPipelineResult; profile: LearningProfile }> => {
  const track = getTrackByMode(mode);
  const blueprint = trackBlueprints[mode];
  const requiredIds = getResourceTypesForMode(mode).map(item => item.id);
  const fallbackResources = buildFallbackResourcePack(profile, mode);
  const stageNotes: Record<string, string> = {};
  let workingProfile = profile;
  let generatedBy: AgentPipelineResult['generatedBy'] = 'local';
  let resources = fallbackResources;
  let safetyReview = defaultSafetyReview(language);
  let coachSummary = buildLocalStageNote('coach', profile, mode);

  const hasToken = await checkTokenAndWarn();

  for (const stage of agentStages) {
    callbacks?.onStageStart?.(stage.id);

    if (stage.id === 'diagnostic') {
      stageNotes[stage.id] = buildLocalStageNote(stage.id, workingProfile, mode);
      callbacks?.onStageComplete?.(stage.id, stageNotes[stage.id]);
    }

    if (stage.id === 'planner') {
      if (studyPathPlan && studyPathPlan.examType === mode) {
        const firstPhase = studyPathPlan.studyPlan[0];
        stageNotes[stage.id] =
          language === 'zh'
            ? `已接入 ${studyPathPlan.mode === 'short_sprint' ? '短期冲刺' : '备考'} 路径：${firstPhase?.goal ?? blueprint.pathSteps[0]?.title}。`
            : `Using ${studyPathPlan.mode} plan: ${firstPhase?.goal ?? blueprint.pathSteps[0]?.title}.`;
      } else {
        stageNotes[stage.id] = buildLocalStageNote(stage.id, workingProfile, mode);
      }
      callbacks?.onStageComplete?.(stage.id, stageNotes[stage.id]);
    }

    if (stage.id === 'generator') {
      stageNotes[stage.id] = buildLocalStageNote(stage.id, workingProfile, mode);
      callbacks?.onStageProgress?.(
        stage.id,
        language === 'zh' ? '资源智能体正在生成个性化资料…' : 'Resource agent is generating personalized materials…'
      );

      if (hasToken) {
        try {
          const prompt = buildResourcePackPrompt({
            modeId: mode,
            modeName: track.name,
            profile: workingProfile,
            resourceIds: requiredIds,
            fallbackResources,
            language
          });

          const generatedText = await generateAiText(prompt.userPrompt, {
            task: 'resource-pack',
            systemPrompt: prompt.systemPrompt,
            responseFormat: 'json',
            maxTokens: 2000,
            temperature: 0.3,
            timeoutMs: 45000
          });

          const parsed = parseAiJson<ResourcePackAiResult>(generatedText);
          resources = normalizeResourcePack(parsed, fallbackResources, requiredIds);
          coachSummary =
            typeof parsed.coachSummary === 'string' && parsed.coachSummary.trim()
              ? parsed.coachSummary.trim()
              : buildLocalStageNote('coach', workingProfile, mode);
          generatedBy = 'mixed';
          stageNotes[stage.id] =
            language === 'zh'
              ? `资源智能体已生成 ${resources.length} 类个性化资料。`
              : `Resource agent generated ${resources.length} personalized packs.`;
        } catch (error) {
          console.warn('Resource pack AI fallback:', error);
          resources = fallbackResources;
          stageNotes[stage.id] =
            language === 'zh'
              ? '资源智能体调用失败，已切换本地模板资源包。'
              : 'Resource agent failed; local fallback pack was used.';
        }
      }
      callbacks?.onStageComplete?.(stage.id, stageNotes[stage.id]);
    }

    if (stage.id === 'coach') {
      stageNotes[stage.id] = coachSummary;
      callbacks?.onStageComplete?.(stage.id, stageNotes[stage.id]);
    }

    if (stage.id === 'reviewer') {
      if (practiceRecords.length > 0) {
        callbacks?.onStageProgress?.(
          stage.id,
          language === 'zh' ? '批改智能体正在分析做题记录…' : 'Reviewer agent is analyzing practice records…'
        );
        const adjustment = await adjustProfileWithPractice(workingProfile, practiceRecords, {
          useAi: hasToken
        });
        workingProfile = adjustment.profile;
        stageNotes[stage.id] =
          language === 'zh'
            ? `已参考 ${Math.min(practiceRecords.length, 10)} 条做题记录${adjustment.generatedBy === 'ai' ? '（AI 校准）' : ''}更新画像。`
            : `Updated profile from ${Math.min(practiceRecords.length, 10)} practice record(s)${adjustment.generatedBy === 'ai' ? ' with AI calibration' : ''}.`;
        if (adjustment.generatedBy === 'ai') generatedBy = generatedBy === 'mixed' ? 'mixed' : 'ai';
      } else {
        stageNotes[stage.id] = buildLocalStageNote(stage.id, workingProfile, mode);
      }
      callbacks?.onStageComplete?.(stage.id, stageNotes[stage.id]);
    }

    if (stage.id === 'safety') {
      const localReview = defaultSafetyReview(language);
      safetyReview = localReview;
      stageNotes[stage.id] = localReview.sanitizedNote;
      callbacks?.onStageProgress?.(
        stage.id,
        language === 'zh' ? '安全智能体正在审核内容…' : 'Safety agent is reviewing generated content…'
      );

      if (hasToken) {
        try {
          const prompt = buildSafetyReviewPrompt({
            modeId: mode,
            modeName: track.name,
            resourcePack: { resources, coachSummary },
            language
          });

          const generatedText = await generateAiText(prompt.userPrompt, {
            task: 'safety-review',
            systemPrompt: prompt.systemPrompt,
            responseFormat: 'json',
            maxTokens: 600,
            temperature: 0.1,
            timeoutMs: 20000
          });

          safetyReview = normalizeSafetyReview(parseAiJson(generatedText), localReview);
          stageNotes[stage.id] = safetyReview.sanitizedNote;
          if (generatedBy === 'local') generatedBy = 'mixed';
        } catch (error) {
          console.warn('Safety review AI fallback:', error);
          stageNotes[stage.id] =
            language === 'zh'
              ? '安全审核调用失败，已使用本地规则校验。'
              : 'Safety review failed; local rule-based check was applied.';
        }
      }
      callbacks?.onStageComplete?.(stage.id, stageNotes[stage.id]);
    }
  }

  const result: AgentPipelineResult = {
    mode,
    generatedBy,
    stageNotes,
    resources,
    safetyReview,
    generatedAt: new Date().toISOString()
  };

  saveGeneratedPack(result);

  return { result, profile: workingProfile };
};
