import { getExamSkillAvailability, getTrackByMode } from '@/data/englishLearning';
import type { ExamModeId, LearningProfile } from '@/types/learning';
import type {
  DiagnosticChoiceSummary,
  DiagnosticChoices,
  DiagnosticDimension,
  DiagnosticModule,
  DiagnosticQuestion,
  PostgradEnglishTrack,
  PreStudyDiagnosticResult,
  StoredPreStudyDiagnostic
} from '@/types/preStudyDiagnostic';

const STORAGE_KEY = 'english-atlas-pre-study-diagnostic-v1';

export const diagnosticDimensionLabels: Record<DiagnosticDimension, { zh: string; en: string }> = {
  vocabulary: { zh: '词汇基础', en: 'Vocabulary' },
  grammar: { zh: '语法句法', en: 'Grammar' },
  reading: { zh: '阅读理解', en: 'Reading' },
  listening: { zh: '听力理解', en: 'Listening' },
  writing: { zh: '写作表达', en: 'Writing' },
  strategy: { zh: '应试策略', en: 'Strategy' }
};

export const diagnosticModuleLabels: Record<DiagnosticModule, { zh: string; en: string }> = {
  vocabulary: { zh: '词汇卡组', en: 'Vocabulary cards' },
  reading: { zh: '阅读精讲', en: 'Reading breakdown' },
  listening: { zh: '听力拆解', en: 'Listening breakdown' },
  writing: { zh: '写作模板', en: 'Writing templates' },
  speaking: { zh: '口语训练', en: 'Speaking practice' },
  translation: { zh: '翻译训练', en: 'Translation practice' },
  quiz: { zh: '错题集', en: 'Mistake notebook' }
};

export const postgradEnglishTrackLabels: Record<PostgradEnglishTrack, { zh: string; en: string; noteZh: string; noteEn: string }> = {
  english1: {
    zh: '英语一',
    en: 'English I',
    noteZh: '英语一以学硕为主，阅读和翻译难度更高，画像会更重视长难句、精读和论证写作。',
    noteEn:
      'English I is mainly for academic master programs and is harder in reading and translation, so the profile emphasizes complex sentences, close reading, and argument writing.'
  },
  english2: {
    zh: '英语二',
    en: 'English II',
    noteZh: '英语二以专硕为主，整体难度相对偏低，画像会更重视稳分、应用文写作和基础题型稳定性。',
    noteEn:
      'English II is mainly for professional master programs and is relatively less difficult, so the profile emphasizes stable scoring, practical writing, and core question accuracy.'
  }
};

const postgradTrackQuestionId = 'postgrad-track';

