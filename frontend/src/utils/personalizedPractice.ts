import { buildPersonalizedPracticePrompt, buildPersonalizedPracticeRepairPrompt } from '@/data/aiPrompts';
import { getExamSkillAvailability, getTrackByMode } from '@/data/englishLearning';
import { getVocabularyEntries } from '@/data/vocabulary';
import type { SelectedPathItem } from '@/types/dailyStudyTask';
import type { ExamModeId, LearningProfile, PracticeRecord, PracticeSection, StudyPathPlan } from '@/types/learning';
import type {
  PersonalizedPracticeAnswers,
  PersonalizedPracticeDifficulty,
  PersonalizedPracticeDimension,
  PersonalizedPracticeQuestion,
  PersonalizedPracticeQuestionType,
  PersonalizedReadingPracticeMode,
  PersonalizedPracticeSection,
  PersonalizedPracticeSet
} from '@/types/personalizedPractice';
import { generateAiText } from '@/utils/aiClient';
import { parseAiJson } from '@/utils/parseAiJson';
import { analyzePracticeTrend, buildPracticeTrendPromptContext } from '@/utils/practiceAnalytics';
import { getRecentPracticeRecords } from '@/utils/practiceRecords';
import { getWeakDimensions } from '@/utils/studyPlanning';

export const PERSONALIZED_PRACTICE_QUESTION_OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

const clampQuestionCount = (count: number) => Math.max(1, Math.min(10, Math.round(count)));

const defaultQuestionCountByMinutes = (minutes: number) => {
  if (minutes <= 10) return 4;
  if (minutes <= 20) return 6;
  if (minutes <= 30) return 8;
  return 10;
};

export const getPersonalizedPracticeQuestionCount = clampQuestionCount;

export const getDefaultPersonalizedPracticeQuestionCount = (minutes: number) =>
  clampQuestionCount(defaultQuestionCountByMinutes(minutes));

const estimateMinutesFromQuestionCount = (questionCount: number) =>
  Math.max(5, Math.min(60, clampQuestionCount(questionCount) * 3));

const inferPostgradReadingTrack = (profile: LearningProfile) =>
  /英二|英语二|english\s*ii|english2/i.test(`${profile.note} ${profile.currentLevel} ${profile.studyPace}`)
    ? 'english2'
    : 'english1';

const getReadingDrillMaxTokens = (mode: ExamModeId, profile: LearningProfile) => {
  if (mode === 'cet4') return 2300;
  if (mode === 'cet6') return 2700;
  if (mode === 'postgrad') return inferPostgradReadingTrack(profile) === 'english2' ? 2600 : 2900;
  if (mode === 'toefl') return 3400;
  return 4200;
};

export const getAllowedPersonalizedSections = (mode: ExamModeId): PersonalizedPracticeSection[] => {
  const availability = getExamSkillAvailability(mode);
  const sections: PersonalizedPracticeSection[] = ['vocabulary', 'grammar', 'reading', 'writing'];

  if (availability.translation) sections.push('translation');
  if (availability.listening) sections.push('listening');
  if (availability.speaking) sections.push('speaking');

  return sections;
};

export const getSelectablePersonalizedSections = (mode: ExamModeId): PersonalizedPracticeSection[] => {
  if (mode === 'ielts' || mode === 'toefl') return ['vocabulary', 'reading'];
  return ['vocabulary', 'reading', 'translation'];
};

const resolveRequestedSections = (
  mode: ExamModeId,
  requestedSections?: PersonalizedPracticeSection[]
): PersonalizedPracticeSection[] => {
  const selectable = getSelectablePersonalizedSections(mode);
  const requested = requestedSections?.filter((section) => selectable.includes(section)) ?? [];
  return requested.length > 0 ? Array.from(new Set(requested)) : selectable;
};

const sectionToDimension = (section: PersonalizedPracticeSection): PersonalizedPracticeDimension => {
  if (section === 'vocabulary') return 'vocabulary';
  if (section === 'grammar') return 'grammar';
  if (section === 'listening') return 'listening';
  if (section === 'writing' || section === 'speaking') return 'writing';
  if (section === 'translation') return 'writing';
  return 'reading';
};

const toDifficulty = (value: unknown, fallback: Exclude<PersonalizedPracticeDifficulty, 'mixed'>) => {
  if (value === 'easy' || value === 'medium' || value === 'hard') return value;
  return fallback;
};

const normalizeString = (value: unknown, fallback = '') =>
  typeof value === 'string' && value.trim() ? value.trim() : fallback;

const normalizeAnswer = (answer: unknown): string | string[] => {
  if (Array.isArray(answer)) {
    return answer.map((item) => String(item).trim()).filter(Boolean);
  }
  return String(answer ?? '').trim();
};

const simulatedSource = (section: PersonalizedPracticeSection, difficulty: string, variant = 1) =>
  `AI-${difficulty === 'easy' ? 'Foundation' : difficulty === 'hard' ? 'Advanced' : 'Standard'}-${section}-${String(
    variant
  ).padStart(2, '0')}`;

const stableHash = (value: string) => {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
  }
  return hash;
};

type TemplateQuestion = Omit<PersonalizedPracticeQuestion, 'id' | 'section' | 'dimension' | 'sourceFile'> & {
  section: PersonalizedPracticeSection;
};

type VocabularySeed = {
  word: string;
  meaning: string;
};

const optionIds = ['A', 'B', 'C', 'D'] as const;

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const hasWordBoundaryMatch = (text: string, word: string) => {
  if (!word.trim()) return false;
  return new RegExp(`(^|[^A-Za-z])${escapeRegExp(word)}([^A-Za-z]|$)`, 'i').test(text);
};

