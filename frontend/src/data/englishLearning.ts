import type {
  AgentStage,
  ExamModeId,
  ExamTrack,
  LearningBehaviorSignals,
  LearningDimensions,
  LearningProfile,
  LearningTargetSettings,
  ResourceType,
  TrackBlueprint
} from '@/types/learning';

export const examModeIds: ExamModeId[] = ['cet4', 'cet6', 'postgrad', 'ielts', 'toefl'];

export const normalizeExamMode = (mode?: string): ExamModeId => {
  if (mode === 'cet46') return 'cet4';
  return examModeIds.includes(mode as ExamModeId) ? (mode as ExamModeId) : 'cet4';
};

export const examTracks: ExamTrack[] = [
  {
    id: 'cet4',
    name: 'CET-4',
    subtitle: '大学英语四级的词汇、听力、阅读、写作和翻译提分',
    audience: '适合本科阶段准备四级达标或稳步提分的学生',
    goal: '8 周把四级基础、速度和题感拉到可冲刺状态',
    focus: ['高频词汇', '长难句拆解', '听力关键词', '写作模板', '翻译表达'],
    challenges: ['词汇记忆分散', '听力跟不上语速', '写作展开不足'],
    accent: 'from-emerald-500 to-teal-400',
    chip: '四级'
  },
  {
    id: 'cet6',
    name: 'CET-6',
    subtitle: '大学英语六级的高阶词汇、篇章理解和综合输出冲刺',
    audience: '适合已经通过四级、准备六级高分突破的学生',
    goal: '8 周把六级语篇、听力和写译输出拉到稳定水平',
    focus: ['高阶词汇', '篇章定位', '讲座听力', '议论文写作', '翻译升级'],
    challenges: ['语篇信息密度高', '听力细节遗漏', '写译表达不够高级'],
    accent: 'from-indigo-500 to-sky-400',
    chip: '六级'
  },
  {
    id: 'postgrad',
    name: '考研英语',
    subtitle: '面向考研英语一/英语二的阅读、翻译、写作和新题型强化',
    audience: '适合准备研究生入学考试英语科目的学生',
    goal: '12 周建立阅读精读、作文模板和真题复盘节奏',
    focus: ['真题词汇', '阅读精读', '新题型逻辑', '翻译拆句', '大小作文'],
    challenges: ['阅读篇幅长', '长难句密度高', '写作素材不足'],
    accent: 'from-rose-500 to-pink-400',
    chip: '考研'
  },
  {
    id: 'ielts',
    name: 'IELTS',
    subtitle: '面向雅思学术阅读、听力定位和写作评分标准',
    audience: '适合准备留学申请与学术交流的学生',
    goal: '围绕 band descriptor 做针对性提分',
    focus: ['学术词汇', '题型策略', '写作任务回应', '口语流利度', '听力定位'],
    challenges: ['题型跨度大', '作文逻辑链不稳', '口语表达单薄'],
    accent: 'from-sky-500 to-cyan-400',
    chip: 'IELTS'
  },
  {
    id: 'toefl',
    name: 'TOEFL',
    subtitle: '聚焦托福综合写作、听读整合与课堂语境',
    audience: '适合需要学术英语输出与输入同步提升的学生',
    goal: '建立笔记、整合和学术表达的稳定套路',
    focus: ['学术笔记', '听读整合', '综合写作', '口语组织', '学术语块'],
    challenges: ['信息整合慢', '笔记不成体系', '输出组织吃力'],
    accent: 'from-amber-500 to-orange-400',
    chip: 'TOEFL'
  }
];

export const examSkillAvailability: Record<ExamModeId, { listening: boolean; speaking: boolean; translation: boolean }> = {
  cet4: { listening: true, speaking: false, translation: true },
  cet6: { listening: true, speaking: false, translation: true },
  postgrad: { listening: false, speaking: false, translation: true },
  ielts: { listening: true, speaking: true, translation: false },
  toefl: { listening: true, speaking: true, translation: false }
};

export const getExamSkillAvailability = (mode: ExamModeId) => examSkillAvailability[mode];

export const getTrackByMode = (mode: ExamModeId) =>
  examTracks.find(item => item.id === mode) ?? examTracks[0];

export const agentStages: AgentStage[] = [
  {
    id: 'diagnostic',
    title: '诊断智能体',
    role: '画像抽取',
    description: '从对话和学习偏好中抽取六维画像，识别当前短板与优势。',
    output: '知识基础、词汇深度、阅读速度、听力/逻辑处理、写作结构、表达流畅度',
    accent: 'border-emerald-400/30 bg-emerald-500/10 text-emerald-50'
  },
  {
    id: 'planner',
    title: '规划智能体',
    role: '路径拆分',
    description: '把学习目标拆成 7 日、14 日和 30 日的可执行路径。',
    output: '阶段任务、复盘节奏、错题回炉点',
    accent: 'border-sky-400/30 bg-sky-500/10 text-sky-50'
  },
  {
    id: 'generator',
    title: '资源智能体',
    role: '内容生成',
    description: '输出讲解文档、题库、词卡、写作模板和写译/口语素材。',
    output: '五类以上多模态资源包',
    accent: 'border-amber-400/30 bg-amber-500/10 text-amber-50'
  },
  {
    id: 'coach',
    title: '辅导智能体',
    role: '即时答疑',
    description: '围绕错题、作文和表达练习给出即时文字解释与练习建议。',
    output: '针对性解答与二次练习任务',
    accent: 'border-violet-400/30 bg-violet-500/10 text-violet-50'
  },
  {
    id: 'reviewer',
    title: '批改智能体',
    role: '效果评估',
    description: '根据答题情况和资源使用痕迹生成学习效果报告。',
    output: '正确率、薄弱项、复习建议',
    accent: 'border-cyan-400/30 bg-cyan-500/10 text-cyan-50'
  },
  {
    id: 'safety',
    title: '安全智能体',
    role: '内容审核',
    description: '过滤事实性错误、敏感内容和明显幻觉，保障可展示性。',
    output: '安全校验标记与风险提醒',
    accent: 'border-slate-300/20 bg-slate-800/60 text-slate-100'
  }
];

