import type { ExamModeId, LearningProfile } from '@/types/learning';
import type { QuestionBankItem, QuestionBankSection } from '@/types/questionBank';
import { cetImportedQuestionBankItems } from '@/data/cetImportedQuestionBank';

const baseQuestionBankItems: QuestionBankItem[] = [
  {
    id: 'cet4-reading-campus-habits-001',
    exam: 'cet4',
    section: 'reading',
    title: '四级阅读样例：校园学习习惯',
    source: 'self-built',
    difficulty: 'foundation',
    estimatedMinutes: 8,
    skills: ['阅读定位', '主旨题', '同义替换'],
    passage:
      'Many students try to improve their grades by studying longer hours, but research-like classroom observations suggest that the quality of study time matters more than the total length. Short review sessions after class often help learners remember key ideas and notice gaps before they become serious problems.',
    questions: [
      {
        id: 'q1',
        type: 'multiple_choice',
        stem: 'What does the passage mainly suggest?',
        options: {
          A: 'Longer study hours are always more useful.',
          B: 'Short and timely review can improve learning quality.',
          C: 'Students should avoid reviewing after class.',
          D: 'Grades depend only on classroom observations.'
        },
        answer: 'B',
        explanation: '文章强调学习时间的质量比长度更重要，并点出课后短时复盘的价值。',
        skills: ['主旨题', '同义替换']
      }
    ],
    safetyNote: '自建练习材料，不标注为官方真题。'
  },
  {
    id: 'cet4-listening-foundation-002',
    exam: 'cet4',
    section: 'listening',
    title: '四级听力·基础｜校园场景对话',
    source: 'generated-sample',
    difficulty: 'foundation',
    estimatedMinutes: 10,
    skills: ['听力定位', '数字信息', '场景词'],
    transcript: 'A: Have you finished the vocabulary list for this week? B: Not yet. I plan to review it after tonight\'s listening practice.',
    questions: [
      {
        id: 'q1',
        type: 'multiple_choice',
        stem: 'What does the student plan to do tonight?',
        options: { A: 'Skip vocabulary', B: 'Review vocabulary after listening', C: 'Cancel practice', D: 'Take a mock test' },
        answer: 'B',
        explanation: '对话中明确说 after tonight\'s listening practice 再复习词汇。',
        skills: ['细节题', '场景词']
      },
      {
        id: 'q2',
        type: 'multiple_choice',
        stem: 'The conversation most likely takes place in a ____.',
        options: { A: 'library', B: 'campus study context', C: 'airport', D: 'hospital' },
        answer: 'B',
        explanation: '词汇表、听力练习均指向校园学习场景。',
        skills: ['场景判断']
      }
    ],
    safetyNote: '系统生成听力脚本样例，非官方真题音频。'
  },
  {
    id: 'cet4-vocabulary-standard-003',
    exam: 'cet4',
    section: 'vocabulary',
    title: '四级词汇·标准｜高频同义替换',
    source: 'generated-sample',
    difficulty: 'standard',
    estimatedMinutes: 12,
    skills: ['同义替换', '词块记忆', '阅读写作迁移'],
    questions: [
      {
        id: 'q1',
        type: 'multiple_choice',
        stem: 'Choose the best replacement for "important" in academic writing.',
        options: { A: 'big', B: 'essential', C: 'hot', D: 'funny' },
        answer: 'B',
        skills: ['同义替换']
      },
      {
        id: 'q2',
        type: 'fill_blank',
        stem: 'Complete: A growing number of students are becoming ____ of environmental issues.',
        answer: 'aware',
        skills: ['词块记忆']
      }
    ],
    safetyNote: '词汇练习为自建样例。'
  },
  {
    id: 'cet4-reading-advanced-004',
    exam: 'cet4',
    section: 'reading',
    title: '四级阅读·进阶｜论证结构分析',
    source: 'generated-sample',
    difficulty: 'advanced',
    estimatedMinutes: 15,
    skills: ['段落逻辑', '推断题', '作者态度'],
    passage:
      'Some educators argue that digital tools improve learning efficiency, while others warn that constant notifications may fragment attention. The more useful debate is not whether technology is good or bad, but how learners design focused routines around it.',
    questions: [
      {
        id: 'q1',
        type: 'multiple_choice',
        stem: 'The author suggests the debate should focus on ____.',
        options: {
          A: 'banning digital tools',
          B: 'how learners build focused routines',
          C: 'increasing notifications',
          D: 'replacing teachers with apps'
        },
        answer: 'B',
        skills: ['推断题', '主旨题']
      }
    ],
    safetyNote: '进阶阅读为系统生成议论文样例。'
  },
  {
    id: 'cet6-writing-technology-efficiency-001',
    exam: 'cet6',
    section: 'writing',
    title: '六级写作样例：科技与学习效率',
    source: 'self-built',
    difficulty: 'standard',
    estimatedMinutes: 20,
    skills: ['议论文结构', '论据展开', '高级替换'],
    prompt: 'Write an essay on how technology influences learning efficiency.',
    questions: [
      {
        id: 'q1',
        type: 'essay',
        stem: '请完成一篇 160-200 词的议论文，包含明确观点、两个论据和总结句。',
        skills: ['写作结构', '论据展开']
      }
    ],
    safetyNote: '写作题为自建主题，用于演示批改与模板生成。'
  },
  {
    id: 'cet6-reading-standard-002',
    exam: 'cet6',
    section: 'reading',
    title: '六级阅读·标准｜篇章信息整合',
    source: 'generated-sample',
    difficulty: 'standard',
    estimatedMinutes: 14,
    skills: ['篇章定位', '推断题', '同义替换'],
    passage:
      'Urban researchers note that public transport upgrades do not automatically reduce congestion unless they are paired with policies that make commuting alternatives convenient and predictable.',
    questions: [
      {
        id: 'q1',
        type: 'multiple_choice',
        stem: 'According to the passage, reducing congestion requires ____.',
        options: {
          A: 'transport upgrades alone',
          B: 'convenient and predictable alternatives',
          C: 'higher ticket prices only',
          D: 'fewer commuters'
        },
        answer: 'B',
        skills: ['细节题', '同义替换']
      }
    ],
    safetyNote: '六级阅读自建样例。'
  },
  {
    id: 'cet6-listening-foundation-003',
    exam: 'cet6',
    section: 'listening',
    title: '六级听力·基础｜讲座转折信号',
    source: 'generated-sample',
    difficulty: 'foundation',
    estimatedMinutes: 12,
    skills: ['讲座听力', '转折词', '态度线索'],
    transcript: 'Today we will discuss note-taking first. However, the key skill is identifying how speakers shift from examples to conclusions.',
    questions: [
      {
        id: 'q1',
        type: 'multiple_choice',
        stem: 'What skill does the lecturer emphasize?',
        options: {
          A: 'Writing longer notes',
          B: 'Identifying shifts from examples to conclusions',
          C: 'Memorizing every word',
          D: 'Ignoring transitions'
        },
        answer: 'B',
        skills: ['讲座听力', '转折词']
      }
    ],
    safetyNote: '听力脚本为生成样例。'
  },
  {
    id: 'cet6-vocabulary-advanced-004',
    exam: 'cet6',
    section: 'vocabulary',
    title: '六级词汇·进阶｜学术语块',
    source: 'generated-sample',
    difficulty: 'advanced',
    estimatedMinutes: 10,
    skills: ['学术语块', '写作升级', '同义替换'],
    questions: [
      {
        id: 'q1',
        type: 'multiple_choice',
        stem: 'Select the most academic phrase.',
        options: { A: 'a lot of people think', B: 'a growing body of evidence suggests', C: 'everyone knows', D: 'it is super clear' },
        answer: 'B',
        skills: ['学术语块']
      }
    ],
    safetyNote: '高阶词汇样例。'
  },
  {
    id: 'postgrad-reading-persistence-001',
    exam: 'postgrad',
    section: 'reading',
    title: '考研阅读样例：坚持与长期成长',
    source: 'self-built',
    difficulty: 'standard',
    estimatedMinutes: 12,
    skills: ['长难句', '阅读定位', '作者态度'],
    passage:
      'Progress in demanding fields is rarely the result of sudden inspiration alone. It more often grows from repeated attempts, careful correction, and the ability to keep working when early results appear unimpressive. For learners preparing for a high-stakes examination, persistence is useful only when it is paired with reflection.',
    questions: [
      {
        id: 'q1',
        type: 'multiple_choice',
        stem: 'According to the passage, persistence is most useful when it is combined with ____.',
        options: {
          A: 'quick inspiration',
          B: 'public praise',
          C: 'careful reflection',
          D: 'longer breaks'
        },
        answer: 'C',
        explanation: '末句指出 persistence 需要 paired with reflection。',
        skills: ['阅读定位', '同义替换']
      },
      {
        id: 'q2',
        type: 'multiple_choice',
        stem: 'The author is mainly discussing ____.',
        options: {
          A: 'the limits of examination systems',
          B: 'the relationship between effort and improvement',
          C: 'the danger of correcting mistakes',
          D: 'the value of sudden inspiration'
        },
        answer: 'B',
        explanation: '全文围绕反复尝试、修正和持续努力如何带来成长。',
        skills: ['主旨题', '作者意图']
      }
    ],
    safetyNote: '自建考研风格样例，不冒充官方真题。'
  },
  {
    id: 'postgrad-translation-foundation-002',
    exam: 'postgrad',
    section: 'translation',
    title: '考研翻译·基础｜长句拆主干',
    source: 'generated-sample',
    difficulty: 'foundation',
    estimatedMinutes: 10,
    skills: ['翻译拆句', '主干提取', '语序调整'],
    questions: [
      {
        id: 'q1',
        type: 'translation',
        stem: 'Translate: It is the repeated review of mistakes, rather than longer hours alone, that helps candidates improve accuracy.',
        skills: ['翻译拆句']
      }
    ],
    safetyNote: '翻译练习为自建样例。'
  },
  {
    id: 'postgrad-newformat-standard-003',
    exam: 'postgrad',
    section: 'new-format',
    title: '考研新题型·标准｜段落排序逻辑',
    source: 'generated-sample',
    difficulty: 'standard',
    estimatedMinutes: 12,
    skills: ['新题型逻辑', '段落衔接', '信息匹配'],
    questions: [
      {
        id: 'q1',
        type: 'multiple_choice',
        stem: 'Which clue best helps order paragraphs in new-format questions?',
        options: {
          A: 'random keywords',
          B: 'logical connectors and pronoun references',
          C: 'longest sentence first',
          D: 'alphabetical order'
        },
        answer: 'B',
        skills: ['新题型逻辑']
      }
    ],
    safetyNote: '新题型逻辑训练样例。'
  },
  {
    id: 'postgrad-writing-advanced-004',
    exam: 'postgrad',
    section: 'writing',
    title: '考研写作·进阶｜大作文论证链',
    source: 'generated-sample',
    difficulty: 'advanced',
    estimatedMinutes: 25,
    skills: ['大作文', '论证链', '素材迁移'],
    prompt: 'Write about whether persistence or method matters more in exam preparation.',
    questions: [
      {
        id: 'q1',
        type: 'essay',
        stem: '完成一段主体段：观点句 + 原因 + 例子 + 小结。',
        skills: ['论证链', '素材迁移']
      }
    ],
    safetyNote: '写作素材为生成样例。'
  },
  {
    id: 'ielts-speaking-focus-place-001',
    exam: 'ielts',
    section: 'speaking',
    title: '雅思口语样例：帮助专注的地点',
    source: 'self-built',
    difficulty: 'standard',
    estimatedMinutes: 6,
    skills: ['Part 2 展开', '连贯表达', '例子细节'],
    prompt: 'Describe a place that helped you focus during exam preparation.',
    questions: [
      {
        id: 'q1',
        type: 'short_answer',
        stem: 'Prepare a 1-2 minute answer with place, reason, example, and feeling.',
        skills: ['口语结构', '流利度']
      }
    ],
    safetyNote: '口语题为自建话题，可用于生成示范回答和反馈。'
  },
  {
    id: 'ielts-reading-foundation-002',
    exam: 'ielts',
    section: 'reading',
    title: '雅思阅读·基础｜定位词训练',
    source: 'generated-sample',
    difficulty: 'foundation',
    estimatedMinutes: 10,
    skills: ['定位词', 'TRUE/FALSE/NG', '同义替换'],
    passage: 'Many learners improve reading scores by marking keywords before they read the full passage in detail.',
    questions: [
      {
        id: 'q1',
        type: 'tfng',
        stem: 'Marking keywords can help learners improve reading scores.',
        answer: 'TRUE',
        skills: ['TRUE/FALSE/NG']
      }
    ],
    safetyNote: '雅思阅读基础样例。'
  },
  {
    id: 'ielts-listening-standard-003',
    exam: 'ielts',
    section: 'listening',
    title: '雅思听力·标准｜Section 1 数字信息',
    source: 'generated-sample',
    difficulty: 'standard',
    estimatedMinutes: 12,
    skills: ['数字信息', '拼写', '场景词'],
    transcript: 'The workshop starts at 9:15 on Room 204, and the fee is 45 pounds.',
    questions: [
      {
        id: 'q1',
        type: 'fill_blank',
        stem: 'Workshop time: ____',
        answer: '9:15',
        skills: ['数字信息']
      },
      {
        id: 'q2',
        type: 'fill_blank',
        stem: 'Room number: ____',
        answer: '204',
        skills: ['拼写']
      }
    ],
    safetyNote: '雅思听力短脚本样例。'
  },
  {
    id: 'ielts-vocabulary-advanced-004',
    exam: 'ielts',
    section: 'vocabulary',
    title: '雅思词汇·进阶｜学术同替',
    source: 'generated-sample',
    difficulty: 'advanced',
    estimatedMinutes: 8,
    skills: ['学术词汇', '同义替换', '写作口语迁移'],
    questions: [
      {
        id: 'q1',
        type: 'multiple_choice',
        stem: 'Replace "show" in academic context.',
        options: { A: 'demonstrate', B: 'look', C: 'watch', D: 'see' },
        answer: 'A',
        skills: ['学术词汇']
      }
    ],
    safetyNote: '雅思词汇进阶样例。'
  },
  {
    id: 'ielts-mini-cambridge-listening-001',
    exam: 'ielts',
    section: 'listening',
    title: '雅思 Mini 听力套题：Cambridge IELTS 4-6',
    source: 'local-import',
    difficulty: 'standard',
    estimatedMinutes: 180,
    skills: ['Section 1-4', '定位听力', '数字信息', '同义替换'],
    prompt: 'Use the imported IELTS Mini listening tracks to schedule full-test listening practice.',
    questions: [
      {
        id: 'resource-index',
        type: 'short_answer',
        stem: '选择一套 Cambridge IELTS 4-6 听力 Test，完成四个 Section 后记录错因、定位词和需要复听的时间点。',
        skills: ['听力复盘', '错因归类', '精听']
      }
    ],
    safetyNote: '本地导入资料仅作为资源索引展示，公开提交前需补充来源、授权或替换为自建材料。'
  },
  {
    id: 'ielts-mini-writing-pack-001',
    exam: 'ielts',
    section: 'writing',
    title: '雅思 Mini 写作资料包',
    source: 'local-import',
    difficulty: 'advanced',
    estimatedMinutes: 90,
    skills: ['Task 1 图表', 'Task 2 观点展开', '范文拆解', '主题素材'],
    prompt: 'Use the imported IELTS Mini writing PDFs as reference material for task planning and feedback.',
    questions: [
      {
        id: 'resource-index',
        type: 'essay',
        stem: '从写作资料包中选择一个 Task 2 主题，输出观点框架、例证素材和一段主体段落。',
        skills: ['写作结构', '论证展开', '素材迁移']
      }
    ],
    safetyNote: '资料包内容用于本地学习演示，AI 生成讲解时应标注引用来源并避免大段复制原文。'
  },
  {
    id: 'toefl-reading-hydrothermal-vents-001',
    exam: 'toefl',
    section: 'reading',
    title: '托福阅读模拟题：深海热液喷口生态系统',
    source: 'local-import',
    difficulty: 'advanced',
    estimatedMinutes: 18,
    skills: ['词汇题', '事实信息题', '推理题', '修辞目的题', '文章总结题'],
    passage:
      'Hydrothermal vent ecosystems are deep-ocean biological communities powered by chemosynthesis rather than sunlight. The passage explains how vent environments form, how organisms such as giant tube worms survive through symbiosis, and why these ecosystems matter for astrobiology and conservation.',
    questions: [
      {
        id: 'q1',
        type: 'multiple_choice',
        stem: 'The word “thrive” in paragraph 1 is closest in meaning to ____.',
        options: {
          A: 'survive',
          B: 'reproduce',
          C: 'flourish',
          D: 'evolve'
        },
        answer: 'C',
        explanation: '“Thrive” means to grow or develop successfully, which is closest to “flourish.”',
        skills: ['词汇题', '语境判断']
      },
      {
        id: 'q2',
        type: 'multiple_choice',
        stem: 'According to paragraph 3, how do chemosynthetic bacteria obtain energy?',
        options: {
          A: 'By converting sunlight into chemical energy',
          B: 'By oxidizing inorganic compounds such as hydrogen sulfide',
          C: 'By consuming larger organisms in the vent food web',
          D: 'By absorbing heat from the hydrothermal vents'
        },
        answer: 'B',
        explanation: 'Paragraph 3 states that chemosynthetic bacteria oxidize inorganic compounds to generate energy.',
        skills: ['事实信息题', '定位']
      },
      {
        id: 'q3',
        type: 'multiple_choice',
        stem: 'According to paragraph 4, which of the following is NOT true about giant tube worms?',
        options: {
          A: 'They can grow up to 2 meters long',
          B: 'They lack a mouth and digestive system',
          C: 'They graze directly on bacterial mats for food',
          D: 'They house chemosynthetic bacteria in a trophosome'
        },
        answer: 'C',
        explanation: 'Grazing directly on bacterial mats is described as a feature of other vent organisms, not giant tube worms.',
        skills: ['否定事实信息题', '排除干扰']
      },
      {
        id: 'q4',
        type: 'multiple_choice',
        stem: 'Why does the author mention the discovery of hydrothermal vents in 1977 in paragraph 1?',
        options: {
          A: 'To explain how oceanographers first explored the Galápagos Rift',
          B: 'To contrast the conditions at vents with those in shallow water',
          C: 'To show that a long-held scientific assumption was incorrect',
          D: 'To describe the technology used to discover deep-sea organisms'
        },
        answer: 'C',
        explanation: 'The discovery is used to show that the old belief that all life depends on sunlight was overturned.',
        skills: ['修辞目的题', '段落功能']
      },
      {
        id: 'q5',
        type: 'multiple_choice',
        stem: 'What can be inferred from paragraph 5 about the origin of life on Earth?',
        options: {
          A: 'Life most likely originated in shallow, sunlit oceans',
          B: 'Early life forms may have used chemosynthesis as an energy source',
          C: 'The first organisms were similar to modern giant tube worms',
          D: 'Life could not have existed before the formation of hydrothermal vents'
        },
        answer: 'B',
        explanation: 'Because early Earth conditions may have resembled hydrothermal vents, early life may have used chemosynthesis.',
        skills: ['推理题', '信息整合']
      },
      {
        id: 'q6',
        type: 'multiple_choice',
        stem: 'Which sentence best expresses the essential information in the highlighted sentence from paragraph 5?',
        options: {
          A: 'The discovery showed that life can survive in environments without sunlight, even under extreme physical conditions and with alternative energy sources.',
          B: 'Life in complete darkness requires extreme pressures and temperatures and energy sources that do not come from the sun.',
          C: 'The existence of life in dark, high-pressure environments with non-solar energy sources was confirmed by this important discovery.',
          D: 'Life can exist in many different environments, including those that are dark, have extreme temperatures, and use energy from sources other than the sun.'
        },
        answer: 'A',
        explanation: 'Option A preserves the proof, darkness, extreme physical conditions, and non-solar energy sources.',
        skills: ['句子简化题', '核心信息']
      },
      {
        id: 'q7',
        type: 'multiple_choice',
        stem: 'Where would the inserted sentence best fit in the paragraph about chemosynthesis?',
        options: {
          A: 'First square',
          B: 'Second square',
          C: 'Third square',
          D: 'Fourth square'
        },
        answer: 'C',
        explanation: '“These chemical reactions” should follow the sentence describing how bacteria use energy to fix carbon dioxide into sugars.',
        skills: ['文本插入题', '指代衔接']
      },
      {
        id: 'q8',
        type: 'multiple_choice',
        stem: 'Complete the summary by selecting the THREE answer choices that express the most important ideas in the passage.',
        options: {
          A: 'Hydrothermal vents form at tectonic plate boundaries where superheated, mineral-rich water erupts from the Earth’s crust.',
          B: 'The discovery of vent ecosystems challenged the long-held belief that all life on Earth depends on sunlight for energy.',
          C: 'Vent ecosystems are based on chemosynthesis, a process in which bacteria use inorganic compounds to produce organic matter.',
          D: 'Giant tube worms are the largest organisms found at hydrothermal vents, growing up to 2 meters in length.',
          E: 'Many vent organisms have evolved symbiotic relationships with chemosynthetic bacteria to survive in their harsh environment.',
          F: 'Deep-sea mining operations are the only threat to the fragile hydrothermal vent ecosystems.'
        },
        answer: ['B', 'C', 'E'],
        explanation: 'B, C, and E capture the central ideas: the discovery changed assumptions, chemosynthesis supports the ecosystem, and symbiosis enables survival.',
        skills: ['文章总结题', '主旨筛选']
      }
    ],
    safetyNote: '本地导入托福风格模拟题，用于前端练习展示；不标注为官方真题。'
  },
  {
    id: 'toefl-integrated-notes-001',
    exam: 'toefl',
    section: 'writing',
    title: '托福综合写作样例：课堂笔记',
    source: 'self-built',
    difficulty: 'advanced',
    estimatedMinutes: 18,
    skills: ['听读整合', '笔记压缩', '综合写作'],
    prompt: 'Summarize how lecture notes can help students connect reading and listening information.',
    questions: [
      {
        id: 'q1',
        type: 'essay',
        stem: 'Write an integrated response using claim, evidence from reading, and evidence from lecture.',
        skills: ['综合写作', '信息整合']
      }
    ],
    safetyNote: '综合写作材料为自建演示内容，正式题库需补充授权材料。'
  },
  {
    id: 'toefl-listening-foundation-002',
    exam: 'toefl',
    section: 'listening',
    title: '托福听力·基础｜课堂指令理解',
    source: 'generated-sample',
    difficulty: 'foundation',
    estimatedMinutes: 10,
    skills: ['课堂语境', '指令理解', '笔记起点'],
    transcript: 'Before we compare the two theories, write down the main difference mentioned in the first paragraph.',
    questions: [
      {
        id: 'q1',
        type: 'multiple_choice',
        stem: 'What should students do first?',
        options: {
          A: 'Compare theories immediately',
          B: 'Write down the main difference',
          C: 'Skip the first paragraph',
          D: 'Submit the essay'
        },
        answer: 'B',
        skills: ['指令理解']
      }
    ],
    safetyNote: '托福听力基础样例。'
  },
  {
    id: 'toefl-speaking-standard-003',
    exam: 'toefl',
    section: 'speaking',
    title: '托福口语·标准｜校园情境回答',
    source: 'generated-sample',
    difficulty: 'standard',
    estimatedMinutes: 8,
    skills: ['口语结构', '观点展开', '例证'],
    prompt: 'Describe a study habit that helped you prepare for an academic task.',
    questions: [
      {
        id: 'q1',
        type: 'short_answer',
        stem: 'Prepare a 45-second structured answer with point, reason, and example.',
        skills: ['口语结构']
      }
    ],
    safetyNote: '托福口语自建话题。'
  },
  {
    id: 'toefl-reading-foundation-004',
    exam: 'toefl',
    section: 'reading',
    title: '托福阅读·基础｜事实信息定位',
    source: 'generated-sample',
    difficulty: 'foundation',
    estimatedMinutes: 12,
    skills: ['事实信息题', '定位', '词汇题'],
    passage: 'Scientists use controlled experiments because they need evidence that can be tested repeatedly under similar conditions.',
    questions: [
      {
        id: 'q1',
        type: 'multiple_choice',
        stem: 'Why do scientists use controlled experiments?',
        options: {
          A: 'To avoid collecting evidence',
          B: 'To test evidence repeatedly under similar conditions',
          C: 'To replace observation',
          D: 'To shorten research papers'
        },
        answer: 'B',
        skills: ['事实信息题']
      }
    ],
    safetyNote: '托福阅读基础样例。'
  }
];