const textFingerprint = (value: string) =>
  value
    .toLowerCase()
    .replace(/[.,!?;:'"“”‘’()\[\]{}，。！？；：、]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

const containsEnglishWord = (value: string) => /[A-Za-z]{2,}/.test(value);

const isMetadataOnlyVocabularyContext = (value?: string) => {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) return false;
  return /^(target|word|vocab|vocabulary)\s*[:=]\s*[A-Za-z][A-Za-z-]*$/i.test(trimmed);
};

const buildVocabularySentence = (word: string, seed = 0) => {
  const templates = [
    `The article uses ${word} to explain an academic idea.`,
    `The report gives a clear example of ${word} in context.`,
    `Students should understand how ${word} changes the meaning of the sentence.`,
    `The passage connects ${word} with the writer's main argument.`,
    `This sentence shows how ${word} is used in formal English.`
  ];
  return templates[Math.abs(stableHash(`${word}:${seed}`)) % templates.length];
};

const extractVocabularyTarget = (question: PersonalizedPracticeQuestion, vocabularySeeds: VocabularySeed[]) => {
  const visibleText = [question.stem, question.context ?? ''].join(' ');
  const seedMatch = vocabularySeeds.find((seed) => hasWordBoundaryMatch(visibleText, seed.word));
  if (seedMatch) return seedMatch.word;

  const metadataMatch = String(question.context ?? '').match(
    /^(?:target|word|vocab|vocabulary)\s*[:=]\s*([A-Za-z][A-Za-z-]*)$/i
  );
  if (metadataMatch?.[1]) return metadataMatch[1];

  const englishMatch = visibleText.match(/[A-Za-z][A-Za-z-]{2,}/);
  return englishMatch?.[0] ?? '';
};

const buildVocabularySeeds = (mode: ExamModeId, seed: number, count = 18): VocabularySeed[] =>
  getVocabularyEntries(mode)
    .map((entry, index) => ({
      entry,
      rank: stableHash(`${seed}:${mode}:${entry.word}:${index}`)
    }))
    .sort((a, b) => a.rank - b.rank)
    .slice(0, count)
    .map(({ entry }) => ({ word: entry.word, meaning: entry.meaning }));

const buildVocabularyTemplateQuestions = (
  mode: ExamModeId,
  seed: number,
  language: 'zh' | 'en',
  count: number
): TemplateQuestion[] => {
  const entries = getVocabularyEntries(mode);
  if (entries.length < 4) return [];

  const rankedEntries = entries
    .map((entry, index) => ({
      entry,
      rank: stableHash(`${seed}:${mode}:target:${entry.word}:${index}`)
    }))
    .sort((a, b) => a.rank - b.rank)
    .slice(0, count);

  return rankedEntries.map(({ entry }, itemIndex) => {
    const distractors = entries
      .filter((candidate) => candidate.word !== entry.word)
      .map((candidate, index) => ({
        entry: candidate,
        rank: stableHash(`${seed}:${entry.word}:distractor:${candidate.word}:${index}`)
      }))
      .sort((a, b) => a.rank - b.rank)
      .slice(0, 3)
      .map((item) => item.entry);
    const choices = [entry, ...distractors]
      .map((candidate) => ({
        word: candidate.word,
        meaning: candidate.meaning,
        rank: stableHash(`${seed}:${entry.word}:choice:${candidate.word}`)
      }))
      .sort((a, b) => a.rank - b.rank);
    const answerIndex = Math.max(
      0,
      choices.findIndex((choice) => choice.word === entry.word)
    );
    const difficulty: Exclude<PersonalizedPracticeDifficulty, 'mixed'> =
      itemIndex % 5 === 0 ? 'hard' : itemIndex % 2 === 0 ? 'medium' : 'easy';

    return {
      section: 'vocabulary',
      difficulty,
      questionType: 'single_choice',
      stem:
        language === 'zh'
          ? `选择 ${entry.word} 在句中的中文含义。`
          : `Choose the closest Chinese meaning of ${entry.word}.`,
      context: buildVocabularySentence(entry.word, seed + itemIndex),
      options: choices.map((choice, index) => ({
        id: optionIds[index] ?? `O${index + 1}`,
        text: choice.meaning
      })),
      answer: optionIds[answerIndex] ?? 'A',
      explanation:
        language === 'zh' ? `${entry.word} 的核心含义是：${entry.meaning}。` : `${entry.word} means: ${entry.meaning}.`,
      estimatedMinutes: 2
    };
  });
};

const templatePool: TemplateQuestion[] = [
  {
    section: 'vocabulary',
    difficulty: 'easy',
    questionType: 'single_choice',
    stem: '选择与 replace 最接近的同义表达。',
    context: 'AI 生成练习题，非官方真题。',
    options: [
      { id: 'A', text: 'take the place of' },
      { id: 'B', text: 'look after' },
      { id: 'C', text: 'give up' },
      { id: 'D', text: 'turn down' }
    ],
    answer: 'A',
    explanation: 'replace 表示“替代、取代”，最接近 take the place of。',
    estimatedMinutes: 2
  },
  {
    section: 'vocabulary',
    difficulty: 'medium',
    questionType: 'single_choice',
    stem: 'The word “significant” in academic writing is closest to:',
    options: [
      { id: 'A', text: 'ordinary' },
      { id: 'B', text: 'important' },
      { id: 'C', text: 'recent' },
      { id: 'D', text: 'private' }
    ],
    answer: 'B',
    explanation: 'significant 常表示“重要的、显著的”，不是“普通的”。',
    estimatedMinutes: 2
  },
  {
    section: 'vocabulary',
    difficulty: 'hard',
    questionType: 'single_choice',
    stem: 'In academic reading, “mitigate” is closest in meaning to:',
    options: [
      { id: 'A', text: 'reduce the effect of' },
      { id: 'B', text: 'make public' },
      { id: 'C', text: 'argue against' },
      { id: 'D', text: 'look for evidence' }
    ],
    answer: 'A',
    explanation: 'mitigate 表示“缓和、减轻影响”，最接近 reduce the effect of。',
    estimatedMinutes: 2
  },
  {
    section: 'vocabulary',
    difficulty: 'easy',
    questionType: 'fill_blank',
    stem: '根据中文填写单词：The result was very ____（清楚的，明显的）.',
    options: [],
    answer: 'clear',
    explanation: 'clear 可以表示“清楚的、明显的”，适合基础词汇语境。',
    estimatedMinutes: 2
  },
  {
    section: 'vocabulary',
    difficulty: 'medium',
    questionType: 'single_choice',
    stem: '选择与 “be likely to” 意思最接近的表达。',
    options: [
      { id: 'A', text: 'be able to' },
      { id: 'B', text: 'be expected to' },
      { id: 'C', text: 'be forced to' },
      { id: 'D', text: 'be afraid to' }
    ],
    answer: 'B',
    explanation: 'be likely to 表示“有可能、预计会”，与 be expected to 最接近。',
    estimatedMinutes: 2
  },
  {
    section: 'grammar',
    difficulty: 'medium',
    questionType: 'single_choice',
    stem: '选择句子主干：Although the data collected in 2020 was limited, the trend remained clear.',
    options: [
      { id: 'A', text: 'Although the data was limited' },
      { id: 'B', text: 'the data collected in 2020' },
      { id: 'C', text: 'the trend remained clear' },
      { id: 'D', text: 'collected in 2020 was limited' }
    ],
    answer: 'C',
    explanation: 'Although 引导让步从句，主句主干是 the trend remained clear。',
    estimatedMinutes: 3
  },
  {
    section: 'grammar',
    difficulty: 'easy',
    questionType: 'fill_blank',
    stem: '填入正确形式：The number of students ____ increased since 2020.',
    options: [],
    answer: 'has',
    explanation: '主语是 The number，谓语用单数 has increased。',
    estimatedMinutes: 2
  },
  {
    section: 'grammar',
    difficulty: 'hard',
    questionType: 'single_choice',
    stem: '选择句中 “which” 指代的对象：The policy reduced costs, which surprised many researchers.',
    options: [
      { id: 'A', text: 'the policy itself' },
      { id: 'B', text: 'the fact that costs were reduced' },
      { id: 'C', text: 'many researchers' },
      { id: 'D', text: 'future research costs' }
    ],
    answer: 'B',
    explanation: 'which 在非限制性定语从句中可指代前面整件事，即“成本下降这件事”。',
    estimatedMinutes: 3
  },
  {
    section: 'grammar',
    difficulty: 'easy',
    questionType: 'single_choice',
    stem: '选择正确连接词：I reviewed the passage carefully, ____ I still missed the detail.',
    options: [
      { id: 'A', text: 'because' },
      { id: 'B', text: 'so' },
      { id: 'C', text: 'but' },
      { id: 'D', text: 'if' }
    ],
    answer: 'C',
    explanation: '前后意思转折：认真复盘但仍漏细节，应使用 but。',
    estimatedMinutes: 2
  },
  {
    section: 'reading',
    difficulty: 'medium',
    questionType: 'single_choice',
    stem: '根据定位词判断，题干出现 “main reason”，优先回原文寻找哪类信号？',
    options: [
      { id: 'A', text: '时间顺序词' },
      { id: 'B', text: '因果表达' },
      { id: 'C', text: '数字单位' },
      { id: 'D', text: '让步转折' }
    ],
    answer: 'B',
    explanation: 'main reason 对应原因定位，应优先寻找 because, due to, lead to 等因果表达。',
    estimatedMinutes: 3
  },
  {
    section: 'reading',
    difficulty: 'hard',
    questionType: 'single_choice',
    stem: '如果原文说 “not all experts agree”，选项 “experts have reached a consensus” 应判断为：',
    options: [
      { id: 'A', text: '正确' },
      { id: 'B', text: '相反' },
      { id: 'C', text: '无关' },
      { id: 'D', text: '信息不足' }
    ],
    answer: 'B',
    explanation: 'not all agree 表示并未形成一致意见，consensus 与原文意思相反。',
    estimatedMinutes: 3
  },
  {
    section: 'reading',
    difficulty: 'easy',
    questionType: 'single_choice',
    stem: '题干问 “when did the change begin”，原文定位时应优先关注：',
    options: [
      { id: 'A', text: '时间表达' },
      { id: 'B', text: '态度形容词' },
      { id: 'C', text: '例子列表' },
      { id: 'D', text: '结论句' }
    ],
    answer: 'A',
    explanation: 'when 对应时间定位，应先找年份、时期、before/after 等时间表达。',
    estimatedMinutes: 2
  },
  {
    section: 'reading',
    difficulty: 'medium',
    questionType: 'single_choice',
    stem: '原文说 “rarely used before the 1990s”，选项 “widely used before the 1990s” 属于：',
    options: [
      { id: 'A', text: '同义替换' },
      { id: 'B', text: '极性相反' },
      { id: 'C', text: '范围缩小' },
      { id: 'D', text: '无中生有' }
    ],
    answer: 'B',
    explanation: 'rarely used 与 widely used 方向相反，属于极性相反。',
    estimatedMinutes: 3
  },
  {
    section: 'reading',
    difficulty: 'hard',
    questionType: 'short_answer',
    stem: '用中文说明：遇到 “however” 后的句子，为什么常是判断题重点？',
    answer: 'however 后通常引出转折后的真实立场或限制条件，容易改写成正确或相反选项。',
    explanation: '判断题常考转折后的核心信息，不能只看转折前的铺垫。',
    estimatedMinutes: 4
  },
  {
    section: 'listening',
    difficulty: 'medium',
    questionType: 'single_choice',
    stem: '听力脚本中 “I was going to choose Monday, but Friday works better.” 最终选择是哪天？',
    options: [
      { id: 'A', text: 'Monday' },
      { id: 'B', text: 'Wednesday' },
      { id: 'C', text: 'Friday' },
      { id: 'D', text: 'Sunday' }
    ],
    answer: 'C',
    explanation: 'but 后面常给出修正后的最终信息，最终选择 Friday。',
    estimatedMinutes: 3
  },
  {
    section: 'listening',
    difficulty: 'easy',
    questionType: 'single_choice',
    stem: '听到 “not Tuesday, the appointment is on Thursday” 时，正确日期是：',
    options: [
      { id: 'A', text: 'Tuesday' },
      { id: 'B', text: 'Thursday' },
      { id: 'C', text: 'Saturday' },
      { id: 'D', text: 'Sunday' }
    ],
    answer: 'B',
    explanation: 'not Tuesday 否定旧信息，后面的 Thursday 才是最终答案。',
    estimatedMinutes: 2
  },
  {
    section: 'listening',
    difficulty: 'hard',
    questionType: 'fill_blank',
    stem: '听力拼写训练：The meeting will be held in the ____ hall.（答案：central）',
    options: [],
    answer: 'central',
    explanation: '注意 central 的拼写，听到 /tr/ 音时不要漏写 t。',
    estimatedMinutes: 3
  },
  {
    section: 'writing',
    difficulty: 'medium',
    questionType: 'rewrite',
    stem: '改写句子，使表达更正式：Many students think online classes are useful.',
    answer: 'Many students consider online classes to be beneficial.',
    explanation: 'think 可升级为 consider，useful 可替换为 beneficial，使表达更正式。',
    estimatedMinutes: 4
  },
  {
    section: 'writing',
    difficulty: 'easy',
    questionType: 'short_answer',
    stem: '为观点 “大学生应培养自主学习能力” 写一个英文支持理由。',
    answer: 'It helps students manage time and solve problems independently.',
    explanation: '理由要直接支撑观点，并包含具体能力：时间管理和独立解决问题。',
    estimatedMinutes: 4
  },
  {
    section: 'writing',
    difficulty: 'hard',
    questionType: 'rewrite',
    stem: '改写句子，提升逻辑连接：People study online. It is convenient.',
    answer: 'People choose to study online because it offers greater convenience.',
    explanation: '把两个短句合并为 because 因果结构，表达更完整。',
    estimatedMinutes: 4
  },
  {
    section: 'writing',
    difficulty: 'medium',
    questionType: 'short_answer',
    stem: '为 “technology improves education” 写一个具体例子。',
    answer: 'For example, recorded lectures allow students to review difficult points repeatedly after class.',
    explanation: '例子应具体到学习行为，recorded lectures 和 repeatedly review 能支撑观点。',
    estimatedMinutes: 4
  },
  {
    section: 'translation',
    difficulty: 'medium',
    questionType: 'translation',
    stem: '翻译：越来越多的学生开始重视长期复习计划。',
    answer: 'More and more students are beginning to value long-term review plans.',
    explanation: '“越来越多”可译为 more and more，“重视”可译为 value。',
    estimatedMinutes: 4
  },
  {
    section: 'translation',
    difficulty: 'easy',
    questionType: 'translation',
    stem: '翻译：这个方法可以帮助学生提高阅读速度。',
    answer: 'This method can help students improve their reading speed.',
    explanation: '“帮助某人做某事”可译为 help someone do something。',
    estimatedMinutes: 3
  },
  {
    section: 'translation',
    difficulty: 'hard',
    questionType: 'translation',
    stem: '翻译：只有持续复盘错题，学习者才能发现自己的薄弱环节。',
    answer: 'Only by continuously reviewing wrong answers can learners identify their weak areas.',
    explanation: 'Only by 位于句首时主句使用部分倒装：can learners identify。',
    estimatedMinutes: 5
  },
  {
    section: 'speaking',
    difficulty: 'medium',
    questionType: 'short_answer',
    stem: '用 2 句英文回答：Describe a study habit that helps you learn efficiently.',
    answer:
      'I review my mistakes every evening. This habit helps me notice patterns and avoid repeating the same errors.',
    explanation: '口语回答应包含具体习惯和作用，避免只给抽象评价。',
    estimatedMinutes: 4
  },
  {
    section: 'speaking',
    difficulty: 'easy',
    questionType: 'short_answer',
    stem: '用 2 句英文回答：What do you usually do after class?',
    answer: 'I usually review my notes after class. If I find something difficult, I mark it and ask for help later.',
    explanation: '回答包含日常行为和补救动作，适合作为口语基础表达。',
    estimatedMinutes: 3
  },
  {
    section: 'speaking',
    difficulty: 'hard',
    questionType: 'short_answer',
    stem: '用 3 句英文回答：Describe a challenge you met while preparing for an exam.',
    answer:
      'I struggled to manage my time when several tasks came together. I solved it by setting a fixed review schedule. This helped me stay calm and make steady progress.',
    explanation: '高阶口语回答应包含问题、解决方式和结果，结构清楚。',
    estimatedMinutes: 5
  }
];

export const buildLocalPersonalizedPracticeSet = ({
  mode,
  profile,
  minutesToday,
  questionCount,
  pathItem,
  language,
  records = [],
  seed = Date.now(),
  fallbackReason,
  requestedSections
}: {
  mode: ExamModeId;
  profile: LearningProfile;
  minutesToday: number;
  questionCount: number;
  pathItem?: SelectedPathItem | null;
  language: 'zh' | 'en';
  records?: PracticeRecord[];
  seed?: number;
  fallbackReason?: string;
  requestedSections?: PersonalizedPracticeSection[];
}): PersonalizedPracticeSet => {
  const allowedSections = resolveRequestedSections(mode, requestedSections);
  const normalizedQuestionCount = clampQuestionCount(questionCount);
  const weak = getWeakDimensions(profile, 3);
  const weakText = weak.map((item) => item.label).join(' / ');
  const trendBySection = new Map(
    allowedSections
      .map((section) => {
        const trend = analyzePracticeTrend({
          examType: mode,
          section: section as PracticeSection,
          records,
          profile
        });
        return trend ? [section, trend] : null;
      })
      .filter((item): item is [PersonalizedPracticeSection, NonNullable<ReturnType<typeof analyzePracticeTrend>>] =>
        Boolean(item)
      )
  );
  const dynamicVocabularyTemplates = allowedSections.includes('vocabulary')
    ? buildVocabularyTemplateQuestions(mode, seed, language, Math.max(normalizedQuestionCount * 3, 18))
    : [];
  const usable = [...dynamicVocabularyTemplates, ...templatePool].filter((item) =>
    allowedSections.includes(item.section)
  );
  const sorted = usable
    .map((item, index) => {
      const searchable =
        `${item.section} ${sectionToDimension(item.section)} ${item.difficulty} ${item.stem}`.toLowerCase();
      const keywordHit = pathItem?.keywords.some((keyword) => searchable.includes(String(keyword).toLowerCase()))
        ? 1
        : 0;
      const trend = trendBySection.get(item.section);
      const difficultyHit = trend?.recommendedDifficulty === item.difficulty ? 1 : 0;
      const weakHit = weak.some((weakItem) => searchable.includes(String(weakItem.key ?? weakItem.label).toLowerCase()))
        ? 1
        : 0;

      return {
        item,
        score: keywordHit * 4 + weakHit * 3 + difficultyHit * 2,
        tieBreaker: stableHash(`${seed}:${mode}:${pathItem?.id ?? 'free'}:${index}:${item.stem}`)
      };
    })
    .sort((a, b) => b.score - a.score || a.tieBreaker - b.tieBreaker)
    .map((entry) => entry.item);
  const rotation = sorted.length
    ? stableHash(`${seed}:${mode}:${pathItem?.id ?? 'free'}:${minutesToday}`) % sorted.length
    : 0;
  const rotated = sorted.slice(rotation).concat(sorted.slice(0, rotation));
  const questions: PersonalizedPracticeQuestion[] = Array.from({ length: normalizedQuestionCount }, (_, index) => {
    const template = rotated[index % rotated.length];
    const difficulty = toDifficulty(template.difficulty, 'medium');
    const variant = (stableHash(`${template.section}:${template.stem}:${index}:${seed}`) % 97) + 1;
    return {
      ...template,
      id: `q${index + 1}`,
      section: template.section,
      dimension: sectionToDimension(template.section),
      difficulty,
      sourceFile: simulatedSource(template.section, difficulty, variant),
      context:
        template.context || `模拟题源：${simulatedSource(template.section, difficulty, variant)} · 难度：${difficulty}`
    };
  });

  return {
    title:
      language === 'zh'
        ? `AI 个性化加练 · ${pathItem?.title ?? weak[0]?.label ?? '综合提升'}`
        : `AI personalized practice · ${pathItem?.title ?? weak[0]?.label ?? 'Mixed skills'}`,
    examType: mode,
    minutesBudget: minutesToday,
    difficulty: 'mixed',
    focusDimensions: Array.from(new Set(questions.map((item) => item.dimension))).slice(0, 3),
    questions,
    coachNote:
      language === 'zh'
        ? `本地模板练习题，非官方真题。本组围绕 ${weakText || '当前画像'} 和今日路径生成。`
        : `Local template practice, not official exam material. This set targets ${weakText || 'your current profile'}.`,
    generatedBy: 'local',
    fallbackReason
  };
};

const normalizeQuestion = (
  raw: Partial<PersonalizedPracticeQuestion>,
  index: number,
  allowedSections: PersonalizedPracticeSection[],
  fallback: PersonalizedPracticeQuestion
): PersonalizedPracticeQuestion => {
  const section = allowedSections.includes(raw.section as PersonalizedPracticeSection)
    ? (raw.section as PersonalizedPracticeSection)
    : fallback.section;
  const questionType = [
    'single_choice',
    'multiple_choice',
    'fill_blank',
    'short_answer',
    'rewrite',
    'translation'
  ].includes(String(raw.questionType))
    ? (raw.questionType as PersonalizedPracticeQuestionType)
    : fallback.questionType;
  const options = Array.isArray(raw.options)
    ? raw.options
        .map((option) => ({
          id: normalizeString(option?.id),
          text: normalizeString(option?.text)
        }))
        .filter((option) => option.id && option.text)
        .slice(0, 4)
    : fallback.options;
  const optionTranslations = Array.isArray(raw.optionTranslations)
    ? raw.optionTranslations
        .map((option) => ({
          id: normalizeString(option?.id),
          text: normalizeString(option?.text)
        }))
        .filter((option) => option.id && option.text)
        .slice(0, 4)
    : fallback.optionTranslations;
  const difficulty = toDifficulty(raw.difficulty, fallback.difficulty);
  const answer = normalizeAnswer(raw.answer ?? fallback.answer);
  const answerText = typeof answer === 'string' ? answer.trim() : '';
  const optionIdAnswer = answerText.match(/^[（(]?\s*([A-D])(?:\s*[).、:：]|$)/i)?.[1]?.toUpperCase();
  const optionTextAnswer =
    questionType === 'single_choice' && answerText
      ? (options ?? []).find((option) => textFingerprint(option.text) === textFingerprint(answerText))?.id
      : undefined;
  const normalizedSingleChoiceAnswer = optionIdAnswer || optionTextAnswer || answerText.toUpperCase();

  return {
    id: normalizeString(raw.id, `q${index + 1}`),
    section,
    dimension: sectionToDimension(section),
    difficulty,
    questionType,
    stem: normalizeString(raw.stem, fallback.stem),
    context: normalizeString(raw.context, fallback.context || ''),
    contextTranslation: normalizeString(raw.contextTranslation, fallback.contextTranslation || ''),
    stemTranslation: normalizeString(raw.stemTranslation, fallback.stemTranslation || ''),
    optionTranslations,
    evidenceQuote: normalizeString(raw.evidenceQuote, fallback.evidenceQuote || ''),
    sourceFile: normalizeString(raw.sourceFile, fallback.sourceFile || simulatedSource(section, difficulty)),
    options,
    answer: questionType === 'single_choice' && typeof answer === 'string' ? normalizedSingleChoiceAnswer : answer,
    explanation: normalizeString(raw.explanation, fallback.explanation),
    estimatedMinutes: Math.max(1, Math.min(8, Math.round(Number(raw.estimatedMinutes ?? fallback.estimatedMinutes))))
  };
};

const isPlaceholderText = (value: string) => {
  const trimmed = value.trim();
  if (!trimmed) return true;
  return (
    /^\{+\s*[\w.-]+\s*\}+$/i.test(trimmed) ||
    /\{\{\s*[\w.-]+\s*\}\}/.test(trimmed) ||
    /^(string|title|stem|context|question|answer)$/i.test(trimmed)
  );
};

const isGenericVocabularyStem = (stem: string) => {
  const compact = stem.replace(/\s+/g, '').toLowerCase();
  return (
    compact === 'vocabulary' ||
    compact === '下列单词的中文意思是什么?' ||
    compact === '下列单词的中文意思是什么？' ||
    compact === '下列单词的中文意思是什么' ||
    /^下列单词的中文意思/.test(compact)
  );
};

const questionFingerprint = (question: PersonalizedPracticeQuestion) =>
  textFingerprint(
    [
      question.section,
      question.questionType,
      question.stem,
      ...(question.options ?? []).map((option) => option.text)
    ].join(' ')
  );

const hasSeedVocabularyTarget = (question: PersonalizedPracticeQuestion, vocabularySeeds: VocabularySeed[]) => {
  const visibleQuestionText = [
    question.stem,
    isMetadataOnlyVocabularyContext(question.context) ? '' : (question.context ?? '')
  ].join(' ');
  if (vocabularySeeds.some((seed) => hasWordBoundaryMatch(visibleQuestionText, seed.word))) {
    return true;
  }
  return /[A-Za-z]{3,}/.test(visibleQuestionText);
};

const isChineseOnlyVocabularyQuestion = (question: PersonalizedPracticeQuestion) => {
  const visibleQuestionText = [
    question.stem,
    isMetadataOnlyVocabularyContext(question.context) ? '' : (question.context ?? '')
  ].join(' ');
  const optionsText = (question.options ?? []).map((option) => option.text).join(' ');
  return !containsEnglishWord(visibleQuestionText) && !containsEnglishWord(optionsText);
};

const normalizeVocabularyQuestionDisplay = (
  question: PersonalizedPracticeQuestion,
  index: number,
  vocabularySeeds: VocabularySeed[]
): PersonalizedPracticeQuestion => {
  if (question.section !== 'vocabulary') return question;

  const target = extractVocabularyTarget(question, vocabularySeeds);
  if (!target) return question;

  const stemHasTarget = hasWordBoundaryMatch(question.stem, target);
  const nextContext =
    !question.context ||
    isMetadataOnlyVocabularyContext(question.context) ||
    !hasWordBoundaryMatch(question.context, target)
      ? buildVocabularySentence(target, index)
      : question.context;

  return {
    ...question,
    stem: stemHasTarget ? question.stem : `选择 ${target} 在句中的中文含义。`,
    context: nextContext
  };
};

const isLowQualityQuestion = (question: PersonalizedPracticeQuestion, vocabularySeeds: VocabularySeed[]) => {
  if (isPlaceholderText(question.stem)) return true;
  if (question.context && isPlaceholderText(question.context)) return true;
  if (question.sourceFile && isPlaceholderText(question.sourceFile)) return true;
  if (isPlaceholderText(question.explanation)) return true;

  if (question.questionType === 'single_choice') {
    const optionTexts = question.options?.map((option) => textFingerprint(option.text)).filter(Boolean) ?? [];
    if (optionTexts.length !== 4) return true;
    if (new Set(optionTexts).size !== optionTexts.length) return true;
    if (!optionTexts.some((_, index) => optionIds[index] === question.answer)) return true;
  }

  if (question.section === 'vocabulary') {
    if (isGenericVocabularyStem(question.stem)) return true;
    if (isChineseOnlyVocabularyQuestion(question)) return true;
    if (!hasSeedVocabularyTarget(question, vocabularySeeds)) return true;
  }

  if (question.section === 'reading') {
    const readingText = [
      question.context ?? '',
      question.stem,
      ...(question.options ?? []).map((option) => option.text)
    ].join(' ');
    if (!containsEnglishWord(question.context ?? '')) return true;
    if (!containsEnglishWord(readingText)) return true;
  }

  return false;
};

export const normalizePersonalizedPracticeSet = (
  raw: unknown,
  fallback: PersonalizedPracticeSet,
  allowedSections: PersonalizedPracticeSection[],
  questionCount: number,
  vocabularySeeds: VocabularySeed[] = []
): PersonalizedPracticeSet => {
  const data = raw && typeof raw === 'object' ? (raw as Partial<PersonalizedPracticeSet>) : {};
  const rawQuestions = Array.isArray(data.questions) ? data.questions : [];
  const seen = new Set<string>();
  const questions: PersonalizedPracticeQuestion[] = [];

  rawQuestions.slice(0, questionCount).forEach((item, index) => {
    const question = normalizeVocabularyQuestionDisplay(
      normalizeQuestion(
        item as Partial<PersonalizedPracticeQuestion>,
        index,
        allowedSections,
        fallback.questions[index % fallback.questions.length]
      ),
      index,
      vocabularySeeds
    );
    const fingerprint = questionFingerprint(question);
    if (!fingerprint || seen.has(fingerprint) || isLowQualityQuestion(question, vocabularySeeds)) return;
    seen.add(fingerprint);
    questions.push(question);
  });

  if (questions.length === 0) return fallback;

  let fallbackIndex = 0;
  while (questions.length < questionCount && fallbackIndex < fallback.questions.length * 2) {
    const fallbackQuestion = fallback.questions[fallbackIndex % fallback.questions.length];
    fallbackIndex += 1;
    const fingerprint = questionFingerprint(fallbackQuestion);
    if (fingerprint && seen.has(fingerprint)) continue;
    if (fingerprint) seen.add(fingerprint);
    questions.push({
      ...fallbackQuestion,
      id: `q${questions.length + 1}`
    });
  }

  if (questions.length !== questionCount) return fallback;

  const normalizedQuestions = questions.map((question, index) => ({
    ...question,
    id: `q${index + 1}`
  }));
  const title = normalizeString(data.title, fallback.title);
  const coachNote = normalizeString(data.coachNote, fallback.coachNote);

  return {
    title: isPlaceholderText(title) ? fallback.title : title,
    examType: data.examType === fallback.examType ? data.examType : fallback.examType,
    minutesBudget: Number(data.minutesBudget) || fallback.minutesBudget,
    difficulty:
      data.difficulty === 'easy' ||
      data.difficulty === 'medium' ||
      data.difficulty === 'hard' ||
      data.difficulty === 'mixed'
        ? data.difficulty
        : fallback.difficulty,
    focusDimensions: Array.isArray(data.focusDimensions)
      ? data.focusDimensions
          .filter((item): item is PersonalizedPracticeDimension =>
            ['vocabulary', 'grammar', 'reading', 'listening', 'writing', 'strategy'].includes(String(item))
          )
          .slice(0, 4)
      : fallback.focusDimensions,
    questions: normalizedQuestions,
    coachNote: isPlaceholderText(coachNote) ? fallback.coachNote : coachNote,
    generatedBy: 'ai'
  };
};

const localizeAiFailureReason = (reason: string, language: 'zh' | 'en') => {
  if (language !== 'zh') return reason;
  if (/timed out|timeout|headers timeout/i.test(reason)) return 'AI 请求超时';
  if (/temporarily unavailable|fetch failed|network/i.test(reason)) return 'AI 服务暂不可用或网络响应过慢';
  if (/invalid response|parse|json/i.test(reason)) return 'AI 返回格式不完整';
  return reason;
};

export const generatePersonalizedPracticeSet = async ({
  mode,
  profile,
  questionCount,
  pathItem,
  plan,
  language,
  useAi,
  requestedSections,
  readingPracticeMode = 'snippet',
  aiUnavailableReason
}: {
  mode: ExamModeId;
  profile: LearningProfile;
  questionCount: number;
  pathItem?: SelectedPathItem | null;
  plan?: StudyPathPlan | null;
  language: 'zh' | 'en';
  useAi: boolean;
  requestedSections?: PersonalizedPracticeSection[];
  readingPracticeMode?: PersonalizedReadingPracticeMode;
  aiUnavailableReason?: string;
}): Promise<PersonalizedPracticeSet> => {
  const recentPracticeRecords = getRecentPracticeRecords(mode, 5);
  const generationSeed = Date.now();
  const normalizedQuestionCount = clampQuestionCount(questionCount);
  const minutesToday = estimateMinutesFromQuestionCount(normalizedQuestionCount);
  const fallback = buildLocalPersonalizedPracticeSet({
    mode,
    profile,
    minutesToday,
    questionCount: normalizedQuestionCount,
    pathItem,
    language,
    records: recentPracticeRecords,
    seed: generationSeed,
    requestedSections
  });
  if (!useAi) {
    return {
      ...fallback,
      fallbackReason:
        aiUnavailableReason ||
        (language === 'zh'
          ? '未检测到可用 AI 配置或后端连接，已切换到本地轮换题池。'
          : 'No usable AI configuration or backend connection was detected, so the local rotating bank was used.')
    };
  }

  const allowedSections = resolveRequestedSections(mode, requestedSections);
  const isFullReadingDrill =
    readingPracticeMode === 'full' && allowedSections.length === 1 && allowedSections[0] === 'reading';
  const aiQuestionCount = isFullReadingDrill ? normalizedQuestionCount : Math.min(normalizedQuestionCount, 4);
  const vocabularySeeds = allowedSections.includes('vocabulary') ? buildVocabularySeeds(mode, generationSeed, 20) : [];
  const track = getTrackByMode(mode);
  const weakDimensions = [
    ...getWeakDimensions(profile, 3).map((item) => `${item.label}:${item.value}`),
    ...(plan?.weakPriorities ?? []).map((item) => `${item.dimension}:${item.priority}`)
  ].slice(0, 6);
  const prompt = buildPersonalizedPracticePrompt({
    modeId: mode,
    modeName: track.name,
    targetScore: profile.targetScore,
    profile,
    weakDimensions,
    recentPracticeRecords,
    practiceTrends: buildPracticeTrendPromptContext(mode, recentPracticeRecords, profile, 3),
    currentStudyPathPhase: pathItem ?? null,
    minutesToday,
    questionCount: aiQuestionCount,
    allowedSections,
    readingPracticeMode,
    fallbackSet: fallback,
    vocabularySeeds,
    generationNonce: generationSeed,
    language
  });

  try {
    const aiTask = isFullReadingDrill ? 'ai-reading-drill-generation' : 'personalized-practice-generation';
    const maxTokens = isFullReadingDrill
      ? getReadingDrillMaxTokens(mode, profile)
      : Math.min(1100, Math.max(640, 460 + aiQuestionCount * 120));
    const timeoutMs = isFullReadingDrill ? 85000 : 65000;
    const generatedText = await generateAiText(prompt.userPrompt, {
      task: aiTask,
      systemPrompt: prompt.systemPrompt,
      responseFormat: 'json',
      maxTokens,
      temperature: 0.2,
      timeoutMs
    });
    let parsedPractice: unknown;
    try {
      parsedPractice = parseAiJson(generatedText);
    } catch (parseError) {
      const repairPrompt = buildPersonalizedPracticeRepairPrompt({
        originalPrompt: prompt.userPrompt,
        parseError: parseError instanceof Error ? parseError.message : 'Invalid JSON'
      });
      const repairedText = await generateAiText(repairPrompt.userPrompt, {
        task: aiTask,
        systemPrompt: repairPrompt.systemPrompt,
        responseFormat: 'json',
        maxTokens,
        temperature: 0.05,
        timeoutMs
      });
      parsedPractice = parseAiJson(repairedText);
    }
    const normalized = normalizePersonalizedPracticeSet(
      parsedPractice,
      fallback,
      allowedSections,
      normalizedQuestionCount,
      vocabularySeeds
    );
    if (normalized.generatedBy === 'local') {
      return {
        ...normalized,
        fallbackReason:
          language === 'zh'
            ? 'AI 返回了占位符、重复题或缺少目标词，已切换到本地轮换题池。'
            : 'AI returned placeholders, duplicate questions, or missing target words, so the local rotating bank was used.'
      };
    }
    return normalized;
  } catch (error) {
    const reason = localizeAiFailureReason(error instanceof Error ? error.message : 'AI request failed', language);
    console.warn('Personalized practice AI fallback:', reason);
    return {
      ...fallback,
      fallbackReason:
        language === 'zh'
          ? `AI 请求失败：${reason}。已切换到本地轮换题池。`
          : `AI request failed: ${reason}. The local rotating bank was used.`
    };
  }
};

const normalizeForCompare = (value: string) =>
  value
    .toLowerCase()
    .replace(/[.,!?;:'"“”‘’()\[\]{}，。！？；：、]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

export const isPersonalizedAnswerCorrect = (
  question: PersonalizedPracticeQuestion,
  answer: string | string[] | undefined
) => {
  if (Array.isArray(question.answer)) {
    const expected = question.answer.map((item) => normalizeForCompare(String(item))).sort();
    const actual = (Array.isArray(answer) ? answer : [answer ?? ''])
      .map((item) => normalizeForCompare(String(item)))
      .sort();
    return expected.length === actual.length && expected.every((item, index) => item === actual[index]);
  }

  const expected = normalizeForCompare(String(question.answer));
  const actual = normalizeForCompare(Array.isArray(answer) ? answer.join(' ') : String(answer ?? ''));
  if (!expected || !actual) return false;
  if (
    question.questionType === 'short_answer' ||
    question.questionType === 'rewrite' ||
    question.questionType === 'translation'
  ) {
    return actual === expected || (actual.length >= 8 && expected.includes(actual));
  }
  return actual === expected;
};

export const getPrimaryPracticeSection = (questions: PersonalizedPracticeQuestion[]): PracticeSection => {
  const counts = new Map<PracticeSection, number>();
  for (const question of questions) {
    const section = question.section as PracticeSection;
    counts.set(section, (counts.get(section) ?? 0) + 1);
  }
  const sorted = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  return sorted[0]?.[0] ?? 'quiz';
};

export const scorePersonalizedPractice = (practice: PersonalizedPracticeSet, answers: PersonalizedPracticeAnswers) => {
  const wrongQuestionIds: string[] = [];
  let correctCount = 0;

  for (const question of practice.questions) {
    if (isPersonalizedAnswerCorrect(question, answers[question.id])) {
      correctCount += 1;
    } else {
      wrongQuestionIds.push(question.id);
    }
  }

  return {
    totalQuestions: practice.questions.length,
    correctCount,
    wrongQuestionIds
  };
};