export const resourceTypes: ResourceType[] = [
  {
    id: 'vocabulary',
    title: '词汇卡组',
    description: '高频词、词根词缀、同义替换和例句。',
    badge: 'Lexis',
    accent: 'bg-emerald-50 text-emerald-700 border-emerald-200'
  },
  {
    id: 'reading',
    title: '阅读精讲',
    description: '长难句、段落逻辑、题型定位和错因分析。',
    badge: 'Reading',
    accent: 'bg-sky-50 text-sky-700 border-sky-200'
  },
  {
    id: 'listening',
    title: '听力拆解',
    description: '听写片段、关键词标注、场景词和复盘脚本。',
    badge: 'Listening',
    accent: 'bg-amber-50 text-amber-700 border-amber-200'
  },
  {
    id: 'writing',
    title: '写作模板',
    description: '开头、主体、衔接句和高分表达替换。',
    badge: 'Writing',
    accent: 'bg-violet-50 text-violet-700 border-violet-200'
  },
  {
    id: 'speaking',
    title: '口语训练',
    description: '问答脚本、观点展开、发音提醒和替代表达。',
    badge: 'Speaking',
    accent: 'bg-cyan-50 text-cyan-700 border-cyan-200'
  },
  {
    id: 'translation',
    title: '翻译训练',
    description: '拆句、语序调整、关键词和译文润色。',
    badge: 'Translate',
    accent: 'bg-rose-50 text-rose-700 border-rose-200'
  },
  {
    id: 'quiz',
    title: '模拟题包',
    description: '按当前画像自动拼装的阶段测试与错题回炉。',
    badge: 'Practice',
    accent: 'bg-slate-100 text-slate-700 border-slate-200'
  },
  {
    id: 'mock',
    title: '模拟题包',
    description: '阶段测试、错题标签和复盘任务。',
    badge: 'Mock',
    accent: 'bg-slate-100 text-slate-700 border-slate-200'
  }
];

const resourceOrderByMode: Record<ExamModeId, string[]> = {
  cet4: ['vocabulary', 'reading', 'listening', 'writing', 'translation', 'quiz'],
  cet6: ['vocabulary', 'reading', 'listening', 'writing', 'translation', 'quiz'],
  postgrad: ['vocabulary', 'reading', 'quiz', 'translation', 'writing', 'mock'],
  ielts: ['vocabulary', 'reading', 'listening', 'writing', 'speaking', 'quiz'],
  toefl: ['vocabulary', 'reading', 'listening', 'writing', 'speaking', 'quiz']
};

type ExamSkillAvailability = (typeof examSkillAvailability)[ExamModeId];

const skillByItemId: Record<string, keyof ExamSkillAvailability> = {
  listening: 'listening',
  'listening-shadow': 'listening',
  'misses-listening-details': 'listening',
  speaking: 'speaking',
  'speaking-drill': 'speaking',
  'speaking-pauses': 'speaking',
  translation: 'translation'
};

const isItemAvailableForMode = (itemId: string, mode: ExamModeId) => {
  const skill = skillByItemId[itemId];
  return skill ? getExamSkillAvailability(mode)[skill] : true;
};

export const getResourceTypesForMode = (mode: ExamModeId) => {
  const resourceById = new Map(resourceTypes.map(resource => [resource.id, resource]));

  return resourceOrderByMode[mode]
    .map(resourceId => resourceById.get(resourceId))
    .filter((resource): resource is ResourceType => Boolean(resource && isItemAvailableForMode(resource.id, mode)));
};