export const preStudyDiagnosticQuestions: DiagnosticQuestion[] = [
  {
    id: postgradTrackQuestionId,
    dimension: 'strategy',
    title: '考研方向',
    titleEn: 'Postgraduate track',
    prompt: '你准备的是考研英语一还是英语二？',
    promptEn: 'Which postgraduate English track are you preparing for?',
    hiddenFor: ['cet4', 'cet6', 'ielts', 'toefl'],
    options: [
      {
        id: 'english1',
        label: '英语一',
        labelEn: 'English I',
        detail: '学硕为主，阅读、翻译和写作要求更高，适合按高难度真题精读推进。',
        detailEn:
          'Mainly for academic master programs; harder reading, translation, and writing; best trained with close reading of harder papers.',
        scores: {},
        modules: ['reading', 'translation', 'writing', 'quiz']
      },
      {
        id: 'english2',
        label: '英语二',
        labelEn: 'English II',
        detail: '专硕为主，整体难度相对偏低，更适合先稳住基础题型和应用文写作。',
        detailEn:
          'Mainly for professional master programs; relatively less difficult; best starts with stable core questions and practical writing.',
        scores: {},
        modules: ['reading', 'writing', 'translation', 'quiz']
      }
    ]
  },
  {
    id: 'vocab-foundation',
    dimension: 'vocabulary',
    title: '词汇基础',
    titleEn: 'Vocabulary foundation',
    prompt: '遇到阅读或听力里的核心词时，你通常是哪种状态？',
    promptEn: 'When you meet key words in reading or listening, what usually happens?',
    options: [
      {
        id: 'vocab-fragmented',
        label: '认识零散',
        labelEn: 'Fragmented recall',
        detail: '熟词僻义和同义替换经常卡住。',
        detailEn: 'Polysemy and paraphrase often slow me down.',
        scores: { vocabulary: 32, reading: 42, listening: 42 },
        modules: ['vocabulary', 'reading']
      },
      {
        id: 'vocab-context',
        label: '能靠语境判断',
        labelEn: 'Context-aware',
        detail: '不一定全认识，但能结合上下文猜义。',
        detailEn: 'I can infer many words from context.',
        scores: { vocabulary: 62, reading: 60 },
        modules: ['reading', 'vocabulary']
      },
      {
        id: 'vocab-phrases',
        label: '词块较熟',
        labelEn: 'Phrase-ready',
        detail: '常见搭配、学术词块和替换表达比较熟。',
        detailEn: 'Common chunks and academic phrases are familiar.',
        scores: { vocabulary: 78, writing: 68 },
        modules: ['writing', 'reading']
      }
    ]
  },
  {
    id: 'grammar-sentence',
    dimension: 'grammar',
    title: '语法句法',
    titleEn: 'Grammar and syntax',
    prompt: '面对长难句时，你最常见的处理方式是？',
    promptEn: 'How do you usually handle long or complex sentences?',
    options: [
      {
        id: 'grammar-stuck',
        label: '主干难找',
        labelEn: 'Hard to find core',
        detail: '修饰成分一多，就容易读丢主谓宾。',
        detailEn: 'Modifiers make it hard to find the sentence core.',
        scores: { grammar: 30, reading: 38, writing: 42 },
        modules: ['reading', 'writing']
      },
      {
        id: 'grammar-basic',
        label: '能拆基本结构',
        labelEn: 'Can parse basics',
        detail: '能找主干，但插入语、从句关系仍不稳。',
        detailEn: 'I can find the core, but clauses are still unstable.',
        scores: { grammar: 58, reading: 56 },
        modules: ['reading']
      },
      {
        id: 'grammar-transfer',
        label: '能迁移到写作',
        labelEn: 'Can use in output',
        detail: '能把句法理解转化为写作或翻译表达。',
        detailEn: 'I can transfer syntax awareness into output.',
        scores: { grammar: 76, writing: 72, strategy: 64 },
        modules: ['writing', 'translation']
      }
    ]
  },
  {
    id: 'reading-behavior',
    dimension: 'reading',
    title: '阅读理解',
    titleEn: 'Reading comprehension',
    prompt: '做阅读题时，最容易影响正确率的是？',
    promptEn: 'What most often affects your reading accuracy?',
    multi: true,
    options: [
      {
        id: 'reading-slow',
        label: '速度慢',
        labelEn: 'Slow speed',
        detail: '读得懂但时间经常不够。',
        detailEn: 'I understand the text but often run out of time.',
        scores: { reading: 42, strategy: 45 },
        modules: ['reading', 'quiz']
      },
      {
        id: 'reading-locate',
        label: '定位不稳',
        labelEn: 'Weak locating',
        detail: '题干关键词和原文同义替换对不上。',
        detailEn: 'Stem keywords and passage paraphrases do not align easily.',
        scores: { reading: 36, vocabulary: 46 },
        modules: ['reading', 'vocabulary']
      },
      {
        id: 'reading-inference',
        label: '推理易过度',
        labelEn: 'Over-inference',
        detail: '容易把原文没有说的信息脑补出来。',
        detailEn: 'I sometimes infer more than the passage supports.',
        scores: { reading: 44, strategy: 38 },
        modules: ['reading', 'quiz']
      },
      {
        id: 'reading-stable',
        label: '整体稳定',
        labelEn: 'Mostly stable',
        detail: '主要需要提高速度和复盘效率。',
        detailEn: 'I mainly need speed and review efficiency.',
        scores: { reading: 72, strategy: 66 },
        modules: ['reading']
      }
    ]
  },
  {
    id: 'listening-behavior',
    dimension: 'listening',
    title: '听力理解',
    titleEn: 'Listening comprehension',
    prompt: '听力或听读整合任务中，你最常遇到的问题是？',
    promptEn: 'In listening or integrated tasks, what is your common issue?',
    hiddenFor: ['postgrad'],
    multi: true,
    options: [
      {
        id: 'listening-speed',
        label: '跟不上语速',
        labelEn: 'Pace is fast',
        detail: '听到熟词也来不及反应。',
        detailEn: 'Even familiar words pass too quickly.',
        scores: { listening: 32, vocabulary: 46 },
        modules: ['listening', 'vocabulary']
      },
      {
        id: 'listening-detail',
        label: '细节遗漏',
        labelEn: 'Miss details',
        detail: '数字、转折、态度词容易漏听。',
        detailEn: 'Numbers, contrast, and attitude words are easy to miss.',
        scores: { listening: 38, strategy: 44 },
        modules: ['listening']
      },
      {
        id: 'listening-notes',
        label: '笔记混乱',
        labelEn: 'Messy notes',
        detail: '听懂了部分内容，但笔记无法支持答题。',
        detailEn: 'I understand parts, but notes do not support answers.',
        scores: { listening: 45, strategy: 36, writing: 48 },
        modules: ['listening', 'writing']
      },
      {
        id: 'listening-stable',
        label: '能抓主线',
        labelEn: 'Can follow gist',
        detail: '能抓大意，接下来需要强化定位和精听。',
        detailEn: 'I can follow the gist and need better locating.',
        scores: { listening: 68, strategy: 62 },
        modules: ['listening']
      }
    ]
  },
  {
    id: 'writing-output',
    dimension: 'writing',
    title: '写作表达',
    titleEn: 'Writing output',
    prompt: '写作时最需要优先解决的是？',
    promptEn: 'What should be fixed first in your writing?',
    multi: true,
    options: [
      {
        id: 'writing-ideas',
        label: '观点展开少',
        labelEn: 'Few ideas',
        detail: '有观点，但例证和解释不够。',
        detailEn: 'I have claims, but examples and explanation are thin.',
        scores: { writing: 38, strategy: 46 },
        modules: ['writing']
      },
      {
        id: 'writing-structure',
        label: '结构不清',
        labelEn: 'Weak structure',
        detail: '段落功能、衔接和结论容易散。',
        detailEn: 'Paragraph roles and transitions are loose.',
        scores: { writing: 35, grammar: 48 },
        modules: ['writing']
      },
      {
        id: 'writing-language',
        label: '表达单一',
        labelEn: 'Limited expression',
        detail: '句式和词汇变化少，容易重复。',
        detailEn: 'Sentence patterns and vocabulary repeat often.',
        scores: { writing: 44, vocabulary: 48, grammar: 50 },
        modules: ['writing', 'vocabulary']
      },
      {
        id: 'writing-ready',
        label: '能完整成文',
        labelEn: 'Can complete essays',
        detail: '能写完，主要需要评分项对齐和润色。',
        detailEn: 'I can finish essays and need rubric alignment.',
        scores: { writing: 70, strategy: 64 },
        modules: ['writing']
      }
    ]
  },
  {
    id: 'speaking-output',
    dimension: 'strategy',
    title: '口语输出',
    titleEn: 'Speaking output',
    prompt: '如果考试包含口语，你目前最需要解决的是？',
    promptEn: 'If your exam includes speaking, what needs the most work?',
    hiddenFor: ['cet4', 'cet6', 'postgrad'],
    options: [
      {
        id: 'speaking-empty',
        label: '容易空白',
        labelEn: 'Blanking out',
        detail: '看到题目后缺少观点和展开素材。',
        detailEn: 'I lack ideas and support after seeing the prompt.',
        scores: { strategy: 36, writing: 42 },
        modules: ['speaking', 'writing']
      },
      {
        id: 'speaking-pauses',
        label: '停顿较多',
        labelEn: 'Many pauses',
        detail: '能表达大意，但组织和衔接不顺。',
        detailEn: 'I can express the idea, but organization is not smooth.',
        scores: { strategy: 46, writing: 52 },
        modules: ['speaking']
      },
      {
        id: 'speaking-ready',
        label: '能连续表达',
        labelEn: 'Can speak continuously',
        detail: '能说完整回答，主要需要高分表达和计时。',
        detailEn: 'I can complete answers and need stronger phrasing and timing.',
        scores: { strategy: 70, writing: 62 },
        modules: ['speaking', 'quiz']
      }
    ]
  },
  {
    id: 'strategy-rhythm',
    dimension: 'strategy',
    title: '应试策略',
    titleEn: 'Exam strategy',
    prompt: '学习节奏和复盘方面，哪项最符合你？',
    promptEn: 'Which best describes your study rhythm and review?',
    options: [
      {
        id: 'strategy-random',
        label: '随机学习',
        labelEn: 'Random practice',
        detail: '想起来就学，错题和计划很少复盘。',
        detailEn: 'I study randomly and rarely review mistakes or plans.',
        scores: { strategy: 28, reading: 44, writing: 44 },
        modules: ['quiz', 'reading']
      },
      {
        id: 'strategy-plan',
        label: '有计划但难坚持',
        labelEn: 'Plans are fragile',
        detail: '能制定计划，但遇到难题容易中断。',
        detailEn: 'I can plan, but hard tasks interrupt the rhythm.',
        scores: { strategy: 52 },
        modules: ['quiz']
      },
      {
        id: 'strategy-review',
        label: '会整理错题',
        labelEn: 'Reviews mistakes',
        detail: '愿意记录错因，但需要更清晰的优先级。',
        detailEn: 'I review errors but need clearer priorities.',
        scores: { strategy: 68, reading: 62, writing: 60 },
        modules: ['quiz', 'reading']
      },
      {
        id: 'strategy-exam',
        label: '熟悉考试节奏',
        labelEn: 'Exam-ready rhythm',
        detail: '能按时间限制练习，并持续复盘。',
        detailEn: 'I practice under time limits and review consistently.',
        scores: { strategy: 80, reading: 70, listening: 70, writing: 68 },
        modules: ['quiz']
      }
    ]
  }
];

