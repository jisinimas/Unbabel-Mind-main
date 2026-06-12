import type { AppLanguage } from '@/utils/interfaceTranslations';

/** 自由写作题目在 localStorage 中的结构 */
export type FreeWritingPrompt = {
  title: string;
  content: string;
};

/**
 * 获取作文草稿 localStorage 键名。
 */
export const getWritingAnswersKey = (id: string, type: string) => `writing-answers-${id}-${type}`;

/**
 * 获取自由写作题目 localStorage 键名。
 */
export const getFreeWritingPromptKey = (id: string, type: string) => `writing-free-prompt-${id}-${type}`;

/**
 * 保存用户自定义写作题目。
 */
export const saveFreeWritingPrompt = (id: string, type: string, prompt: FreeWritingPrompt) => {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(getFreeWritingPromptKey(id, type), JSON.stringify(prompt));
};

/**
 * 读取用户自定义写作题目；不存在或解析失败时返回 null。
 */
export const loadFreeWritingPrompt = (id: string, type: string): FreeWritingPrompt | null => {
  if (typeof window === 'undefined') return null;
  const raw = window.localStorage.getItem(getFreeWritingPromptKey(id, type));
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as FreeWritingPrompt;
    if (!parsed.title?.trim() && !parsed.content?.trim()) return null;
    return {
      title: parsed.title?.trim() ?? '',
      content: parsed.content?.trim() ?? ''
    };
  } catch {
    return null;
  }
};

/**
 * 自由写作界面文案。
 */
export const getFreeWritingCopy = (language: AppLanguage) =>
  language === 'zh'
    ? {
        eyebrow: '自由写作',
        title: '自定义题目练习',
        description:
          '官方题库因版权未收录本题。你可以自行输入作文题目并完成写作，提交后由 AI 按雅思写作四项标准点评。',
        promptTitleLabel: '题目标题',
        promptTitlePlaceholder: '例如：Some people think universities should only offer academic subjects...',
        promptBodyLabel: '题目要求 / 背景说明',
        promptBodyPlaceholder: '粘贴或输入完整写作题目与要求，AI 将据此评估任务回应度。',
        submit: '提交并 AI 点评',
        submitting: '提交中…',
        backDashboard: '返回工作台',
        viewGuide: '查看题目导入指南',
        noticeTitle: '内容暂未收录',
        noticeBody:
          '因版权限制，本项目无法直接上传官方真题。你可以使用下方自由写作功能，或按指南自行导入题目。',
        emptyPrompt: '请先填写题目要求',
        emptyEssay: '请先完成作文再提交',
        wordCount: '词数',
        characters: '字符数',
        autoSave: '自动保存已开启',
        draftBoard: '写作区',
        minPromptHint: '题目说明至少 10 个字符，便于 AI 判断任务完成度。'
      }
    : {
        eyebrow: 'Free writing',
        title: 'Practice with your own prompt',
        description:
          'This official prompt is not bundled in the repo. Enter your own task, write your essay, and get AI feedback on IELTS Writing criteria.',
        promptTitleLabel: 'Prompt title',
        promptTitlePlaceholder: 'e.g. Some people think universities should only offer academic subjects...',
        promptBodyLabel: 'Task wording / requirements',
        promptBodyPlaceholder: 'Paste or type the full writing task so AI can judge task achievement.',
        submit: 'Submit for AI review',
        submitting: 'Submitting…',
        backDashboard: 'Back to dashboard',
        viewGuide: 'View quiz import guide',
        noticeTitle: 'Content not bundled',
        noticeBody:
          'For copyright reasons, official prompts are not uploaded here. Use free writing below, or follow the guide to import your own.',
        emptyPrompt: 'Please enter the writing task first',
        emptyEssay: 'Please write your essay before submitting',
        wordCount: 'Words',
        characters: 'Characters',
        autoSave: 'Auto-save on',
        draftBoard: 'Draft board',
        minPromptHint: 'Task wording should be at least 10 characters for meaningful AI review.'
      };

/**
 * 写作点评页文案。
 */
export const getWritingReviewCopy = (language: AppLanguage) =>
  language === 'zh'
    ? {
        loading: '加载中…',
        reviewEyebrow: '点评工作台',
        title: (type: string) => `写作阶段 ${type}`,
        freeBadge: '自由写作',
        words: '词数',
        finalScore: '综合分',
        stage: '阶段',
        focus: '关注点',
        focusReady: 'AI 深度点评',
        focusPending: '等待反馈',
        status: '状态',
        statusAnalyzing: '分析中…',
        statusReady: '点评完成',
        statusRetry: '可重试',
        promptTitle: '写作题目',
        essayTitle: '你的作文',
        feedbackTitle: 'AI 点评',
        loadingEssay: '加载作文中…',
        noEssay: '尚未提交作文',
        analyzing: '正在分析你的作文…',
        bandDetail: '雅思四项评分',
        taskAchievement: '任务回应',
        coherence: '连贯衔接',
        lexical: '词汇资源',
        grammar: '语法准确',
        average: '平均分',
        detailedFeedback: '详细反馈',
        aiByline: '由 English Atlas AI 生成',
        retry: '重新点评',
        noFeedback: '暂无点评',
        feedbackError: 'AI 点评失败，请重试。',
        noEssayError: '未找到本篇作文',
        loadEssayError: '作文加载失败',
        backDashboard: '返回工作台',
        nextExercise: '下一练习',
        stages: {
          1: '提纲检查',
          2: '主体反馈',
          3: '语言润色',
          4: '终稿评估'
        } as Record<number, string>
      }
    : {
        loading: 'Loading…',
        reviewEyebrow: 'Review cockpit',
        title: (type: string) => `Writing Task ${type}`,
        freeBadge: 'Free writing',
        words: 'Words',
        finalScore: 'Final score',
        stage: 'Stage',
        focus: 'Focus',
        focusReady: 'Deep AI critique',
        focusPending: 'Awaiting feedback',
        status: 'Status',
        statusAnalyzing: 'Analyzing…',
        statusReady: 'Feedback ready',
        statusRetry: 'Tap retry',
        promptTitle: 'Writing prompt',
        essayTitle: 'Your essay',
        feedbackTitle: 'AI feedback',
        loadingEssay: 'Loading essay…',
        noEssay: 'No essay submitted for this task',
        analyzing: 'Analyzing your essay…',
        bandDetail: 'IELTS band detail',
        taskAchievement: 'Task Achievement',
        coherence: 'Coherence & Cohesion',
        lexical: 'Lexical Resource',
        grammar: 'Grammar Range & Accuracy',
        average: 'Average',
        detailedFeedback: 'Detailed feedback',
        aiByline: 'Generated by English Atlas AI',
        retry: 'Retry',
        noFeedback: 'No feedback available',
        feedbackError: 'Failed to get AI feedback. Please try again.',
        noEssayError: 'No essay found for this task',
        loadEssayError: 'Failed to load essay',
        backDashboard: 'Back to dashboard',
        nextExercise: 'Next exercise',
        stages: {
          1: 'Outline audit',
          2: 'Body feedback',
          3: 'Style polish',
          4: 'Final verdict'
        } as Record<number, string>
      };
