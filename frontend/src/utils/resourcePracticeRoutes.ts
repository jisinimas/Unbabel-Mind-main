import type { ExamModeId } from '@/types/learning';

export type PracticeRoute = {
  href: string;
  labelZh: string;
  labelEn: string;
  ready: boolean;
};

const ready = (href: string, labelZh: string, labelEn: string): PracticeRoute => ({
  href,
  labelZh,
  labelEn,
  ready: true
});

const placeholder = (href: string, labelZh: string, labelEn: string): PracticeRoute => ({
  href,
  labelZh,
  labelEn,
  ready: false
});

/**
 * 构建功能占位页 URL（尚未实现的模块）。
 */
export const buildFeaturePlaceholderHref = (mode: ExamModeId, resourceId: string) =>
  `/feature/${encodeURIComponent(resourceId)}?mode=${mode}`;

const vocabularyReviewHref = (mode: ExamModeId) => `/vocabulary/review?mode=${mode}`;
const mistakeNotebookHref = (mode: ExamModeId) => `/dashboard/mistakes?mode=${mode}`;

const practiceRouteTable: Record<ExamModeId, Partial<Record<string, PracticeRoute>>> = {
  cet4: {
    vocabulary: ready(vocabularyReviewHref('cet4'), '进入四级词汇卡组', 'Open CET-4 vocabulary deck'),
    reading: ready('/reading/40/1', '进入四级阅读练习', 'Open CET-4 reading practice'),
    listening: ready('/listening/30/1', '进入听力练习', 'Open listening practice'),
    writing: ready('/writing/30/1', '进入写作练习', 'Open writing practice'),
    translation: ready('/writing/40/2', '进入四级翻译练习', 'Open CET-4 translation practice'),
    quiz: ready(mistakeNotebookHref('cet4'), '查看四级错题集', 'Open CET-4 mistake notebook'),
    cloze: ready('/reading/40/1', '进入完形练习', 'Open cloze practice')
  },
  cet6: {
    vocabulary: ready(vocabularyReviewHref('cet6'), '进入六级词汇卡组', 'Open CET-6 vocabulary deck'),
    reading: ready('/reading/41/1', '进入六级阅读练习', 'Open CET-6 reading practice'),
    listening: ready('/listening/30/1', '进入听力练习', 'Open listening practice'),
    writing: ready('/writing/30/1', '进入写作练习', 'Open writing practice'),
    translation: ready('/writing/41/2', '进入六级翻译练习', 'Open CET-6 translation practice'),
    quiz: ready(mistakeNotebookHref('cet6'), '查看六级错题集', 'Open CET-6 mistake notebook'),
    cloze: ready('/reading/41/1', '进入完形练习', 'Open cloze practice')
  },
  postgrad: {
    vocabulary: ready(vocabularyReviewHref('postgrad'), '进入考研词汇卡组', 'Open postgraduate vocabulary deck'),
    reading: ready('/reading/30/1', '进入阅读精读', 'Open reading practice'),
    writing: ready('/writing/30/1', '进入写作练习', 'Open writing practice'),
    translation: ready('/writing/30/1', '进入翻译训练', 'Open translation practice'),
    quiz: ready(mistakeNotebookHref('postgrad'), '查看考研错题集', 'Open postgraduate mistake notebook'),
    mock: ready(mistakeNotebookHref('postgrad'), '查看考研错题集', 'Open postgraduate mistake notebook'),
    'new-format': ready('/reading/30/1', '进入新题型练习', 'Open new-format practice'),
    cloze: ready('/reading/30/1', '进入完形练习', 'Open cloze practice')
  },
  ielts: {
    vocabulary: ready(vocabularyReviewHref('ielts'), '进入雅思词汇卡组', 'Open IELTS vocabulary deck'),
    reading: ready('/ielts/reading-guide', '进入雅思阅读导引', 'Open IELTS reading guide'),
    listening: ready('/ielts/listening-breakdown', '进入听力拆解', 'Open listening breakdown'),
    writing: ready('/writing/30/1', '进入写作练习', 'Open writing practice'),
    speaking: ready('/speaking/coach?mode=ielts', '进入 AI 口语陪练', 'Open AI speaking coach'),
    quiz: ready(mistakeNotebookHref('ielts'), '查看雅思错题集', 'Open IELTS mistake notebook')
  },
  toefl: {
    vocabulary: ready(vocabularyReviewHref('toefl'), '进入托福词汇卡组', 'Open TOEFL vocabulary deck'),
    reading: ready('/reading/30/1', '进入阅读练习', 'Open reading practice'),
    listening: ready('/listening/30/1', '进入听力练习', 'Open listening practice'),
    writing: ready('/writing/30/1', '进入综合写作', 'Open integrated writing'),
    speaking: ready('/speaking/coach?mode=toefl', '进入 AI 口语陪练', 'Open AI speaking coach'),
    quiz: ready(mistakeNotebookHref('toefl'), '查看托福错题集', 'Open TOEFL mistake notebook')
  }
};