const emptyDimensions = (): Record<DiagnosticDimension, number> => ({
  vocabulary: 0,
  grammar: 0,
  reading: 0,
  listening: 0,
  writing: 0,
  strategy: 0
});

const clampScore = (score: number) => Math.max(0, Math.min(100, Math.round(score)));

export const getDiagnosticQuestionsForMode = (mode: ExamModeId) =>
  preStudyDiagnosticQuestions.filter(question => !question.hiddenFor?.includes(mode));

export const getAvailableDiagnosticDimensions = (mode: ExamModeId): DiagnosticDimension[] => {
  const dimensions: DiagnosticDimension[] = ['vocabulary', 'grammar', 'reading', 'writing', 'strategy'];
  if (getExamSkillAvailability(mode).listening) dimensions.splice(3, 0, 'listening');
  return dimensions;
};

export const getAvailableDiagnosticModules = (mode: ExamModeId): DiagnosticModule[] => {
  const availability = getExamSkillAvailability(mode);
  return [
    'vocabulary',
    'reading',
    ...(availability.listening ? (['listening'] as DiagnosticModule[]) : []),
    'writing',
    ...(availability.speaking ? (['speaking'] as DiagnosticModule[]) : []),
    ...(availability.translation ? (['translation'] as DiagnosticModule[]) : []),
    'quiz'
  ];
};