export const trackBlueprints: Record<ExamModeId, TrackBlueprint> = {
  cet4: {
    headline: 'CET-4 四级提分工作台',
    summary: '围绕四级高频词、听力速记、阅读定位和写作模板，做一条能滚动复习的提分路径。',
    previewTitle: '本周资源预览',
    previewBullets: ['四级阅读段落拆解', '高频词组卡片', '听力关键词复盘', '作文开头模板', '翻译句式清单'],
    pathTitle: '7 日路径',
    pathSteps: [
      { title: 'Day 1 画像诊断', detail: '抽取词汇、语法和题型薄弱项。', time: '20 min' },
      { title: 'Day 2 词汇卡组', detail: '补齐高频词和固定搭配。', time: '30 min' },
      { title: 'Day 3 阅读精讲', detail: '拆长句、找定位词、练错因分析。', time: '35 min' },
      { title: 'Day 4 听力冲刺', detail: '听写关键词并做场景词回炉。', time: '25 min' },
      { title: 'Day 5 写作模板', detail: '积累开头、过渡和结尾句。', time: '30 min' }
    ],
    samplePrompt: '四级作文写作时，如何把“环保”主题写得更自然并避免中式表达？',
    resourceLead: '重点把题型知识与英语输出习惯连接起来，先稳基础，再提速度。'
  },
  cet6: {
    headline: 'CET-6 六级冲刺工作台',
    summary: '围绕六级高阶词汇、篇章阅读、讲座听力和写译升级，构建更偏高分突破的复习路径。',
    previewTitle: '本周资源预览',
    previewBullets: ['六级篇章结构拆解', '高阶同义替换卡', '讲座听力线索复盘', '议论文论证模板', '翻译升级清单'],
    pathTitle: '7 日路径',
    pathSteps: [
      { title: 'Day 1 六级画像诊断', detail: '识别高阶词汇、语篇和听力短板。', time: '20 min' },
      { title: 'Day 2 高阶词汇', detail: '补齐学术词块和同义替换。', time: '35 min' },
      { title: 'Day 3 篇章阅读', detail: '练结构定位、观点识别和推断题。', time: '35 min' },
      { title: 'Day 4 讲座听力', detail: '复盘转折、例证和态度线索。', time: '30 min' },
      { title: 'Day 5 写译升级', detail: '升级论证句和翻译表达。', time: '35 min' }
    ],
    samplePrompt: '六级作文如何把“科技与学习效率”写得更有层次，并避免空泛论证？',
    resourceLead: '重点把语篇理解和高级表达连接起来，从“做对题”走向“稳定高分”。'
  },
  postgrad: {
    headline: '考研英语真题强化工作台',
    summary: '围绕考研英语真题词汇、长难句精读、新题型逻辑、翻译拆句和大小作文，建立可复盘的备考路径。',
    previewTitle: '本周资源预览',
    previewBullets: ['真题阅读长难句拆解', '考研核心词汇卡', '新题型逻辑线索', '翻译拆句训练', '大小作文素材库'],
    pathTitle: '7 日路径',
    pathSteps: [
      { title: 'Day 1 考研画像诊断', detail: '识别词汇、长难句、阅读定位和写作素材短板。', time: '25 min' },
      { title: 'Day 2 真题词汇', detail: '补齐熟词僻义、词组搭配和高频同义替换。', time: '35 min' },
      { title: 'Day 3 阅读精读', detail: '拆解长难句、段落主旨和题干定位。', time: '45 min' },
      { title: 'Day 4 新题型与翻译', detail: '训练段落衔接、排序逻辑和汉译表达。', time: '35 min' },
      { title: 'Day 5 写作输出', detail: '搭建小作文格式和大作文论证素材。', time: '40 min' }
    ],
    samplePrompt: '考研英语大作文如何围绕“坚持与成长”写出清晰论证，并避免模板痕迹过重？',
    resourceLead: '重点把真题复盘、长难句处理和写作素材连接起来，让每次练习都能沉淀到下一轮。'
  },
  ielts: {
    headline: 'IELTS 学术英语工作台',
    summary: '围绕 band descriptor、学术阅读、口语组织和 Task 写作逻辑，构建可持续提分路径。',
    previewTitle: '本周资源预览',
    previewBullets: ['学术阅读段落图解', '同义替换词卡', '口语 Part 2 讲稿', 'Task 2 评分反馈', '听力定位训练'],
    pathTitle: '7 日路径',
    pathSteps: [
      { title: 'Day 1 画像诊断', detail: '定位 band 分项短板。', time: '20 min' },
      { title: 'Day 2 阅读策略', detail: '练定位、同义替换和判断题。', time: '35 min' },
      { title: 'Day 3 听力定位', detail: '听关键词、数字和转折。', time: '30 min' },
      { title: 'Day 4 写作框架', detail: '先搭逻辑，再扩展论据。', time: '35 min' },
      { title: 'Day 5 口语输出', detail: '以结构化回答提升流利度。', time: '25 min' }
    ],
    samplePrompt: 'Describe a place that helped you focus during exam preparation, and explain why it worked.',
    resourceLead: '把考试要求拆成可练习的语言动作，减少“知道但说不出来”的问题。'
  },
  toefl: {
    headline: 'TOEFL 学术整合工作台',
    summary: '围绕听读整合、笔记效率、综合写作和课堂语境，形成学术英语输出习惯。',
    previewTitle: '本周资源预览',
    previewBullets: ['听读整合笔记', '综合写作框架', '口语答题脚本', '学术词块', '段落逻辑卡片'],
    pathTitle: '7 日路径',
    pathSteps: [
      { title: 'Day 1 画像诊断', detail: '识别笔记、整合和输出短板。', time: '20 min' },
      { title: 'Day 2 听读整合', detail: '练信息筛选和笔记压缩。', time: '35 min' },
      { title: 'Day 3 综合写作', detail: '建立输入-整合-输出链路。', time: '35 min' },
      { title: 'Day 4 口语结构', detail: '用模板组织观点和例证。', time: '25 min' },
      { title: 'Day 5 复盘测试', detail: '错题和模板回炉再练。', time: '30 min' }
    ],
    samplePrompt: 'How do you structure notes during a lecture-style listening task to make integrated writing easier?',
    resourceLead: '把输入和输出连接起来训练，减少“读懂了但写不出来”的脱节。'
  }
};

export const learningDimensions: Array<{ key: keyof LearningDimensions; label: string; hint: string }> = [
  { key: 'knowledgeBase', label: '知识基础', hint: '基础语法、句型和语义把握' },
  { key: 'vocabularyDepth', label: '词汇深度', hint: '高频词、同义替换和词块' },
  { key: 'readingSpeed', label: '阅读速度', hint: '定位、扫读和长句拆解' },
  { key: 'listeningAccuracy', label: '听力准确率', hint: '关键字、数字和转折识别' },
  { key: 'writingStructure', label: '写作结构', hint: '段落展开、衔接和任务回应' },
  { key: 'speakingFluency', label: '口语流利度', hint: '连贯表达和停顿控制' }
];