const defaultResourceByMode: Record<ExamModeId, string> = {
  cet4: 'reading',
  cet6: 'reading',
  postgrad: 'reading',
  ielts: 'reading',
  toefl: 'reading'
};

/**
 * 解析练习路由，保证始终返回可跳转地址。
 */
export const resolvePracticeRoute = (mode: ExamModeId, resourceId: string): PracticeRoute => {
  const direct = practiceRouteTable[mode]?.[resourceId];
  if (direct) return direct;

  const fallbackId = defaultResourceByMode[mode];
  const fallback = practiceRouteTable[mode]?.[fallbackId];
  if (fallback) return fallback;

  return placeholder(
    buildFeaturePlaceholderHref(mode, resourceId),
    '查看功能占位页',
    'Open placeholder page'
  );
};

/**
 * @deprecated 请优先使用 {@link resolvePracticeRoute}，该方法保证非空。
 */
export const getResourcePracticeRoute = (mode: ExamModeId, resourceId: string): PracticeRoute | null =>
  practiceRouteTable[mode]?.[resourceId] ?? null;

const sectionToResource: Record<string, string> = {
  reading: 'reading',
  listening: 'listening',
  writing: 'writing',
  speaking: 'speaking',
  vocabulary: 'vocabulary',
  grammar: 'vocabulary',
  translation: 'translation',
  quiz: 'quiz',
  mock: 'mock',
  cloze: 'cloze',
  'new-format': 'new-format'
};

/**
 * 根据题库题型映射练习页，始终返回可跳转路由。
 */
export const getQuestionBankPracticeRoute = (mode: ExamModeId, section: string): PracticeRoute =>
  resolvePracticeRoute(mode, sectionToResource[section] ?? section);

/**
 * 收集当前模式下 Dashboard 应预取的链接，加快点击后跳转。
 */
export const collectDashboardPrefetchHrefs = (
  mode: ExamModeId,
  resourceIds: string[],
  bankSections: string[]
) => {
  const hrefs = new Set<string>([
    `/dashboard/diagnostic?mode=${mode}`,
    `/dashboard/portrait?mode=${mode}`,
    `/dashboard/agents?mode=${mode}`,
    `/dashboard/learning-path?mode=${mode}`,
    `/dashboard/mistakes?mode=${mode}`,
    '/profile',
    '/dashboard/settings?section=target'
  ]);

  resourceIds.forEach(id => hrefs.add(resolvePracticeRoute(mode, id).href));
  if (mode === 'cet4' || mode === 'cet6' || mode === 'postgrad' || mode === 'ielts' || mode === 'toefl') {
    hrefs.add(vocabularyReviewHref(mode));
    hrefs.add(`/vocabulary/collection?mode=${mode}`);
  }
  bankSections.forEach(section => hrefs.add(getQuestionBankPracticeRoute(mode, section).href));

  return [...hrefs];
};
