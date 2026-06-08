import type { ExamModeId } from '@/types/learning';

type PracticeRoute = {
  href: string;
  labelZh: string;
  labelEn: string;
};

const practiceRouteTable: Record<ExamModeId, Partial<Record<string, PracticeRoute>>> = {
  cet4: {
    reading: { href: '/reading/30/1', labelZh: '进入阅读练习', labelEn: 'Open reading practice' },
    listening: { href: '/listening/30/1', labelZh: '进入听力练习', labelEn: 'Open listening practice' },
    writing: { href: '/writing/30/1', labelZh: '进入写作练习', labelEn: 'Open writing practice' },
    quiz: { href: '/reading/30/1', labelZh: '进入模拟练习', labelEn: 'Open mock practice' }
  },
  cet6: {
    reading: { href: '/reading/30/1', labelZh: '进入阅读练习', labelEn: 'Open reading practice' },
    listening: { href: '/listening/30/1', labelZh: '进入听力练习', labelEn: 'Open listening practice' },
    writing: { href: '/writing/30/1', labelZh: '进入写作练习', labelEn: 'Open writing practice' },
    quiz: { href: '/reading/30/1', labelZh: '进入模拟练习', labelEn: 'Open mock practice' }
  },
  postgrad: {
    reading: { href: '/reading/30/1', labelZh: '进入阅读精读', labelEn: 'Open reading practice' },
    writing: { href: '/writing/30/1', labelZh: '进入写作练习', labelEn: 'Open writing practice' },
    quiz: { href: '/reading/30/1', labelZh: '进入新题型练习', labelEn: 'Open logic practice' },
    mock: { href: '/reading/30/1', labelZh: '进入模拟题', labelEn: 'Open mock test' }
  },
  ielts: {
    reading: { href: '/ielts/reading-guide', labelZh: '进入雅思阅读导引', labelEn: 'Open IELTS reading guide' },
    listening: { href: '/ielts/listening-breakdown', labelZh: '进入听力拆解', labelEn: 'Open listening breakdown' },
    writing: { href: '/writing/30/1', labelZh: '进入写作练习', labelEn: 'Open writing practice' },
    speaking: { href: '/speaking/30/1', labelZh: '进入口语练习', labelEn: 'Open speaking practice' },
    quiz: { href: '/ielts/reading-guide', labelZh: '进入阶段测试', labelEn: 'Open stage quiz' }
  },
  toefl: {
    reading: { href: '/reading/30/1', labelZh: '进入阅读练习', labelEn: 'Open reading practice' },
    listening: { href: '/listening/30/1', labelZh: '进入听力练习', labelEn: 'Open listening practice' },
    writing: { href: '/writing/30/1', labelZh: '进入综合写作', labelEn: 'Open integrated writing' },
    speaking: { href: '/speaking/30/1', labelZh: '进入口语练习', labelEn: 'Open speaking practice' },
    quiz: { href: '/reading/30/1', labelZh: '进入模拟练习', labelEn: 'Open mock practice' }
  }
};

/**
 * 获取资源类型对应的已有练习页路由；无可用页面时返回 null。
 */
export const getResourcePracticeRoute = (mode: ExamModeId, resourceId: string): PracticeRoute | null =>
  practiceRouteTable[mode]?.[resourceId] ?? null;

/**
 * 根据题库题型映射到已有练习页（用于工作台题库预览卡片）。
 */
export const getQuestionBankPracticeRoute = (mode: ExamModeId, section: string): PracticeRoute | null => {
  const sectionToResource: Record<string, string> = {
    reading: 'reading',
    listening: 'listening',
    writing: 'writing',
    speaking: 'speaking',
    vocabulary: 'vocabulary',
    grammar: 'vocabulary',
    quiz: 'quiz',
    mock: 'mock'
  };

  const resourceId = sectionToResource[section];
  return resourceId ? getResourcePracticeRoute(mode, resourceId) : null;
};