const dimensionOverridesByMode: Partial<Record<ExamModeId, Partial<Record<keyof LearningDimensions, { label: string; hint: string }> >>> = {
  cet4: {
    speakingFluency: {
      label: '翻译表达',
      hint: '汉译英表达、语序调整和句式转换'
    }
  },
  cet6: {
    speakingFluency: {
      label: '翻译表达',
      hint: '汉译英表达、语序调整和句式转换'
    }
  },
  postgrad: {
    listeningAccuracy: {
      label: '新题型逻辑',
      hint: '排序、匹配和段落衔接'
    },
    speakingFluency: {
      label: '翻译表达',
      hint: '英译汉拆句、语序调整和自然表达'
    }
  }
};

export const getLearningDimensionsForMode = (mode: ExamModeId) => {
  const overrides = dimensionOverridesByMode[mode] ?? {};
  return learningDimensions.map(dimension => ({
    ...dimension,
    ...overrides[dimension.key]
  }));
};

export const getSortedLearningDimensions = (mode: ExamModeId, dimensions: LearningDimensions) =>
  [...getLearningDimensionsForMode(mode)].sort((a, b) => dimensions[a.key] - dimensions[b.key]);

export const emptyLearningDimensions: LearningDimensions = {
  knowledgeBase: 0,
  vocabularyDepth: 0,
  readingSpeed: 0,
  listeningAccuracy: 0,
  writingStructure: 0,
  speakingFluency: 0
};

export type DimensionKeywordRule = [keyof LearningDimensions, string[], number];

const baseDimensionKeywordRules: DimensionKeywordRule[] = [
  ['knowledgeBase', ['语法', '基础', '句型', '时态', '词性'], 9],
  ['vocabularyDepth', ['词汇', '单词', '短语', '表达', '词组'], 10],
  ['readingSpeed', ['阅读', '长难句', '定位', '段落', '语篇'], 9],
  ['writingStructure', ['写作', '作文', '段落', '论证', '结构'], 9]
];

const modeDimensionKeywordRules: Record<ExamModeId, DimensionKeywordRule[]> = {
  cet4: [
    ...baseDimensionKeywordRules,
    ['listeningAccuracy', ['听力', '听写', '音频', '关键词', '数字'], 9],
    ['speakingFluency', ['翻译', '汉译英', '语序', '句式转换', '表达'], 9]
  ],
  cet6: [
    ...baseDimensionKeywordRules,
    ['listeningAccuracy', ['听力', '听写', '音频', '关键词', '数字'], 9],
    ['speakingFluency', ['翻译', '汉译英', '语序', '句式转换', '表达'], 9]
  ],
  postgrad: [
    ...baseDimensionKeywordRules,
    ['listeningAccuracy', ['新题型', '排序', '匹配', '衔接', '逻辑'], 9],
    ['speakingFluency', ['翻译', '英译汉', '拆句', '语序', '表达'], 9]
  ],
  ielts: [
    ...baseDimensionKeywordRules,
    ['listeningAccuracy', ['听力', '听写', '音频', '关键词', '数字'], 9],
    ['speakingFluency', ['口语', '发音', '对话', '流利', '表达'], 9]
  ],
  toefl: [
    ...baseDimensionKeywordRules,
    ['listeningAccuracy', ['听力', '听写', '音频', '关键词', '数字'], 9],
    ['speakingFluency', ['口语', '发音', '对话', '流利', '表达'], 9]
  ]
};

export const getDimensionKeywordRules = (mode: ExamModeId) => modeDimensionKeywordRules[mode];

export const getLearningPreferenceKeywordsForMode = (mode: ExamModeId) =>
  getExamSkillAvailability(mode).speaking
    ? ['图文', '题库', '例句', '错题', '口语', '视频', '动画', '讲解']
    : ['图文', '题库', '例句', '错题', '视频', '动画', '讲解'];

const resourceSummaryLabels: Record<string, string> = {
  vocabulary: '词汇',
  reading: '阅读',
  listening: '听力',
  writing: '写作',
  speaking: '口语',
  translation: '翻译',
  quiz: '模拟题',
  mock: '模拟题'
};

export const getResourceSummaryForMode = (mode: ExamModeId) =>
  getResourceTypesForMode(mode)
    .map(resource => (resource.id === 'quiz' && mode === 'postgrad' ? '新题型' : resourceSummaryLabels[resource.id] ?? resource.title))
    .join('、');

export type TargetScoreSectionConfig = {
  id: string;
  label: string;
  labelEn: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
};