export const getDiagnosticChoiceSummaries = (
  mode: ExamModeId,
  choices: DiagnosticChoices,
  language: 'zh' | 'en'
): DiagnosticChoiceSummary[] =>
  getDiagnosticQuestionsForMode(mode)
    .map(question => {
      const selectedIds = choices[question.id] ?? [];
      const selectedOptions: DiagnosticChoiceSummary['selectedOptions'] = selectedIds.reduce<
        DiagnosticChoiceSummary['selectedOptions']
      >((currentOptions, optionId) => {
        const option = question.options.find(item => item.id === optionId);
        if (!option) return currentOptions;

        currentOptions.push({
          optionId,
          meaning: language === 'zh' ? `${option.label}：${option.detail}` : `${option.labelEn}: ${option.detailEn}`,
          modules: option.modules
        });
        return currentOptions;
      }, []);

      return {
        questionId: question.id,
        dimension: question.dimension,
        selectedOptions
      };
    })
    .filter(item => item.selectedOptions.length > 0);

export const getPostgradEnglishTrackFromChoices = (
  choices: DiagnosticChoices
): PostgradEnglishTrack | undefined => {
  const selected = choices[postgradTrackQuestionId]?.[0];
  return selected === 'english1' || selected === 'english2' ? selected : undefined;
};

export const hasCompletedDiagnosticChoices = (mode: ExamModeId, choices: DiagnosticChoices) =>
  getDiagnosticQuestionsForMode(mode).every(question => (choices[question.id] ?? []).length > 0);

const getStoredMap = (): Partial<Record<ExamModeId, StoredPreStudyDiagnostic>> => {
  if (typeof window === 'undefined') return {};
  try {
    return JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '{}');
  } catch {
    return {};
  }
};

