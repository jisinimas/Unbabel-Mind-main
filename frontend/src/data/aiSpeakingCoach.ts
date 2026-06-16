import type { ExamModeId, LearningProfile } from '@/types/learning';

export type SpeakingCoachMode = Extract<ExamModeId, 'ielts' | 'toefl'>;
export type SpeakingCoachRoleId = 'ielts-examiner' | 'toefl-speaking-coach' | 'campus-roleplay';

export type LocalizedText = {
  zh: string;
  en: string;
};

export type SpeakingCoachRole = {
  id: SpeakingCoachRoleId;
  modes: SpeakingCoachMode[];
  name: string;
  label: LocalizedText;
  description: LocalizedText;
  tags: LocalizedText[];
  starter: LocalizedText;
};

export type AiSpeakingPrompt = {
  id: string;
  mode: SpeakingCoachMode;
  part: LocalizedText;
  title: LocalizedText;
  prompt: LocalizedText;
  sourceText?: LocalizedText;
  prepSeconds: number;
  speakSeconds: number;
  focus: LocalizedText[];
};

export type SpeakingCoachCriterion = {
  id: 'fluency' | 'structure' | 'lexical' | 'grammar' | 'taskResponse';
  label: LocalizedText;
};

export type SpeakingCoachFeedback = {
  readiness: number;
  strengths: string[];
  fixes: string[];
  criteria: Array<{
    id: SpeakingCoachCriterion['id'];
    score: number;
    feedback: string;
  }>;
  improvedAnswer: string;
  nextDrills: string[];
  riskNotes: string[];
  generatedBy: 'ai' | 'local' | 'cache';
};

export const speakingCoachCriteria: SpeakingCoachCriterion[] = [
  { id: 'fluency', label: { zh: '流利度', en: 'Fluency' } },
  { id: 'structure', label: { zh: '结构组织', en: 'Structure' } },
  { id: 'lexical', label: { zh: '词汇范围', en: 'Lexical range' } },
  { id: 'grammar', label: { zh: '语法准确', en: 'Grammar accuracy' } },
  { id: 'taskResponse', label: { zh: '任务回应', en: 'Task response' } }
];

export const speakingCoachRoles: SpeakingCoachRole[] = [
  {
    id: 'ielts-examiner',
    modes: ['ielts'],
    name: 'IELTS Speaking Examiner',
    label: { zh: '雅思考官模式', en: 'IELTS Examiner' },
    description: {
      zh: '按 Part 1 / Part 2 / Part 3 追问，回答后给简短纠错和下一问。',
      en: 'Runs Part 1 / Part 2 / Part 3 style prompts with short correction and follow-up.'
    },
    tags: [
      { zh: '考试官追问', en: 'Examiner follow-up' },
      { zh: '结构反馈', en: 'Structure feedback' },
      { zh: '表达替换', en: 'Expression upgrade' }
    ],
    starter: {
      zh: 'Please start an IELTS Speaking Part 1 practice about study habits.',
      en: 'Please start an IELTS Speaking Part 1 practice about study habits.'
    }
  },
  {
    id: 'toefl-speaking-coach',
    modes: ['toefl'],
    name: 'TOEFL Speaking Coach',
    label: { zh: '托福口语教练', en: 'TOEFL Speaking Coach' },
    description: {
      zh: '围绕独立题和综合题训练 45-60 秒回答，重点反馈理由、例子和信息整合。',
      en: 'Trains 45-60 second independent and integrated responses with structure feedback.'
    },
    tags: [
      { zh: '独立题', en: 'Independent' },
      { zh: '综合题', en: 'Integrated' },
      { zh: '学术表达', en: 'Academic speech' }
    ],
    starter: {
      zh: 'Please give me one TOEFL independent speaking question and coach my answer.',
      en: 'Please give me one TOEFL independent speaking question and coach my answer.'
    }
  },
  {
    id: 'campus-roleplay',
    modes: ['ielts', 'toefl'],
    name: 'Campus Roleplay Partner',
    label: { zh: '校园情境模拟', en: 'Campus roleplay' },
    description: {
      zh: '模拟选课、图书馆、住宿、社团和 office hour 场景，训练真实交流。',
      en: 'Simulates course, library, housing, club, and office-hour conversations.'
    },
    tags: [
      { zh: '真实场景', en: 'Real scenario' },
      { zh: '礼貌表达', en: 'Polite language' },
      { zh: '追问回应', en: 'Follow-up response' }
    ],
    starter: {
      zh: 'Please role-play an office-hour conversation and correct my English briefly.',
      en: 'Please role-play an office-hour conversation and correct my English briefly.'
    }
  }
];

export const getSpeakingCoachRolesForMode = (mode: ExamModeId) =>
  mode === 'ielts' || mode === 'toefl'
    ? speakingCoachRoles.filter(role => role.modes.includes(mode))
    : [];