export const targetScoreConfigs: Record<ExamModeId, {
  label: string;
  labelEn: string;
  min: number;
  max: number;
  step: number;
  aggregate: 'sum' | 'average';
  sections: TargetScoreSectionConfig[];
}> = {
  cet4: {
    label: '四级目标分',
    labelEn: 'CET-4 target score',
    min: 425,
    max: 710,
    step: 1,
    aggregate: 'sum',
    sections: [
      { id: 'writing', label: '四级写作', labelEn: 'CET-4 writing', min: 60, max: 106, step: 1, defaultValue: 78 },
      { id: 'listening', label: '四级听力', labelEn: 'CET-4 listening', min: 140, max: 249, step: 1, defaultValue: 180 },
      { id: 'reading', label: '四级阅读', labelEn: 'CET-4 reading', min: 140, max: 249, step: 1, defaultValue: 184 },
      { id: 'translation', label: '四级翻译', labelEn: 'CET-4 translation', min: 60, max: 106, step: 1, defaultValue: 78 }
    ]
  },
  cet6: {
    label: '六级目标分',
    labelEn: 'CET-6 target score',
    min: 425,
    max: 710,
    step: 1,
    aggregate: 'sum',
    sections: [
      { id: 'writing', label: '六级写作', labelEn: 'CET-6 writing', min: 60, max: 106, step: 1, defaultValue: 82 },
      { id: 'listening', label: '六级听力', labelEn: 'CET-6 listening', min: 140, max: 249, step: 1, defaultValue: 185 },
      { id: 'reading', label: '六级阅读', labelEn: 'CET-6 reading', min: 140, max: 249, step: 1, defaultValue: 190 },
      { id: 'translation', label: '六级翻译', labelEn: 'CET-6 translation', min: 60, max: 106, step: 1, defaultValue: 83 }
    ]
  },
  postgrad: {
    label: '考研英语目标分',
    labelEn: 'Postgraduate English target score',
    min: 35,
    max: 100,
    step: 1,
    aggregate: 'sum',
    sections: [
      { id: 'cloze', label: '考研完形', labelEn: 'Postgraduate cloze', min: 0, max: 10, step: 1, defaultValue: 6 },
      { id: 'reading', label: '考研阅读', labelEn: 'Postgraduate reading', min: 12, max: 40, step: 1, defaultValue: 30 },
      { id: 'newType', label: '考研新题型', labelEn: 'Postgraduate new format', min: 0, max: 10, step: 1, defaultValue: 7 },
      { id: 'translation', label: '考研翻译', labelEn: 'Postgraduate translation', min: 0, max: 10, step: 1, defaultValue: 6 },
      { id: 'writing', label: '考研写作', labelEn: 'Postgraduate writing', min: 8, max: 30, step: 1, defaultValue: 20 }
    ]
  },
  ielts: {
    label: 'IELTS Band',
    labelEn: 'IELTS Band',
    min: 4.5,
    max: 9,
    step: 0.5,
    aggregate: 'average',
    sections: [
      { id: 'listening', label: '雅思听力', labelEn: 'IELTS listening', min: 4.5, max: 9, step: 0.5, defaultValue: 7 },
      { id: 'reading', label: '雅思阅读', labelEn: 'IELTS reading', min: 4.5, max: 9, step: 0.5, defaultValue: 7 },
      { id: 'writing', label: '雅思写作', labelEn: 'IELTS writing', min: 4.5, max: 9, step: 0.5, defaultValue: 6.5 },
      { id: 'speaking', label: '雅思口语', labelEn: 'IELTS speaking', min: 4.5, max: 9, step: 0.5, defaultValue: 6.5 }
    ]
  },
  toefl: {
    label: 'TOEFL iBT',
    labelEn: 'TOEFL iBT',
    min: 60,
    max: 120,
    step: 1,
    aggregate: 'sum',
    sections: [
      { id: 'reading', label: '托福阅读', labelEn: 'TOEFL reading', min: 15, max: 30, step: 1, defaultValue: 25 },
      { id: 'listening', label: '托福听力', labelEn: 'TOEFL listening', min: 15, max: 30, step: 1, defaultValue: 25 },
      { id: 'speaking', label: '托福口语', labelEn: 'TOEFL speaking', min: 15, max: 30, step: 1, defaultValue: 24 },
      { id: 'writing', label: '托福写作', labelEn: 'TOEFL writing', min: 15, max: 30, step: 1, defaultValue: 26 }
    ]
  }
};

export const extraPracticeOptions = [
  {
    id: 'vocab-sprint',
    label: '词汇冲刺',
    description: '每天追加 10 个高频词块和 3 句例句。'
  },
  {
    id: 'listening-shadow',
    label: '听力跟读',
    description: '追加短音频跟读、关键词听写和转折词复盘。'
  },
  {
    id: 'reading-speed',
    label: '阅读限时',
    description: '追加限时扫读、定位词和长难句拆解。'
  },
  {
    id: 'writing-rewrite',
    label: '写作改写',
    description: '追加句子升级、段落重写和连接词替换。'
  },
  {
    id: 'speaking-drill',
    label: '口语快练',
    description: '追加 2 分钟回答脚本和流利度提醒。'
  },
  {
    id: 'mock-review',
    label: '错题复盘',
    description: '追加小测、错因标签和回炉任务。'
  }
];

export const getExtraPracticeOptionsForMode = (mode: ExamModeId) => {
  return extraPracticeOptions.filter(option => isItemAvailableForMode(option.id, mode));
};

export const getDefaultBehaviorSignals = (mode: ExamModeId = 'cet4'): LearningBehaviorSignals => ({
  studyHabits: ['short-daily', 'needs-deadlines'],
  skillBehaviors:
    mode === 'postgrad'
      ? ['slow-reading', 'weak-writing-logic']
      : ['slow-reading', 'misses-listening-details'],
  feedbackNeeds: ['actionable-corrections'],
  resourcePreferences: ['examples-first', 'mistake-review']
});

export const defaultBehaviorSignals: LearningBehaviorSignals = getDefaultBehaviorSignals();