export const questionBankItems: QuestionBankItem[] = [
  ...baseQuestionBankItems,
  ...cetImportedQuestionBankItems
];

export const questionBankSectionLabels: Record<QuestionBankSection, string> = {
  vocabulary: '词汇',
  reading: '阅读',
  listening: '听力',
  writing: '写作',
  speaking: '口语',
  translation: '翻译',
  cloze: '完形',
  'new-format': '新题型',
  quiz: '综合练习'
};

const questionBankSectionLabelsEn: Record<QuestionBankSection, string> = {
  vocabulary: 'Vocabulary',
  reading: 'Reading',
  listening: 'Listening',
  writing: 'Writing',
  speaking: 'Speaking',
  translation: 'Translation',
  cloze: 'Cloze',
  'new-format': 'New format',
  quiz: 'Integrated practice'
};

export const getQuestionBankSectionLabel = (section: QuestionBankSection, language: 'zh' | 'en') =>
  language === 'zh' ? questionBankSectionLabels[section] : questionBankSectionLabelsEn[section];

export const getQuestionBankForMode = (mode: ExamModeId) =>
  questionBankItems.filter(item => item.exam === mode);

export const getQuestionBankItemById = (id: string) =>
  questionBankItems.find(item => item.id === id);

export const getQuestionBankItemHref = (item: QuestionBankItem, mode: ExamModeId = item.exam) =>
  item.resourcePath
    ? `/question-bank/${encodeURIComponent(item.id)}?mode=${mode}`
    : null;