const saveStoredMap = (map: Partial<Record<ExamModeId, StoredPreStudyDiagnostic>>) => {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
};

export const loadPreStudyDiagnostic = (mode: ExamModeId): StoredPreStudyDiagnostic => {
  const stored = getStoredMap()[mode];
  return {
    choices: stored?.choices ?? {},
    result: stored?.result ?? null
  };
};

export const savePreStudyDiagnostic = (mode: ExamModeId, value: StoredPreStudyDiagnostic) => {
  const map = getStoredMap();
  map[mode] = value;
  saveStoredMap(map);
};

export const clearPreStudyDiagnostic = (mode: ExamModeId) => {
  const map = getStoredMap();
  delete map[mode];
  saveStoredMap(map);
};

export const buildLocalPreStudyDiagnosticResult = ({
  mode,
  targetScore,
  choices,
  language
}: {
  mode: ExamModeId;
  targetScore: string;
  choices: DiagnosticChoices;
  language: 'zh' | 'en';
}): PreStudyDiagnosticResult => {
  const questions = getDiagnosticQuestionsForMode(mode);
  const availableDimensions = getAvailableDiagnosticDimensions(mode);
  const availableModules = getAvailableDiagnosticModules(mode);
  const scoreBuckets = new Map<DiagnosticDimension, number[]>();
  const moduleCounts = new Map<DiagnosticModule, number>();

  for (const question of questions) {
    const selectedOptions = (choices[question.id] ?? [])
      .map(optionId => question.options.find(option => option.id === optionId))
      .filter(Boolean);

    for (const option of selectedOptions) {
      Object.entries(option?.scores ?? {}).forEach(([dimension, score]) => {
        if (!availableDimensions.includes(dimension as DiagnosticDimension)) return;
        const bucket = scoreBuckets.get(dimension as DiagnosticDimension) ?? [];
        bucket.push(Number(score));
        scoreBuckets.set(dimension as DiagnosticDimension, bucket);
      });

      option?.modules?.forEach(module => {
        if (!availableModules.includes(module)) return;
        moduleCounts.set(module, (moduleCounts.get(module) ?? 0) + 1);
      });
    }
  }

  const dimensions = emptyDimensions();
  for (const dimension of availableDimensions) {
    const scores = scoreBuckets.get(dimension) ?? [];
    dimensions[dimension] = scores.length
      ? clampScore(scores.reduce((sum, score) => sum + score, 0) / scores.length)
      : 45;
  }

  const rankedDimensions = availableDimensions
    .map(dimension => ({ dimension, value: dimensions[dimension] }))
    .sort((a, b) => a.value - b.value);
  const weakItems = rankedDimensions.slice(0, 3);
  const strongItems = [...rankedDimensions].reverse().slice(0, 3);
  const moduleRanking = [...moduleCounts.entries()].sort((a, b) => b[1] - a[1]).map(([module]) => module);
  const fallbackModules: DiagnosticModule[] = weakItems
    .map<DiagnosticModule>(item => {
      if (item.dimension === 'vocabulary') return 'vocabulary';
      if (item.dimension === 'listening') return 'listening';
      if (item.dimension === 'writing') return 'writing';
      if (item.dimension === 'strategy') return 'quiz';
      return 'reading';
    })
    .filter(module => availableModules.includes(module));
  const recommendedModules = Array.from(new Set([...moduleRanking, ...fallbackModules])).slice(0, 3);

  const label = (dimension: DiagnosticDimension) => diagnosticDimensionLabels[dimension][language];
  const track = getTrackByMode(mode);
  const postgradTrack = mode === 'postgrad' ? getPostgradEnglishTrackFromChoices(choices) : undefined;
  const postgradTrackMeta = postgradTrack ? postgradEnglishTrackLabels[postgradTrack] : null;
  const postgradTrackLabel =
    postgradTrackMeta && language === 'zh' ? postgradTrackMeta.zh : postgradTrackMeta?.en;
  const postgradTrackNote =
    postgradTrackMeta && language === 'zh' ? postgradTrackMeta.noteZh : postgradTrackMeta?.noteEn;

  return {
    examType: mode,
    ...(postgradTrack ? { postgradTrack } : {}),
    targetScore,
    dimensions,
    strengths: strongItems.map(item =>
      language === 'zh'
        ? `${label(item.dimension)}相对稳定`
        : `${label(item.dimension)} is relatively stable`
    ),
    weaknesses: weakItems.map(item =>
      language === 'zh'
        ? `${label(item.dimension)}需要优先补强`
        : `${label(item.dimension)} needs priority work`
    ),
    recommendedModules,
    studyPace:
      language === 'zh'
        ? `${postgradTrackLabel ?? track.chip} 先用 20-40 分钟小单元完成薄弱项闭环`
        : `Use 20-40 minute blocks for ${postgradTrackLabel ?? track.name} weak-area cycles`,
    riskNotes: [
      ...(postgradTrackNote ? [postgradTrackNote] : []),
      language === 'zh'
        ? '当前为选项摸底结果，需结合后续做题记录微调。'
        : 'This is based on option choices and should be calibrated with practice records.'
    ].slice(0, 3),
    conservative: true,
    generatedBy: 'local',
    updatedAt: new Date().toISOString()
  };
};