export const aiSpeakingPrompts: AiSpeakingPrompt[] = [
  {
    id: 'ielts-part1-study-place',
    mode: 'ielts',
    part: { zh: 'IELTS Part 1', en: 'IELTS Part 1' },
    title: { zh: '学习地点与习惯', en: 'Study places and habits' },
    prompt: {
      zh: 'Where do you usually study, and why do you like studying there?',
      en: 'Where do you usually study, and why do you like studying there?'
    },
    prepSeconds: 15,
    speakSeconds: 35,
    focus: [
      { zh: '直接回答问题', en: 'Answer directly' },
      { zh: '补充一个具体原因', en: 'Add one concrete reason' },
      { zh: '自然收尾', en: 'Close naturally' }
    ]
  },
  {
    id: 'ielts-part2-useful-skill',
    mode: 'ielts',
    part: { zh: 'IELTS Part 2', en: 'IELTS Part 2' },
    title: { zh: '描述一项有用技能', en: 'Describe a useful skill' },
    prompt: {
      zh: 'Describe a useful skill you learned. You should say what it is, how you learned it, why it is useful, and how you plan to improve it.',
      en: 'Describe a useful skill you learned. You should say what it is, how you learned it, why it is useful, and how you plan to improve it.'
    },
    prepSeconds: 60,
    speakSeconds: 120,
    focus: [
      { zh: '按提示点展开', en: 'Cover all cue-card points' },
      { zh: '加入个人经历', en: 'Add a personal example' },
      { zh: '用连接词保持连贯', en: 'Use linking devices' }
    ]
  },
  {
    id: 'ielts-part3-online-learning',
    mode: 'ielts',
    part: { zh: 'IELTS Part 3', en: 'IELTS Part 3' },
    title: { zh: '在线学习观点', en: 'Views on online learning' },
    prompt: {
      zh: 'Do you think online learning can replace classroom learning in the future? Why or why not?',
      en: 'Do you think online learning can replace classroom learning in the future? Why or why not?'
    },
    prepSeconds: 25,
    speakSeconds: 60,
    focus: [
      { zh: '给出清晰立场', en: 'Give a clear position' },
      { zh: '比较两种学习方式', en: 'Compare two learning modes' },
      { zh: '避免只说空泛观点', en: 'Avoid vague opinions' }
    ]
  },
  {
    id: 'toefl-independent-campus',
    mode: 'toefl',
    part: { zh: 'TOEFL Independent', en: 'TOEFL Independent' },
    title: { zh: '校园活动选择', en: 'Choosing campus activities' },
    prompt: {
      zh: 'Some students prefer joining academic clubs, while others prefer sports clubs. Which do you prefer and why?',
      en: 'Some students prefer joining academic clubs, while others prefer sports clubs. Which do you prefer and why?'
    },
    prepSeconds: 15,
    speakSeconds: 45,
    focus: [
      { zh: '立场 + 两个理由', en: 'Position + two reasons' },
      { zh: '例子要服务观点', en: 'Examples support the claim' },
      { zh: '控制 45 秒结构', en: 'Fit a 45-second structure' }
    ]
  },
  {
    id: 'toefl-integrated-library',
    mode: 'toefl',
    part: { zh: 'TOEFL Integrated', en: 'TOEFL Integrated' },
    title: { zh: '图书馆政策综合题', en: 'Library policy integrated task' },
    prompt: {
      zh: 'Summarize the student’s opinion about the library policy and explain the reasons she gives.',
      en: 'Summarize the student’s opinion about the library policy and explain the reasons she gives.'
    },
    sourceText: {
      zh: 'Reading notice: The university plans to shorten library weekend hours to save staffing costs. Conversation notes: The student disagrees because many students work on weekdays and group projects often meet on weekends.',
      en: 'Reading notice: The university plans to shorten library weekend hours to save staffing costs. Conversation notes: The student disagrees because many students work on weekdays and group projects often meet on weekends.'
    },
    prepSeconds: 30,
    speakSeconds: 60,
    focus: [
      { zh: '准确转述材料', en: 'Report source information accurately' },
      { zh: '不要加入个人观点', en: 'Do not add personal opinion' },
      { zh: '区分公告与学生理由', en: 'Separate notice and reasons' }
    ]
  },
  {
    id: 'toefl-academic-lecture',
    mode: 'toefl',
    part: { zh: 'TOEFL Academic', en: 'TOEFL Academic' },
    title: { zh: '学术讲座复述', en: 'Academic lecture response' },
    prompt: {
      zh: 'Explain how the professor uses the example of urban parks to illustrate the concept of microclimates.',
      en: 'Explain how the professor uses the example of urban parks to illustrate the concept of microclimates.'
    },
    sourceText: {
      zh: 'Lecture notes: Microclimates are small areas with climate conditions different from surrounding areas. Urban parks can be cooler than nearby streets because trees provide shade and plants release moisture.',
      en: 'Lecture notes: Microclimates are small areas with climate conditions different from surrounding areas. Urban parks can be cooler than nearby streets because trees provide shade and plants release moisture.'
    },
    prepSeconds: 30,
    speakSeconds: 60,
    focus: [
      { zh: '定义 + 例子', en: 'Definition + example' },
      { zh: '保留因果关系', en: 'Keep cause-effect logic' },
      { zh: '用学术转述', en: 'Use academic paraphrase' }
    ]
  }
];

