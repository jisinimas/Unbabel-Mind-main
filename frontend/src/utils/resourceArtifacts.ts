import {
  getResourceTypesForMode,
  getSortedLearningDimensions,
  getTrackByMode,
  trackBlueprints
} from '@/data/englishLearning';
import type { GeneratedResourceArtifact } from '@/types/agentPipeline';
import type { ExamModeId, LearningProfile } from '@/types/learning';

/**
 * 本地规则生成单个资源预览（无 LLM 时的 Fallback）。
 */
export const buildFallbackResourceArtifact = (
  resourceId: string,
  profile: LearningProfile,
  mode: ExamModeId
): GeneratedResourceArtifact => {
  const blueprint = trackBlueprints[mode];
  const trackName = getTrackByMode(mode).name;
  const sortedDimensions = getSortedLearningDimensions(mode, profile.dimensions);
  const weakest = sortedDimensions[0]?.label ?? '当前短板';
  const nextWeakest = sortedDimensions[1]?.label ?? weakest;
  const preference = profile.learningPreferences[0] ?? '示例驱动';

  switch (resourceId) {
    case 'vocabulary':
      return {
        id: 'vocabulary',
        title: '词汇卡组预览',
        modality: 'Flashcards + example bank',
        safetyNote: '例句只使用通用校园与考试场景，不编造真实政策或报名信息。',
        sections: [
          { title: '高频词块', items: ['address the issue', 'a growing awareness of', 'play a vital role in'] },
          {
            title: '个性化处理',
            items: [`围绕 ${weakest} 补同义替换`, `按 ${preference} 生成例句`, '每组 8 个词块配 1 道微练习']
          }
        ]
      };
    case 'reading':
      return {
        id: 'reading',
        title: '阅读精讲预览',
        modality: 'Annotated passage + mind map',
        safetyNote: '文章材料标记为系统生成样例，正式题库需补来源或自建授权材料。',
        sections: [
          { title: '段落拆解', items: ['主题句定位', '转折词标注', '长难句主干提取'] },
          {
            title: '思维导图节点',
            items: [`中心主题：${blueprint.previewBullets[0]}`, '一级节点：观点、证据、反例', `回炉点：${nextWeakest}`]
          }
        ]
      };
    case 'listening':
      return {
        id: 'listening',
        title: '听力拆解预览',
        modality: 'Transcript + keyword timeline',
        safetyNote: '听力脚本采用自建文本，避免直接使用未授权真题音频。',
        sections: [
          { title: '时间轴', items: ['00:12 主题出现', '00:31 数字与年份', '00:48 转折信号 but / however'] },
          {
            title: '训练任务',
            items: [`先听关键词：${blueprint.previewBullets[2]}`, '再做 3 句听写', `最后复盘 ${profile.weaknesses[0] ?? weakest}`]
          }
        ]
      };
    case 'translation':
      return {
        id: 'translation',
        title: '翻译训练预览',
        modality: 'Sentence parsing + polished translation',
        safetyNote: '翻译材料标记为系统生成或自建样例，正式题库需标明来源。',
        sections: [
          { title: '拆句路径', items: ['先找主干谓语', '再标注从句和插入成分', '最后调整中文语序'] },
          {
            title: '输出任务',
            items: [`围绕 ${weakest} 做句法复盘`, '给出直译、意译和最终润色版', `加入 ${preference} 的示例说明`]
          }
        ]
      };
    case 'writing':
      return {
        id: 'writing',
        title: '写作模板预览',
        modality: 'Outline + rubric feedback',
        safetyNote: '评分反馈以练习建议呈现，不伪装成官方成绩。',
        sections: [
          {
            title: '段落框架',
            items: ['背景句：改写题目核心概念', '观点句：给出明确立场', '论证句：原因 + 例子 + 结果']
          },
          {
            title: '替换表达',
            items: ['important -> essential / significant', 'many people -> a growing number of learners', `重点补：${weakest}`]
          }
        ]
      };
    case 'speaking':
      return {
        id: 'speaking',
        title: '口语训练预览',
        modality: 'Role-play script + pronunciation notes',
        safetyNote: '口语反馈聚焦表达和结构，不输出身份、健康等敏感推断。',
        sections: [
          {
            title: '回答脚本',
            items: [blueprint.samplePrompt, 'Point: 先给直接回答', 'Example: 用校园学习经历展开']
          },
          {
            title: '流利度提醒',
            items: ['每句控制在 8-14 个词', '用 because / for example / as a result 串联', `回炉维度：${nextWeakest}`]
          }
        ]
      };
    default:
      return {
        id: resourceId,
        title: mode === 'postgrad' ? '考研错题集预览' : '错题集预览',
        modality: 'Wrong-answer notebook + AI review',
        safetyNote: '错题分析只基于本地做题记录，不编造未记录的题目内容或官方评分。',
        sections: [
          {
            title: `${trackName} 错题归档`,
            items:
              mode === 'postgrad'
                ? ['阅读定位错题', '新题型逻辑错题', '翻译表达错题']
                : ['阅读定位错题', '听力关键词错题', '写作/翻译表达错题']
          },
          {
            title: 'AI 复盘动作',
            items: [`优先错因：${weakest}`, `复习节奏：${profile.studyPace}`, '按最近错题生成下一轮回炉建议']
          }
        ]
      };
  }
};

/**
 * 为当前考试轨道生成完整本地 Fallback 资源包。
 */
export const buildFallbackResourcePack = (profile: LearningProfile, mode: ExamModeId): GeneratedResourceArtifact[] =>
  getResourceTypesForMode(mode).map(resource => buildFallbackResourceArtifact(resource.id, profile, mode));

/**
 * 构建各智能体阶段的本地说明文案。
 */
export const buildLocalStageNote = (stageId: string, profile: LearningProfile, mode: ExamModeId) => {
  const blueprint = trackBlueprints[mode];
  const sortedDimensions = getSortedLearningDimensions(mode, profile.dimensions);
  const weakest = sortedDimensions[0]?.label ?? '当前短板';
  const secondWeakest = sortedDimensions[1]?.label ?? weakest;

  switch (stageId) {
    case 'diagnostic':
      return `画像已抽取：${profile.currentLevel}。优先补齐 ${weakest} 和 ${secondWeakest}。`;
    case 'planner':
      return `学习路径已按 ${blueprint.pathTitle} 拆开，今天先从 ${blueprint.pathSteps[0]?.title ?? '第一步'} 开始。`;
    case 'generator':
      return `已按画像拼装 ${getResourceTypesForMode(mode).length} 类学习资源。`;
    case 'coach':
      return `即时辅导优先围绕 ${profile.weaknesses[0] ?? weakest} 展开，避免只看答案不看原因。`;
    case 'reviewer':
      return `复盘盯住 ${weakest} 的变化，并把错题和完成度写回下次路径。`;
    case 'safety':
      return '内容校验完成，当前资源包保持在可展示、可教学的安全范围内。';
    default:
      return '流程已完成。';
  }
};
