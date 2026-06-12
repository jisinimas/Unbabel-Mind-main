import type { AppLanguage } from '@/utils/interfaceTranslations';

/**
 * Dashboard 页面静态文案。
 */
export const getDashboardCopy = (language: AppLanguage) =>
  language === 'zh'
    ? {
        pageTitle: 'English Atlas · 学习工作台',
        eyebrow: '学习工作台',
        title: '个性化英语学习工作台',
        profile: '画像',
        logout: '退出登录',
        learningPilot: '学习者',
        target: '目标',
        rhythm: '节奏',
        strongest: '最强项',
        sectionTargets: (count: number) => `${count} 项分目标`,
        sectionTargetsEn: (count: number) => `${count} section targets`,
        weeklyMinutes: (minutes: number, extraCount: number, examLabel: string) =>
          `每周 ${minutes} 分钟 · ${extraCount} 项加练${examLabel}`,
        generatedResources: '生成资源',
        generatedResourcesHint:
          '这些资源卡片会根据当前考试模式和画像状态生成，因此学习者设置变化后，内容会立即重组。',
        coachAgent: '辅导智能体',
        resourceDetail: '资源详情',
        safetyChecked: '已审核',
        safetyReview: '待复核',
        citationsNeeded: '需引用来源：',
        questionBankEyebrow: '内置题库',
        questionBankTitle: '题库接入预览',
        questionBankEmpty: '当前轨道还没有题库样例，可以按 JSON schema 导入自建题目。',
        settingsAria: '目标与节奏设置'
      }
    : {
        pageTitle: 'English Atlas · Learning studio',
        eyebrow: 'Learning studio',
        title: 'Personalized English workspace',
        profile: 'Profile',
        logout: 'Logout',
        learningPilot: 'Learning pilot',
        target: 'Target',
        rhythm: 'Rhythm',
        strongest: 'Strongest',
        sectionTargets: (count: number) => `${count} section targets`,
        sectionTargetsEn: (count: number) => `${count} section targets`,
        weeklyMinutes: (minutes: number, extraCount: number, examLabel: string) =>
          `${minutes} min/week · ${extraCount} extra drills${examLabel}`,
        generatedResources: 'Generated resources',
        generatedResourcesHint:
          'These resource cards are generated from the current mode and profile state, so changing the learner setup immediately reshapes the content.',
        coachAgent: 'Coach agent',
        resourceDetail: 'Resource detail',
        safetyChecked: 'Checked',
        safetyReview: 'Review needed',
        citationsNeeded: 'Citations needed: ',
        questionBankEyebrow: 'Built-in question bank',
        questionBankTitle: 'Question bank preview',
        questionBankEmpty:
          'This track has no sample question bank yet. You can import self-built questions with the JSON schema.',
        settingsAria: 'Target and rhythm settings'
      };