export const getSpeakingPromptsForMode = (mode: ExamModeId) =>
  mode === 'ielts' || mode === 'toefl'
    ? aiSpeakingPrompts.filter(prompt => prompt.mode === mode)
    : [];

const clampScore = (value: number) => Math.max(0, Math.min(100, Math.round(value)));

const countWords = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;

const hasConnector = (text: string) =>
  /\b(because|however|therefore|for example|for instance|in addition|first|second|finally|although|while)\b/i.test(text);

export const buildLocalSpeakingFeedback = ({
  transcript,
  prompt,
  profile,
  language,
  reason
}: {
  transcript: string;
  prompt: AiSpeakingPrompt;
  profile: LearningProfile;
  language: 'zh' | 'en';
  reason?: string;
}): SpeakingCoachFeedback => {
  const words = countWords(transcript);
  const hasStructure = hasConnector(transcript);
  const expectedWords = prompt.speakSeconds >= 90 ? 120 : prompt.speakSeconds >= 55 ? 80 : 45;
  const lengthScore = clampScore((words / expectedWords) * 72 + (words > 0 ? 18 : 0));
  const fluency = clampScore((lengthScore + profile.dimensions.speakingFluency) / 2);
  const structure = clampScore((hasStructure ? 72 : 48) + Math.min(10, profile.dimensions.writingStructure / 10));
  const lexical = clampScore((profile.dimensions.vocabularyDepth + (words > 55 ? 72 : 58)) / 2);
  const grammar = clampScore((profile.dimensions.knowledgeBase + 62) / 2);
  const taskResponse = clampScore(words > 0 ? (prompt.sourceText ? 64 : 70) : 35);
  const readiness = clampScore((fluency + structure + lexical + grammar + taskResponse) / 5);

  return {
    readiness,
    strengths:
      language === 'zh'
        ? [
            words >= expectedWords * 0.65 ? '回答长度基本够用' : '已经完成一次可评估输出',
            hasStructure ? '有初步连接词组织' : '主题回应方向清楚'
          ]
        : [
            words >= expectedWords * 0.65 ? 'The response length is usable.' : 'You completed an assessable response.',
            hasStructure ? 'Some linking language is present.' : 'The main topic is addressed.'
          ],
    fixes:
      language === 'zh'
        ? [
            words < expectedWords * 0.75 ? '补足例子或结果，避免回答过短。' : '压缩重复表达，把时间留给例子。',
            hasStructure ? '继续强化观点到例子的衔接。' : '加入 because / for example / however 等连接词。',
            prompt.sourceText ? '综合题只转述材料，不加入个人观点。' : '独立题保持观点、理由、例子三段式。'
          ]
        : [
            words < expectedWords * 0.75 ? 'Add examples or results so the response is not too short.' : 'Reduce repetition and save time for examples.',
            hasStructure ? 'Keep strengthening claim-to-example transitions.' : 'Add connectors such as because, for example, and however.',
            prompt.sourceText ? 'For integrated tasks, report the source instead of adding personal views.' : 'Keep a claim-reason-example structure.'
          ],
    criteria: [
      { id: 'fluency', score: fluency, feedback: language === 'zh' ? '根据输出长度和画像流利度保守估计。' : 'Estimated from response length and profile fluency.' },
      { id: 'structure', score: structure, feedback: language === 'zh' ? '检查是否有清晰衔接和答题框架。' : 'Checks organization and transitions.' },
      { id: 'lexical', score: lexical, feedback: language === 'zh' ? '词汇范围由画像和回答长度综合估计。' : 'Estimated from profile vocabulary and response length.' },
      { id: 'grammar', score: grammar, feedback: language === 'zh' ? '本地规则无法做细粒度语法纠错。' : 'Local rules cannot provide detailed grammar correction.' },
      { id: 'taskResponse', score: taskResponse, feedback: language === 'zh' ? '看是否回应题干和材料要求。' : 'Checks task and source coverage.' }
    ],
    improvedAnswer:
      language === 'zh'
        ? 'AI 不可用时先用本地规则诊断。建议按「观点 - 理由 - 例子 - 总结」重说一遍，并控制在规定时间内。'
        : 'When AI is unavailable, local rules provide a baseline diagnosis. Try again with claim, reason, example, and closing within the time limit.',
    nextDrills:
      language === 'zh'
        ? ['重录一次，至少加入 1 个具体例子。', '用 3 个连接词重构答案。', '计时复述并删掉重复句。']
        : ['Record again with at least one concrete example.', 'Rebuild the answer with three connectors.', 'Time the response and remove repeated lines.'],
    riskNotes: reason ? [reason] : [],
    generatedBy: 'local'
  };
};