export const normalizePreStudyDiagnosticResult = (
  raw: unknown,
  fallback: PreStudyDiagnosticResult,
  mode: ExamModeId,
  targetScore: string
): PreStudyDiagnosticResult => {
  const data = raw && typeof raw === 'object' ? (raw as Partial<PreStudyDiagnosticResult>) : {};
  const availableDimensions = getAvailableDiagnosticDimensions(mode);
  const availableModules = getAvailableDiagnosticModules(mode);
  const dimensions = emptyDimensions();

  for (const dimension of availableDimensions) {
    dimensions[dimension] = clampScore(Number(data.dimensions?.[dimension] ?? fallback.dimensions[dimension]));
  }

  const limitedStrings = (value: unknown, fallbackValue: string[]) =>
    (Array.isArray(value) ? value : fallbackValue)
      .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
      .slice(0, 3)
      .map(item => item.trim());

  const recommendedModules = (Array.isArray(data.recommendedModules) ? data.recommendedModules : fallback.recommendedModules)
    .filter((module): module is DiagnosticModule => availableModules.includes(module as DiagnosticModule))
    .slice(0, 3);

  return {
    examType: mode,
    postgradTrack:
      mode === 'postgrad' && (data.postgradTrack === 'english1' || data.postgradTrack === 'english2')
        ? data.postgradTrack
        : fallback.postgradTrack,
    targetScore,
    dimensions,
    strengths: limitedStrings(data.strengths, fallback.strengths),
    weaknesses: limitedStrings(data.weaknesses, fallback.weaknesses),
    recommendedModules: recommendedModules.length ? recommendedModules : fallback.recommendedModules,
    studyPace:
      typeof data.studyPace === 'string' && data.studyPace.trim()
        ? data.studyPace.trim().slice(0, 80)
        : fallback.studyPace,
    riskNotes: limitedStrings(data.riskNotes, fallback.riskNotes),
    conservative: Boolean(data.conservative ?? fallback.conservative),
    generatedBy: 'ai',
    updatedAt: new Date().toISOString()
  };
};

export const mergeDiagnosticIntoLearningProfile = (
  profile: LearningProfile,
  result: PreStudyDiagnosticResult
): LearningProfile => {
  const { dimensions } = result;
  const postgradTrackMeta = result.postgradTrack ? postgradEnglishTrackLabels[result.postgradTrack] : null;
  const nextDimensions = {
    ...profile.dimensions,
    knowledgeBase: clampScore((dimensions.grammar + dimensions.strategy) / 2),
    vocabularyDepth: dimensions.vocabulary,
    readingSpeed: dimensions.reading,
    listeningAccuracy:
      result.examType === 'postgrad' ? clampScore(dimensions.strategy) : dimensions.listening,
    writingStructure: dimensions.writing,
    speakingFluency: clampScore((dimensions.writing + dimensions.strategy) / 2)
  };

  return {
    ...profile,
    currentLevel: result.conservative ? profile.currentLevel : profile.currentLevel,
    studyPace: result.studyPace,
    strengths: result.strengths,
    weaknesses: result.weaknesses,
    learningPreferences: result.recommendedModules.map(module => diagnosticModuleLabels[module].zh),
    note: postgradTrackMeta
      ? `${postgradTrackMeta.zh}方向：${postgradTrackMeta.noteZh}`
      : profile.note,
    dimensions: nextDimensions,
    lastUpdated: result.updatedAt
  };
};