export const behaviorSignalGroups: Array<{
  id: keyof LearningBehaviorSignals;
  title: string;
  subtitle: string;
  options: Array<{
    id: string;
    label: string;
    description: string;
    evidence: string;
  }>;
}> = [
  {
    id: 'studyHabits',
    title: '学习习惯',
    subtitle: '记录学生平时怎样安排学习。',
    options: [
      {
        id: 'short-daily',
        label: '短时高频',
        description: '更容易坚持 20-40 分钟的每日任务。',
        evidence: '学生适合短时高频复习，需要把任务拆成每日小步推进。'
      },
      {
        id: 'weekend-block',
        label: '周末整块',
        description: '工作日时间少，周末适合集中刷题。',
        evidence: '学生依赖周末整块学习时间，学习路径应保留集中复盘任务。'
      },
      {
        id: 'needs-deadlines',
        label: '需要督促',
        description: '没有明确截止时间时容易拖延。',
        evidence: '学生需要明确截止时间和进度提醒，否则容易拖延。'
      },
      {
        id: 'self-review',
        label: '会主动复盘',
        description: '愿意整理错题和学习记录。',
        evidence: '学生有主动复盘习惯，可以安排错题回炉和学习日志。'
      }
    ]
  },
  {
    id: 'skillBehaviors',
    title: '薄弱行为',
    subtitle: '比“某项弱”更具体地描述出错方式。',
    options: [
      {
        id: 'slow-reading',
        label: '阅读慢',
        description: '长难句和定位题耗时明显。',
        evidence: '学生阅读速度偏慢，长难句拆解和定位训练应优先。'
      },
      {
        id: 'misses-listening-details',
        label: '听力漏细节',
        description: '数字、转折和态度词容易漏听。',
        evidence: '学生听力细节捕捉不稳定，需要数字、转折和态度线索训练。'
      },
      {
        id: 'weak-writing-logic',
        label: '写作逻辑散',
        description: '观点、论据和段落衔接不稳定。',
        evidence: '学生写作论证链不稳定，需要段落结构和连接表达训练。'
      },
      {
        id: 'speaking-pauses',
        label: '口语停顿多',
        description: '回答时容易卡壳或展开不足。',
        evidence: '学生口语流利度不足，需要答题框架、语块和限时复述。'
      },
      {
        id: 'vocab-recall',
        label: '词汇想不起',
        description: '认识单词但输出时不会用。',
        evidence: '学生存在词汇提取困难，需要词块、例句和替换表达训练。'
      }
    ]
  },
  {
    id: 'feedbackNeeds',
    title: '反馈需求',
    subtitle: '告诉 AI 应该怎样给出辅导。',
    options: [
      {
        id: 'actionable-corrections',
        label: '直接改法',
        description: '希望看到错误原因和可替换表达。',
        evidence: '学生需要直接可执行的修改建议和替代表达。'
      },
      {
        id: 'step-by-step',
        label: '步骤拆解',
        description: '希望按步骤解释题目和方法。',
        evidence: '学生偏好步骤化讲解，反馈应分解成观察、判断和行动。'
      },
      {
        id: 'exam-rubric',
        label: '评分标准',
        description: '希望反馈对齐四六级、考研英语、雅思或托福评分项。',
        evidence: '学生关注评分标准，反馈应对齐对应考试的分项要求。'
      },
      {
        id: 'encouraging-tone',
        label: '鼓励语气',
        description: '希望反馈温和，不只指出错误。',
        evidence: '学生需要鼓励式反馈，避免只给负面纠错。'
      }
    ]
  },
  {
    id: 'resourcePreferences',
    title: '资源偏好',
    subtitle: '决定生成资源的呈现方式。',
    options: [
      {
        id: 'examples-first',
        label: '先看例子',
        description: '通过范例理解知识点更快。',
        evidence: '学生偏好示例驱动资源，应先给例句、范文或示范题。'
      },
      {
        id: 'mind-map',
        label: '思维导图',
        description: '喜欢用结构图整理知识。',
        evidence: '学生偏好结构化图解，应生成思维导图和关系框架。'
      },
      {
        id: 'mistake-review',
        label: '错题回炉',
        description: '希望围绕错因做二次练习。',
        evidence: '学生重视错题复盘，应生成错因标签和回炉练习。'
      },
      {
        id: 'multimodal',
        label: '多模态讲解',
        description: '希望有图解、音频或短视频脚本。',
        evidence: '学生偏好多模态讲解，应生成图解说明、音频跟读或短视频脚本。'
      }
    ]
  }
];

export const getBehaviorSignalGroupsForMode = (mode: ExamModeId = 'cet4') => {
  return behaviorSignalGroups.map(group => {
    if (group.id !== 'skillBehaviors') return group;

    return {
      ...group,
      options: group.options.filter(option => isItemAvailableForMode(option.id, mode))
    };
  });
};

export const normalizeBehaviorSignals = (
  signals?: Partial<LearningBehaviorSignals>,
  mode: ExamModeId = 'cet4'
): LearningBehaviorSignals => {
  const defaults = getDefaultBehaviorSignals(mode);
  const groups = getBehaviorSignalGroupsForMode(mode);
  const validOptions = Object.fromEntries(
    groups.map(group => [group.id, new Set(group.options.map(option => option.id))])
  ) as Record<keyof LearningBehaviorSignals, Set<string>>;

  const normalizeGroup = (groupId: keyof LearningBehaviorSignals) => {
    const incoming = Array.isArray(signals?.[groupId]) ? signals[groupId] : defaults[groupId];
    const filtered = (incoming || []).filter(id => validOptions[groupId].has(id));
    return filtered.length > 0 ? filtered : defaults[groupId];
  };

  return {
    studyHabits: normalizeGroup('studyHabits'),
    skillBehaviors: normalizeGroup('skillBehaviors'),
    feedbackNeeds: normalizeGroup('feedbackNeeds'),
    resourcePreferences: normalizeGroup('resourcePreferences')
  };
};