export const getQuestionBankSummary = (mode: ExamModeId) => {
  const items = getQuestionBankForMode(mode);
  const sections = new Set(items.map(item => item.section));
  const questionCount = items.reduce((sum, item) => sum + item.questions.length, 0);
  const minutes = items.reduce((sum, item) => sum + item.estimatedMinutes, 0);

  return {
    itemCount: items.length,
    questionCount,
    sectionCount: sections.size,
    minutes
  };
};

const getProfileKeywords = (profile: LearningProfile) =>
  new Set(
    [
      ...profile.weaknesses,
      ...profile.learningPreferences,
      profile.currentLevel,
      profile.targetScore
    ]
      .join(' ')
      .toLowerCase()
      .split(/[\s,，、。；;:：/]+/)
      .filter(Boolean)
  );

export const getRecommendedQuestionBankItems = (
  mode: ExamModeId,
  profile: LearningProfile,
  limit = 3
) => {
  const keywords = getProfileKeywords(profile);

  return getQuestionBankForMode(mode)
    .map(item => {
      const haystack = [...item.skills, item.title, item.section].join(' ').toLowerCase();
      const score = Array.from(keywords).filter(keyword => haystack.includes(keyword)).length;
      return { item, score };
    })
    .sort((a, b) => b.score - a.score || b.item.estimatedMinutes - a.item.estimatedMinutes)
    .slice(0, limit)
    .map(entry => entry.item);
};