export const summarizeBehaviorSignals = (
  signals?: Partial<LearningBehaviorSignals>,
  mode: ExamModeId = 'cet4'
) => {
  const normalized = normalizeBehaviorSignals(signals, mode);

  return getBehaviorSignalGroupsForMode(mode)
    .map(group => {
      const selectedLabels = group.options
        .filter(option => normalized[group.id].includes(option.id))
        .map(option => option.label);

      return `${group.title}: ${selectedLabels.join('、')}`;
    })
    .join('；');
};

export const buildBehaviorEvidence = (
  signals?: Partial<LearningBehaviorSignals>,
  mode: ExamModeId = 'cet4'
) => {
  const normalized = normalizeBehaviorSignals(signals, mode);

  return getBehaviorSignalGroupsForMode(mode).flatMap(group =>
    group.options
      .filter(option => normalized[group.id].includes(option.id))
      .map(option => option.evidence)
  );
};

const clampToRange = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const snapToStep = (value: number, step: number) =>
  Math.round(value / step) * step;

const toNumberOr = (value: unknown, fallback: number) => {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : fallback;
};

const normalizeSectionScore = (section: TargetScoreSectionConfig, value: unknown) => {
  const rawValue = toNumberOr(value, section.defaultValue);
  const snappedValue = snapToStep(rawValue, section.step);
  return Number(clampToRange(snappedValue, section.min, section.max).toFixed(section.step < 1 ? 1 : 0));
};

export const aggregateSectionScores = (mode: ExamModeId, sectionScores: Record<string, number>) => {
  const config = targetScoreConfigs[mode];
  const values = config.sections.map(section => normalizeSectionScore(section, sectionScores[section.id]));

  if (config.aggregate === 'average') {
    const average = values.reduce((sum, value) => sum + value, 0) / values.length;
    return Number(snapToStep(average, config.step).toFixed(config.step < 1 ? 1 : 0));
  }

  return values.reduce((sum, value) => sum + value, 0);
};

const createDefaultSectionScores = (mode: ExamModeId) =>
  Object.fromEntries(targetScoreConfigs[mode].sections.map(section => [section.id, section.defaultValue]));

const createSectionScoresFromTarget = (mode: ExamModeId, targetScore: number) => {
  const config = targetScoreConfigs[mode];

  if (config.aggregate === 'average') {
    return Object.fromEntries(config.sections.map(section => [section.id, normalizeSectionScore(section, targetScore)]));
  }

  const defaults = createDefaultSectionScores(mode);
  const defaultTotal = aggregateSectionScores(mode, defaults);
  const ratio = defaultTotal > 0 ? targetScore / defaultTotal : 1;

  return Object.fromEntries(
    config.sections.map(section => [section.id, normalizeSectionScore(section, section.defaultValue * ratio)])
  );
};

const normalizeSectionScores = (
  mode: ExamModeId,
  sectionScores?: Record<string, unknown>,
  fallbackScore?: number
) => {
  const config = targetScoreConfigs[mode];
  const hasSectionScores = Boolean(sectionScores && typeof sectionScores === 'object' && Object.keys(sectionScores).length > 0);
  const sourceScores = hasSectionScores
    ? sectionScores
    : Number.isFinite(fallbackScore)
      ? createSectionScoresFromTarget(mode, fallbackScore as number)
      : createDefaultSectionScores(mode);

  return Object.fromEntries(
    config.sections.map(section => [section.id, normalizeSectionScore(section, sourceScores?.[section.id])])
  );
};

export const createDefaultTargetSettings = (mode: ExamModeId = 'cet4'): LearningTargetSettings => {
  const sectionScores = createDefaultSectionScores(mode);

  return {
    score: aggregateSectionScores(mode, sectionScores),
    sectionScores,
    studyDaysPerWeek: 5,
    minutesPerDay: mode === 'cet4' || mode === 'cet6' ? 35 : mode === 'postgrad' ? 45 : 40,
    extraPractice:
      mode === 'ielts'
        ? ['writing-rewrite', 'speaking-drill']
        : mode === 'toefl'
          ? ['reading-speed', 'mock-review']
          : mode === 'postgrad'
            ? ['reading-speed', 'writing-rewrite', 'mock-review']
            : ['vocab-sprint', 'listening-shadow']
  };
};

export const normalizeTargetSettings = (
  mode: ExamModeId,
  settings?: Partial<LearningTargetSettings>
): LearningTargetSettings => {
  const defaults = createDefaultTargetSettings(mode);
  const config = targetScoreConfigs[mode];
  const rawScore = toNumberOr(settings?.score, defaults.score);
  const sectionScores = normalizeSectionScores(mode, settings?.sectionScores, rawScore);
  const score = clampToRange(aggregateSectionScores(mode, sectionScores), config.min, config.max);
  const studyDaysPerWeek = clampToRange(toNumberOr(settings?.studyDaysPerWeek, defaults.studyDaysPerWeek), 3, 7);
  const minutesPerDay = clampToRange(snapToStep(toNumberOr(settings?.minutesPerDay, defaults.minutesPerDay), 5), 20, 120);
  const validExtraPracticeIds = new Set(getExtraPracticeOptionsForMode(mode).map(option => option.id));
  const extraPractice = Array.isArray(settings?.extraPractice)
    ? settings.extraPractice.filter(id => validExtraPracticeIds.has(id))
    : defaults.extraPractice;

  return {
    score: Number(score.toFixed(config.step < 1 ? 1 : 0)),
    sectionScores,
    studyDaysPerWeek: Math.round(studyDaysPerWeek),
    minutesPerDay: Math.round(minutesPerDay),
    extraPractice: extraPractice.length > 0 ? extraPractice : defaults.extraPractice
  };
};

export const formatTargetScore = (mode: ExamModeId, score: number) => {
  if (mode === 'ielts') return `Band ${score.toFixed(1)}+`;
  if (mode === 'toefl') return `${Math.round(score)}+`;
  if (mode === 'postgrad') return `考研英语 ${Math.round(score)}+`;
  if (mode === 'cet6') return `CET-6 ${Math.round(score)}+`;
  return `CET-4 ${Math.round(score)}+`;
};

export const formatStudyPace = (settings: Pick<LearningTargetSettings, 'studyDaysPerWeek' | 'minutesPerDay'>) =>
  `每周 ${settings.studyDaysPerWeek} 天，每天 ${settings.minutesPerDay} 分钟`;

const getDefaultStrengths = (mode: ExamModeId) =>
  mode === 'toefl'
    ? ['笔记意识较强', '愿意复盘']
    : mode === 'postgrad'
      ? ['目标感明确', '愿意复盘']
      : ['愿意坚持', '基础习惯较稳'];

const getDefaultWeaknesses = (mode: ExamModeId) =>
  mode === 'ielts'
    ? ['写作论证不够充分', '口语展开偏短']
    : mode === 'postgrad'
      ? ['阅读速度与精确定位不稳', '写作素材储备不足']
      : ['长难句处理慢', '词汇替换不够灵活'];

const sanitizeModeFocusItems = (items: string[], mode: ExamModeId, fallback: string[]) => {
  const availability = getExamSkillAvailability(mode);
  const blockedKeywords = [
    ...(!availability.listening ? ['听力', '听写', '音频', 'listening'] : []),
    ...(!availability.speaking ? ['口语', '发音', '流利', 'speaking'] : [])
  ];
  const filtered = items.filter(item => !blockedKeywords.some(keyword => item.toLowerCase().includes(keyword.toLowerCase())));

  return filtered.length > 0 ? filtered : fallback;
};

export const syncProfileLearningSettings = (profile: LearningProfile): LearningProfile => {
  const targetSettings = normalizeTargetSettings(profile.mode, profile.targetSettings);

  return {
    ...profile,
    targetSettings,
    behaviorSignals: normalizeBehaviorSignals(profile.behaviorSignals, profile.mode),
    strengths: sanitizeModeFocusItems(profile.strengths, profile.mode, getDefaultStrengths(profile.mode)),
    weaknesses: sanitizeModeFocusItems(profile.weaknesses, profile.mode, getDefaultWeaknesses(profile.mode)),
    learningPreferences: sanitizeModeFocusItems(profile.learningPreferences, profile.mode, ['图文结合', '短时高频复习', '错题回炉', '示例驱动']),
    targetScore: formatTargetScore(profile.mode, targetSettings.score),
    studyPace: formatStudyPace(targetSettings)
  };
};

export const createDefaultLearningProfile = (mode: ExamModeId = 'cet4'): LearningProfile => {
  const targetSettings = createDefaultTargetSettings(mode);

  return {
    mode,
    targetSettings,
    behaviorSignals: normalizeBehaviorSignals(undefined, mode),
    targetScore: formatTargetScore(mode, targetSettings.score),
    currentLevel:
      mode === 'cet4' || mode === 'cet6'
        ? '基础稳步提升中'
        : mode === 'postgrad'
          ? '应试阅读与写作需要强化'
        : mode === 'ielts'
          ? '学术表达需要增强'
          : '综合整合能力待提升',
    studyPace: formatStudyPace(targetSettings),
    motivation: '希望通过个性化资源快速补齐短板，形成稳定复习节奏。',
    strengths: getDefaultStrengths(mode),
    weaknesses: getDefaultWeaknesses(mode),
    learningPreferences: ['图文结合', '短时高频复习', '错题回炉', '示例驱动'],
    note: '通过学习前摸底和做题记录持续更新画像。',
    dimensions: { ...emptyLearningDimensions },
    lastUpdated: new Date().toISOString()
  };
};

export const retargetLearningProfile = (
  profile: LearningProfile,
  mode: ExamModeId
): LearningProfile => {
  const defaults = createDefaultLearningProfile(mode);
  const currentSettings = normalizeTargetSettings(profile.mode, profile.targetSettings);
  const targetSettings = normalizeTargetSettings(mode, {
    ...defaults.targetSettings,
    studyDaysPerWeek: currentSettings.studyDaysPerWeek,
    minutesPerDay: currentSettings.minutesPerDay,
    extraPractice: currentSettings.extraPractice
  });

  return syncProfileLearningSettings({
    ...profile,
    mode,
    targetSettings,
    behaviorSignals: normalizeBehaviorSignals(profile.behaviorSignals, mode),
    currentLevel: defaults.currentLevel,
    motivation: profile.motivation || defaults.motivation,
    lastUpdated: new Date().toISOString()
  });
};

export const getModeLabel = (mode: ExamModeId) => {
  return getTrackByMode(mode).name;
};

export const getModeColorClass = (mode: ExamModeId) => {
  return getTrackByMode(mode).accent;
};
