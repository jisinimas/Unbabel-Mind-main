'use client';

import { useMemo, useRef, useState, type ReactNode } from 'react';
import {
  BookOpenCheck,
  CheckCircle2,
  FileQuestion,
  Languages,
  Loader2,
  RotateCcw,
  Send,
  Sparkles,
  XCircle
} from 'lucide-react';
import { generateAiText } from '@/utils/aiClient';
import { checkTokenAndWarn } from '@/utils/tokenCheck';
import { buildReadingMistakeReviewPrompt } from '@/data/aiPrompts';
import {
  aiReadingGuideDataset,
  getAiReadingGuideAlignment,
  gradeAiReadingGuideAnswers
} from '@/data/aiReadingGuide';
import type { AiReadingQuestion } from '@/types/aiReadingGuide';
import { addPracticeRecord } from '@/utils/practiceRecords';
import { loadStoredLearningProfile, saveStoredLearningProfile } from '@/utils/learningProfile';
import { adjustProfileWithPractice } from '@/utils/profileAdjustment';
import { getRecentPracticeRecords } from '@/utils/practiceRecords';

type IeltsReadingGuidePanelProps = {
  language: 'zh' | 'en';
};

type UserAnswers = Record<string, string>;
type SubmittedPassages = Record<number, boolean>;

type VocabularyItem = {
  word: string;
  translation: string;
  note: string;
};

const passageVocabulary: Record<number, VocabularyItem[]> = {
  1: [
    { word: 'standard', translation: '标准；规范', note: '常用于解释语言是否统一。' },
    { word: 'agreement', translation: '一致；共识', note: '题干中常与 no / lack of 搭配。' },
    { word: 'chaos', translation: '混乱', note: '和 order 构成反义关系。' },
    { word: 'scholarly', translation: '学术性的；博学的', note: '用于描述早期词典关注的词。' },
    { word: 'convey', translation: '传达；表达', note: '常接 impression / meaning。' },
    { word: 'circumscribe', translation: '限定；划定范围', note: '表示给概念或领域划边界。' },
    { word: 'lexical', translation: '词汇的', note: '和 social / commercial 并列。' },
    { word: 'heyday', translation: '鼎盛时期', note: '表示某群体或事物最兴盛的阶段。' },
    { word: 'single-handed', translation: '独自地', note: '对应“没有团队完成”的信息。' },
    { word: 'garret', translation: '阁楼房间', note: '文章中指 Johnson 工作的地方。' },
    { word: 'precedent', translation: '先例；惯例', note: '和 common law 相关。' },
    { word: 'landmark', translation: '里程碑', note: '常表示重要成就。' },
    { word: 'patronage', translation: '赞助；资助', note: '与支持、庇护相关。' },
    { word: 'orthography', translation: '正字法；拼写体系', note: '词典作用之一。' },
    { word: 'pension', translation: '养老金；津贴', note: '对应国王给 Johnson 的奖励。' }
  ],
  2: [
    { word: 'nurture', translation: '后天培养；养育', note: '和 nature 构成核心对比。' },
    { word: 'disturbing', translation: '令人不安的', note: '描述 Milgram 实验带来的感受。' },
    { word: 'behavioural psychology', translation: '行为心理学', note: '实验所属领域。' },
    { word: 'subject', translation: '实验对象；受试者', note: '不要只理解为“科目”。' },
    { word: 'obey', translation: '服从', note: '文章核心动作之一。' },
    { word: 'distaste', translation: '反感；厌恶', note: '表示受试者对行为的不适。' },
    { word: 'volunteer', translation: '志愿者', note: '指参与实验的人。' },
    { word: 'administer', translation: '施加；实施', note: '常搭配 shock / punishment。' },
    { word: 'severity', translation: '严重程度', note: '与电击强度递增相关。' },
    { word: 'successive', translation: '连续的；接连的', note: '表示一次接一次。' },
    { word: 'simulate', translation: '模拟', note: '演员模拟被电击。' },
    { word: 'emit', translation: '发出', note: '常接 sound / signal。' },
    { word: 'spectrum', translation: '范围；系列', note: '从呻吟到尖叫的一系列反应。' },
    { word: 'obedience', translation: '服从', note: '与 obey 同根，常是题目关键词。' },
    { word: 'authority', translation: '权威', note: '分析实验结论的核心词。' }
  ],
  3: [
    { word: 'environmentalist', translation: '环保主义者', note: '文章开头观点来源。' },
    { word: 'natural resources', translation: '自然资源', note: '常与 running out 搭配。' },
    { word: 'extinct', translation: '灭绝的', note: '描述物种消失。' },
    { word: 'abundant', translation: '充足的；丰富的', note: '与 scarce 相反。' },
    { word: 'per head', translation: '人均', note: '用于比较粮食产量。' },
    { word: 'exaggerated', translation: '被夸大的', note: '文章反驳悲观观点时使用。' },
    { word: 'transient', translation: '短暂的；暂时的', note: '描述某些污染阶段性存在。' },
    { word: 'industrialisation', translation: '工业化', note: '污染阶段的背景。' },
    { word: 'restrict', translation: '限制', note: '和 economic growth 搭配。' },
    { word: 'accelerate', translation: '加速', note: '文章认为某些问题可通过增长解决。' },
    { word: 'greenhouse gases', translation: '温室气体', note: '与 global warming 相关。' },
    { word: 'global warming', translation: '全球变暖', note: '环境话题高频词。' },
    { word: 'prediction', translation: '预测', note: '注意和实际数据对比。' },
    { word: 'population', translation: '人口', note: '文章讨论资源压力时出现。' },
    { word: 'pollution', translation: '污染', note: '环境类文章核心词。' }
  ]
};

const getCopy = (language: 'zh' | 'en') =>
  language === 'zh'
    ? {
        eyebrow: 'AI 化阅读指导',
        title: 'Cambridge IELTS 5 Test 1 Reading',
        description: '先像正式考试一样完成阅读题。提交前不会展示正确答案，提交后再显示得分、用户答案和答案对照。',
        aligned: '题库已对齐',
        notAligned: '需要复核',
        source: '来源',
        test: '测试',
        totalQuestions: '总题数',
        questionRange: '题号',
        startPractice: '开始练习',
        passage: '篇章',
        passageText: '文章',
        questions: '题目',
        question: '题',
        minutes: '分钟',
        submit: '提交答案',
        submitPassage: '提交本篇',
        reset: '重新练习',
        score: '得分',
        answered: '已作答',
        correct: '正确',
        incorrect: '错误',
        unanswered: '未作答',
        yourAnswer: '你的答案',
        correctAnswer: '正确答案',
        chooseAnswer: '选择答案',
        typeAnswer: '填写答案',
        unavailable: '题库暂不可用',
        unavailableDetail: '题目和答案暂时无法完成一一对应，请先检查 JSON 后再开始练习。',
        instructions: '说明',
        anyOrderNote: '第 1-3 题按正确选项集合判分，顺序不影响得分。',
        submittedNote: '本篇已提交。正确答案、词汇翻译和错题解析现在可见。',
        beforeSubmitNote: '提交本篇前不会显示正确答案。',
        aiReviewTitle: 'AI 错题精讲',
        aiReviewLoading: '正在生成错题解析...',
        aiReviewUnavailable: 'AI 解析暂不可用，请稍后重试。',
        aiReviewAllCorrect: '本次没有错题。建议保留定位词、同义替换和段落逻辑的复盘节奏。',
        aiReviewTokenMissing: '请先在画像页配置 AI Token，再生成错题解析。',
        aiReviewGenerate: '生成本篇错题解析',
        aiReviewContinue: '继续生成剩余解析',
        aiReviewSlow: '正在继续生成，可先查看答案和词汇。',
        vocabularyTitle: '重点单词翻译',
        vocabularyDescription: '提交后显示当前篇章的核心词汇，帮助复盘定位句和同义替换。',
        vocabularyNote: '用法提示',
        aiReviewDescription: 'AI 只会根据本篇错题和未作答题生成答案解析，避免浪费 token。',
        clickVocabularyHint: '点击文中绿色词汇查看翻译。',
        selectedWord: '当前单词',
        noWordSelected: '点击高亮单词后，这里会显示翻译。'
      }
    : {
        eyebrow: 'AI reading guide',
        title: 'Cambridge IELTS 5 Test 1 Reading',
        description:
          'Complete the reading task like a real exam. Correct answers stay hidden before submission and appear only with your score afterward.',
        aligned: 'Question bank aligned',
        notAligned: 'Needs review',
        source: 'Source',
        test: 'Test',
        totalQuestions: 'Total questions',
        questionRange: 'Question range',
        startPractice: 'Start practice',
        passage: 'Passage',
        passageText: 'Passage text',
        questions: 'Questions',
        question: 'Question',
        minutes: 'minutes',
        submit: 'Submit answers',
        submitPassage: 'Submit passage',
        reset: 'Restart',
        score: 'Score',
        answered: 'Answered',
        correct: 'Correct',
        incorrect: 'Incorrect',
        unanswered: 'Unanswered',
        yourAnswer: 'Your answer',
        correctAnswer: 'Correct answer',
        chooseAnswer: 'Choose an answer',
        typeAnswer: 'Type your answer',
        unavailable: 'Question bank unavailable',
        unavailableDetail: 'Questions and answers cannot be aligned yet. Please check the JSON files before practicing.',
        instructions: 'Instructions',
        anyOrderNote: 'Questions 1-3 are graded as a correct answer set, so order does not affect the score.',
        submittedNote: 'This passage is submitted. Answers, vocabulary translations, and AI review are now visible.',
        beforeSubmitNote: 'Correct answers stay hidden before submitting this passage.',
        aiReviewTitle: 'AI wrong-answer breakdown',
        aiReviewLoading: 'Generating wrong-answer analysis...',
        aiReviewUnavailable: 'AI analysis is unavailable. Please try again later.',
        aiReviewAllCorrect: 'No wrong answers this time. Keep reviewing locating words, paraphrase, and paragraph logic.',
        aiReviewTokenMissing: 'Configure your AI token in Profile before generating the analysis.',
        aiReviewGenerate: 'Generate this passage review',
        aiReviewContinue: 'Generate remaining review',
        aiReviewSlow: 'Still generating. You can check answers and vocabulary first.',
        vocabularyTitle: 'Vocabulary translations',
        vocabularyDescription:
          'After submission, key words from the active passage appear here for locating and paraphrase review.',
        vocabularyNote: 'Usage note',
        aiReviewDescription: 'AI analyzes only wrong or unanswered questions in this passage to avoid wasting tokens.',
        clickVocabularyHint: 'Click green highlighted words in the passage to see translations.',
        selectedWord: 'Selected word',
        noWordSelected: 'Click a highlighted word to show its translation here.'
      };

const getQuestionPrompt = (question: AiReadingQuestion) => question.question ?? question.text ?? '';

const getNumberedQuestionIds = (questions: AiReadingQuestion[]) =>
  questions
    .map(question => question.number)
    .filter((number): number is number => typeof number === 'number')
    .map(String);

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const REVIEW_BATCH_SIZE = 5;
const REVIEW_CACHE_PREFIX = 'english-atlas-ielts-reading-review';
const excerptStopWords = new Set([
  'that',
  'this',
  'with',
  'from',
  'were',
  'have',
  'been',
  'they',
  'their',
  'there',
  'which',
  'what',
  'when',
  'where',
  'about',
  'answer',
  'questions',
  'following',
  'statement',
  'statements'
]);

const hashString = (value: string) => {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) | 0;
  }
  return Math.abs(hash).toString(36);
};

const getExcerptAroundIndex = (text: string, index: number, maxLength = 760) => {
  const half = Math.floor(maxLength / 2);
  const start = Math.max(0, index - half);
  const end = Math.min(text.length, start + maxLength);
  return text.slice(start, end).replace(/\s+/g, ' ').trim();
};

const getRelevantPassageExcerpt = (passageText: string, questionText: string, correctAnswer: string) => {
  const searchableAnswer = correctAnswer.trim();
  if (/^[A-H]$|^TRUE$|^FALSE$|^YES$|^NO$|^NOT GIVEN$/i.test(searchableAnswer) === false) {
    const answerIndex = passageText.toLowerCase().indexOf(searchableAnswer.toLowerCase());
    if (answerIndex >= 0) return getExcerptAroundIndex(passageText, answerIndex);
  }

  const terms = `${questionText} ${correctAnswer}`
    .match(/[A-Za-z][A-Za-z'-]{3,}/g)
    ?.map(term => term.toLowerCase())
    .filter(term => !excerptStopWords.has(term))
    .sort((a, b) => b.length - a.length) ?? [];

  for (const term of terms.slice(0, 8)) {
    const termIndex = passageText.toLowerCase().indexOf(term);
    if (termIndex >= 0) return getExcerptAroundIndex(passageText, termIndex);
  }

  return passageText.replace(/\s+/g, ' ').trim().slice(0, 760);
};

const getReviewCacheKey = (
  passageNumber: number,
  items: Array<{ number: number; userAnswer: string; correctAnswer: string }>
) => {
  const wrongQuestionIds = items.map(item => item.number).join(',');
  const answerHash = hashString(items.map(item => `${item.number}:${item.userAnswer}:${item.correctAnswer}`).join('|'));
  return `${REVIEW_CACHE_PREFIX}:ielts:test-${aiReadingGuideDataset.metadata.test}:passage-${passageNumber}:${wrongQuestionIds}:${answerHash}`;
};

const readCachedReview = (key: string) => {
  if (typeof window === 'undefined') return '';
  return window.localStorage.getItem(key) || '';
};

const writeCachedReview = (key: string, value: string) => {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(key, value);
};

const clearReadingReviewCache = () => {
  if (typeof window === 'undefined') return;
  Object.keys(window.localStorage)
    .filter(key => key.startsWith(REVIEW_CACHE_PREFIX))
    .forEach(key => window.localStorage.removeItem(key));
};

const buildLocalReviewFallback = (
  items: Array<{ number: number; userAnswer: string; correctAnswer: string }>,
  language: 'zh' | 'en'
) => {
  if (language === 'zh') {
    return items
      .map(
        item =>
          `Q${item.number}｜正确答案：${item.correctAnswer}｜你的答案：${item.userAnswer || '未作答'}｜简版解析：AI 暂不可用，建议回到原文定位题干关键词、同义替换和限定词，再排除无依据选项。`
      )
      .join('\n');
  }

  return items
    .map(
      item =>
        `Q${item.number} | Correct answer: ${item.correctAnswer} | Your answer: ${
          item.userAnswer || 'unanswered'
        } | Local note: AI is unavailable. Return to the passage, locate stem keywords, paraphrase, and limiting words, then remove unsupported options.`
    )
    .join('\n');
};

export function IeltsReadingGuidePanel({ language }: IeltsReadingGuidePanelProps) {
  const copy = getCopy(language);
  const alignment = useMemo(() => getAiReadingGuideAlignment(), []);
  const [practiceStarted, setPracticeStarted] = useState(false);
  const [activePassageNumber, setActivePassageNumber] = useState(1);
  const [answers, setAnswers] = useState<UserAnswers>({});
  const [submittedPassages, setSubmittedPassages] = useState<SubmittedPassages>({});
  const [aiReviewByPassage, setAiReviewByPassage] = useState<Record<number, string>>({});
  const [aiReviewLoadingByPassage, setAiReviewLoadingByPassage] = useState<Record<number, boolean>>({});
  const [aiReviewErrorByPassage, setAiReviewErrorByPassage] = useState<Record<number, string>>({});
  const [aiReviewLimitByPassage, setAiReviewLimitByPassage] = useState<Record<number, number>>({});
  const [aiReviewSlowByPassage, setAiReviewSlowByPassage] = useState<Record<number, boolean>>({});
  const [selectedVocabulary, setSelectedVocabulary] = useState<VocabularyItem | null>(null);
  const aiReviewRequestKeyRef = useRef<Record<number, string>>({});
  const practiceStartedAtRef = useRef<number | null>(null);

  const activePassage =
    aiReadingGuideDataset.passages.find(passage => passage.passageNumber === activePassageNumber) ??
    aiReadingGuideDataset.passages[0];
  const activeVocabulary = passageVocabulary[activePassage?.passageNumber ?? 1] ?? [];
  const fullScore = useMemo(() => gradeAiReadingGuideAnswers(answers), [answers]);
  const activeQuestionIds = useMemo(() => getNumberedQuestionIds(activePassage.questions), [activePassage]);
  const activeSubmitted = Boolean(submittedPassages[activePassageNumber]);
  const activeAnsweredCount = activeQuestionIds.filter(questionId => answers[questionId]?.trim()).length;
  const activeScore = useMemo(() => {
    const results = activeQuestionIds.map(questionId => fullScore.results[questionId]).filter(Boolean);
    return {
      score: results.filter(result => result.isCorrect).length,
      total: results.length,
      results
    };
  }, [activeQuestionIds, fullScore]);
  const aiReview = aiReviewByPassage[activePassageNumber] ?? '';
  const aiReviewLoading = Boolean(aiReviewLoadingByPassage[activePassageNumber]);
  const aiReviewError = aiReviewErrorByPassage[activePassageNumber] ?? '';
  const aiReviewSlow = Boolean(aiReviewSlowByPassage[activePassageNumber]);

  const updateAnswer = (questionNumber: number, value: string) => {
    if (submittedPassages[activePassageNumber]) return;

    setAnswers(currentAnswers => ({
      ...currentAnswers,
      [String(questionNumber)]: value
    }));
  };

  const startPractice = () => {
    practiceStartedAtRef.current = Date.now();
    setPracticeStarted(true);
  };

  const resetPractice = () => {
    setAnswers({});
    setSubmittedPassages({});
    setAiReviewByPassage({});
    setAiReviewErrorByPassage({});
    setAiReviewLoadingByPassage({});
    setAiReviewLimitByPassage({});
    setAiReviewSlowByPassage({});
    setSelectedVocabulary(null);
    aiReviewRequestKeyRef.current = {};
    clearReadingReviewCache();
    practiceStartedAtRef.current = Date.now();
    setActivePassageNumber(1);
  };

  const submitPractice = () => {
    if (submittedPassages[activePassageNumber]) return;

    const currentScore = gradeAiReadingGuideAnswers(answers);
    const passageResults = activeQuestionIds.map(questionId => currentScore.results[questionId]).filter(Boolean);
    const correctCount = passageResults.filter(result => result.isCorrect).length;
    const wrongQuestionIds = passageResults
      .filter(result => !result.isCorrect)
      .map(result => result.number);
    const durationSeconds = practiceStartedAtRef.current
      ? Math.round((Date.now() - practiceStartedAtRef.current) / 1000)
      : undefined;

    const record = addPracticeRecord({
      examType: 'ielts',
      section: 'reading',
      source: `${aiReadingGuideDataset.metadata.source} Test ${aiReadingGuideDataset.metadata.test} Reading Passage ${activePassageNumber}`,
      totalQuestions: passageResults.length,
      correctCount,
      accuracy: passageResults.length > 0 ? correctCount / passageResults.length : 0,
      wrongQuestionIds,
      durationSeconds
    });

    if (record) {
      void (async () => {
        const { profile: nextProfile } = await adjustProfileWithPractice(
          loadStoredLearningProfile(),
          getRecentPracticeRecords('ielts', 5),
          { useAi: true }
        );
        saveStoredLearningProfile(nextProfile);
      })();
    }

    setSubmittedPassages(current => ({
      ...current,
      [activePassageNumber]: true
    }));
  };

  const wrongQuestionItems = useMemo(() => {
    if (!activeSubmitted) return [];

    return activeScore.results
      .filter(result => !result.isCorrect || result.unanswered)
      .map(result => {
        const questionNumber = Number(result.number);
        const questionIndex = activePassage.questions.findIndex(item => item.number === questionNumber);
        const question = questionIndex >= 0 ? activePassage.questions[questionIndex] : undefined;
        const introText = activePassage.questions
          .slice(0, questionIndex >= 0 ? questionIndex + 1 : activePassage.questions.length)
          .reverse()
          .find(item => item.type === 'intro')?.text;

        return {
          number: questionNumber,
          questionType: question?.type ?? 'unknown',
          questionText: [introText, getQuestionPrompt(question ?? { type: 'unknown' })].filter(Boolean).join('\n'),
          userAnswer: result.unanswered ? 'unanswered' : result.userAnswer,
          correctAnswer: result.correctAnswer,
          passageTitle: activePassage.title,
          passageText: getRelevantPassageExcerpt(
            activePassage.passageText,
            [introText, getQuestionPrompt(question ?? { type: 'unknown' })].filter(Boolean).join('\n'),
            String(result.correctAnswer)
          )
        };
      });
  }, [activePassage, activeScore.results, activeSubmitted]);

  const activeReviewLimit =
    aiReviewLimitByPassage[activePassageNumber] ?? Math.min(REVIEW_BATCH_SIZE, wrongQuestionItems.length);

  const generateAiReview = async (requestedLimit = activeReviewLimit || REVIEW_BATCH_SIZE) => {
    if (!activeSubmitted) return;

    if (wrongQuestionItems.length === 0) {
      setAiReviewByPassage(current => ({
        ...current,
        [activePassageNumber]: copy.aiReviewAllCorrect
      }));
      setAiReviewErrorByPassage(current => ({
        ...current,
        [activePassageNumber]: ''
      }));
      return;
    }

    const passageNumber = activePassageNumber;
    const previousLimit = aiReview ? activeReviewLimit : 0;
    const reviewLimit = Math.min(Math.max(requestedLimit, 1), wrongQuestionItems.length);
    const allReviewItems = wrongQuestionItems.slice(0, reviewLimit);
    const batchStart = aiReview && reviewLimit > previousLimit ? previousLimit : 0;
    const reviewItems = wrongQuestionItems.slice(batchStart, reviewLimit);
    const cacheKey = getReviewCacheKey(passageNumber, allReviewItems);
    const cachedReview = readCachedReview(cacheKey);

    setAiReviewLimitByPassage(current => ({
      ...current,
      [passageNumber]: reviewLimit
    }));

    if (cachedReview) {
      aiReviewRequestKeyRef.current[passageNumber] = cacheKey;
      setAiReviewByPassage(current => ({
        ...current,
        [passageNumber]: cachedReview
      }));
      setAiReviewErrorByPassage(current => ({
        ...current,
        [passageNumber]: ''
      }));
      return;
    }

    if (aiReviewRequestKeyRef.current[passageNumber] === cacheKey && aiReviewLoadingByPassage[passageNumber]) return;
    aiReviewRequestKeyRef.current[passageNumber] = cacheKey;

    setAiReviewByPassage(current => ({
      ...current,
      [passageNumber]: ''
    }));
    setAiReviewErrorByPassage(current => ({
      ...current,
      [passageNumber]: ''
    }));
    setAiReviewLoadingByPassage(current => ({
      ...current,
      [passageNumber]: true
    }));
    setAiReviewSlowByPassage(current => ({
      ...current,
      [passageNumber]: false
    }));

    const slowTimer = window.setTimeout(() => {
      setAiReviewSlowByPassage(current => ({
        ...current,
        [passageNumber]: true
      }));
    }, 15000);

    try {
      const localFallback = buildLocalReviewFallback(reviewItems, language);
      const mergeReview = (nextBatch: string) =>
        [batchStart > 0 ? aiReview : '', nextBatch].filter(Boolean).join('\n');
      const hasToken = await checkTokenAndWarn();
      if (!hasToken) {
        setAiReviewByPassage(current => ({
          ...current,
          [passageNumber]: mergeReview(localFallback)
        }));
        setAiReviewErrorByPassage(current => ({
          ...current,
          [passageNumber]: copy.aiReviewTokenMissing
        }));
        return;
      }

      const prompt = buildReadingMistakeReviewPrompt({
        source: aiReadingGuideDataset.metadata.source,
        test: aiReadingGuideDataset.metadata.test,
        items: reviewItems
      });

      const response = await generateAiText(prompt.userPrompt, {
        task: 'ielts-reading-mistake-review',
        systemPrompt: prompt.systemPrompt,
        maxTokens: 900,
        temperature: 0.25,
        timeoutMs: 30000
      });
      const nextReview = mergeReview(response.trim() || localFallback);

      writeCachedReview(cacheKey, nextReview);
      setAiReviewByPassage(current => ({
        ...current,
        [passageNumber]: nextReview
      }));
    } catch {
      setAiReviewByPassage(current => ({
        ...current,
        [passageNumber]: [batchStart > 0 ? aiReview : '', buildLocalReviewFallback(reviewItems, language)]
          .filter(Boolean)
          .join('\n')
      }));
      setAiReviewErrorByPassage(current => ({
        ...current,
        [passageNumber]: copy.aiReviewUnavailable
      }));
    } finally {
      window.clearTimeout(slowTimer);
      setAiReviewLoadingByPassage(current => ({
        ...current,
        [passageNumber]: false
      }));
      setAiReviewSlowByPassage(current => ({
        ...current,
        [passageNumber]: false
      }));
    }
  };

  const renderQuestionResult = (questionNumber: number) => {
    if (!activeSubmitted) return null;

    const result = fullScore.results[String(questionNumber)];
    if (!result) return null;

    return (
      <div
        className={`mt-3 rounded-lg border px-3 py-2 text-xs leading-6 ${
          result.isCorrect
            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
            : 'border-rose-200 bg-rose-50 text-rose-800'
        }`}
      >
        <p className="font-semibold">
          {result.unanswered ? copy.unanswered : result.isCorrect ? copy.correct : copy.incorrect}
        </p>
        <p>
          {copy.yourAnswer}: {result.unanswered ? copy.unanswered : result.userAnswer}
        </p>
        <p>
          {copy.correctAnswer}: {result.correctAnswer}
        </p>
      </div>
    );
  };

  const renderQuestionControl = (question: AiReadingQuestion) => {
    if (!question.number) return null;

    const questionNumber = question.number;
    const currentAnswer = answers[String(questionNumber)] ?? '';

    if (question.options?.length) {
      return (
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {question.options.map(option => {
            const isSelected = currentAnswer === option;
            return (
              <button
                key={`${questionNumber}-${option}`}
                type="button"
                disabled={activeSubmitted}
                onClick={() => updateAnswer(questionNumber, option)}
                className={`min-h-10 rounded-lg border px-3 py-2 text-left text-sm font-semibold transition ${
                  isSelected
                    ? 'border-slate-950 bg-slate-950 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-300 hover:bg-emerald-50'
                } ${activeSubmitted ? 'cursor-default' : ''}`}
              >
                {option}
              </button>
            );
          })}
        </div>
      );
    }

    return (
      <input
        value={currentAnswer}
        disabled={activeSubmitted}
        onChange={event => updateAnswer(questionNumber, event.target.value)}
        placeholder={copy.typeAnswer}
        className="mt-3 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-300 disabled:bg-slate-50"
      />
    );
  };

  const renderPassageText = () => {
    if (!activeSubmitted || activeVocabulary.length === 0) return activePassage.passageText;

    const vocabularyByWord = new Map(activeVocabulary.map(item => [item.word.toLowerCase(), item]));
    const pattern = activeVocabulary
      .map(item => escapeRegExp(item.word))
      .sort((a, b) => b.length - a.length)
      .join('|');
    const matcher = new RegExp(`\\b(${pattern})\\b`, 'gi');
    const nodes: ReactNode[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = matcher.exec(activePassage.passageText)) !== null) {
      const matchedText = match[0];
      const matchedVocabulary = vocabularyByWord.get(matchedText.toLowerCase());
      const start = match.index;

      if (start > lastIndex) {
        nodes.push(activePassage.passageText.slice(lastIndex, start));
      }

      if (matchedVocabulary) {
        nodes.push(
          <button
            key={`${matchedVocabulary.word}-${start}`}
            type="button"
            onClick={() => setSelectedVocabulary(matchedVocabulary)}
            className="mx-0.5 rounded px-1 font-semibold text-emerald-700 underline decoration-emerald-300 underline-offset-4 transition hover:bg-emerald-50 hover:text-emerald-900"
            title={`${matchedVocabulary.word}: ${matchedVocabulary.translation}`}
          >
            {matchedText}
          </button>
        );
      } else {
        nodes.push(matchedText);
      }

      lastIndex = start + matchedText.length;
    }

    if (lastIndex < activePassage.passageText.length) {
      nodes.push(activePassage.passageText.slice(lastIndex));
    }

    return nodes;
  };

  const renderQuestion = (question: AiReadingQuestion, index: number) => {
    if (question.type === 'intro') {
      return (
        <div key={`intro-${activePassageNumber}-${index}`} className="rounded-lg border border-slate-200 bg-slate-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-normal text-slate-500">{copy.instructions}</p>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-700">{question.text}</p>
        </div>
      );
    }

    if (!question.number) return null;

    return (
      <article key={question.number} className="rounded-lg border border-slate-200 bg-white p-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <p className="text-sm font-semibold text-slate-950">
            {copy.question} {question.number}
          </p>
          <span className="text-xs text-slate-400">{question.options?.length ? copy.chooseAnswer : copy.typeAnswer}</span>
        </div>
        <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-700">{getQuestionPrompt(question)}</p>
        {renderQuestionControl(question)}
        {renderQuestionResult(question.number)}
      </article>
    );
  };

  return (
    <section className="mt-6 rounded-lg border border-slate-200 bg-white p-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="max-w-3xl">
          <p className="text-[11px] uppercase tracking-normal text-slate-500">{copy.eyebrow}</p>
          <h2 className="mt-2 text-2xl font-semibold text-slate-950">{copy.title}</h2>
          {practiceStarted && <p className="mt-2 text-sm leading-7 text-slate-600">{copy.description}</p>}
        </div>
        <div
          className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold ${
            alignment.isAligned
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
              : 'border-amber-200 bg-amber-50 text-amber-700'
          }`}
        >
          {alignment.isAligned ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
          {alignment.isAligned ? copy.aligned : copy.notAligned}
        </div>
      </div>

      {!alignment.isAligned ? (
        <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm leading-7 text-amber-800">
          <p className="font-semibold">{copy.unavailable}</p>
          <p>{copy.unavailableDetail}</p>
        </div>
      ) : (
        <>
          {!practiceStarted && (
            <>
              <div className="mt-5 grid gap-3 md:grid-cols-3">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <p className="text-[11px] uppercase tracking-normal text-slate-500">{copy.source}</p>
                  <p className="mt-2 text-sm font-semibold text-slate-950">{aiReadingGuideDataset.metadata.source}</p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <p className="text-[11px] uppercase tracking-normal text-slate-500">{copy.test}</p>
                  <p className="mt-2 text-sm font-semibold text-slate-950">Test {aiReadingGuideDataset.metadata.test}</p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <p className="text-[11px] uppercase tracking-normal text-slate-500">{copy.totalQuestions}</p>
                  <p className="mt-2 text-sm font-semibold text-slate-950">
                    {alignment.questionCount} / {aiReadingGuideDataset.metadata.totalQuestions}
                  </p>
                </div>
              </div>

              <div className="mt-5 grid gap-4 xl:grid-cols-3">
                {alignment.passageSummaries.map(summary => (
                  <article key={summary.passageNumber} className="rounded-lg border border-slate-200 bg-slate-50 p-5">
                    <p className="inline-flex items-center gap-2 text-xs uppercase tracking-normal text-slate-500">
                      <FileQuestion className="h-4 w-4" />
                      {copy.passage} {summary.passageNumber}
                    </p>
                    <h3 className="mt-2 text-lg font-semibold leading-6 text-slate-950">{summary.title}</h3>
                    <div className="mt-4 rounded-lg border border-slate-200 bg-white p-3 text-xs">
                      <p className="text-slate-400">{copy.questionRange}</p>
                      <p className="mt-1 font-semibold text-slate-900">
                        {summary.questionRange[0]}-{summary.questionRange[1]}
                      </p>
                    </div>
                  </article>
                ))}
              </div>

              <div className="mt-5 flex justify-end">
                <button
                  type="button"
                  onClick={startPractice}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
                >
                  <BookOpenCheck className="h-4 w-4" />
                  {copy.startPractice}
                </button>
              </div>
            </>
          )}

          {practiceStarted && (
            <div className="mt-5">
              <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <p className="text-sm font-semibold text-slate-950">
                    {copy.answered}: {activeAnsweredCount} / {activeQuestionIds.length}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">{activeSubmitted ? copy.submittedNote : copy.beforeSubmitNote}</p>
                  {activePassageNumber === 1 && <p className="mt-1 text-xs text-slate-500">{copy.anyOrderNote}</p>}
                </div>
                <div className="flex flex-wrap gap-2">
                  {activeSubmitted && (
                    <span className="inline-flex items-center rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700">
                      {copy.score}: {activeScore.score} / {activeScore.total}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={resetPractice}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-300"
                  >
                    <RotateCcw className="h-4 w-4" />
                    {copy.reset}
                  </button>
                  {!activeSubmitted && (
                    <button
                      type="button"
                      onClick={submitPractice}
                      className="inline-flex items-center gap-2 rounded-lg bg-slate-950 px-3 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
                    >
                      <Send className="h-4 w-4" />
                      {copy.submitPassage}
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
                {aiReadingGuideDataset.passages.map(passage => (
                  <button
                    key={passage.passageNumber}
                    type="button"
                    onClick={() => {
                      setActivePassageNumber(passage.passageNumber);
                      setSelectedVocabulary(null);
                    }}
                    className={`shrink-0 rounded-lg border px-3 py-2 text-sm font-semibold transition ${
                      activePassageNumber === passage.passageNumber
                        ? 'border-slate-950 bg-slate-950 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    {copy.passage} {passage.passageNumber}
                  </button>
                ))}
              </div>

              {activePassage && (
                <div className="mt-4 grid gap-4 xl:grid-cols-[1fr_1fr]">
                  <article className="max-h-[720px] overflow-y-auto rounded-lg border border-slate-200 bg-slate-50 p-5">
                    <p className="text-[11px] uppercase tracking-normal text-slate-500">{copy.passageText}</p>
                    <h3 className="mt-2 text-xl font-semibold text-slate-950">{activePassage.title}</h3>
                    <p className="mt-1 text-xs text-slate-500">
                      {copy.questionRange}: {activePassage.questionRange[0]}-{activePassage.questionRange[1]} ·{' '}
                      {activePassage.recommendedMinutes} {copy.minutes}
                    </p>
                    <div className="mt-4 whitespace-pre-wrap text-sm leading-7 text-slate-700">
                      {renderPassageText()}
                    </div>
                    {activeSubmitted && activeVocabulary.length > 0 && (
                      <div className="mt-5 rounded-lg border border-emerald-200 bg-white p-4">
                        <div className="flex items-start gap-2">
                          <Languages className="mt-0.5 h-4 w-4 text-emerald-600" />
                          <div>
                            <p className="font-semibold text-slate-950">{copy.vocabularyTitle}</p>
                            <p className="mt-1 text-xs leading-5 text-slate-500">{copy.vocabularyDescription}</p>
                            <p className="mt-1 text-xs leading-5 text-emerald-700">{copy.clickVocabularyHint}</p>
                          </div>
                        </div>
                        <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3">
                          <p className="text-xs font-semibold uppercase tracking-normal text-slate-500">
                            {copy.selectedWord}
                          </p>
                          {selectedVocabulary ? (
                            <div className="mt-2">
                              <div className="flex flex-wrap items-baseline gap-2">
                                <p className="text-lg font-semibold text-slate-950">{selectedVocabulary.word}</p>
                                <p className="font-semibold text-emerald-700">{selectedVocabulary.translation}</p>
                              </div>
                              <p className="mt-2 text-sm leading-6 text-slate-600">
                                {copy.vocabularyNote}: {selectedVocabulary.note}
                              </p>
                            </div>
                          ) : (
                            <p className="mt-2 text-sm leading-6 text-slate-600">{copy.noWordSelected}</p>
                          )}
                        </div>
                        <div className="mt-4 grid gap-2 sm:grid-cols-2">
                          {activeVocabulary.map(item => (
                            <button
                              key={item.word}
                              type="button"
                              onClick={() => setSelectedVocabulary(item)}
                              className={`rounded-lg border p-3 text-left transition ${
                                selectedVocabulary?.word === item.word
                                  ? 'border-emerald-300 bg-emerald-50'
                                  : 'border-slate-200 bg-slate-50 hover:border-emerald-200 hover:bg-white'
                              }`}
                            >
                              <div className="flex flex-wrap items-baseline justify-between gap-2">
                                <p className="text-sm font-semibold text-slate-950">{item.word}</p>
                                <p className="text-sm font-semibold text-emerald-700">{item.translation}</p>
                              </div>
                              <p className="mt-2 text-xs leading-5 text-slate-500">
                                {copy.vocabularyNote}: {item.note}
                              </p>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </article>

                  <div className="max-h-[720px] overflow-y-auto rounded-lg border border-slate-200 bg-slate-50 p-4">
                    <p className="text-[11px] uppercase tracking-normal text-slate-500">{copy.questions}</p>
                    <div className="mt-3 space-y-3">
                      {activePassage.questions.map((question, index) => renderQuestion(question, index))}
                    </div>
                  </div>
                </div>
              )}

              {activeSubmitted && (
                <div className="mt-4 rounded-lg border border-slate-200 bg-white p-5">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-emerald-600" />
                    <h3 className="text-lg font-semibold text-slate-950">{copy.aiReviewTitle}</h3>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-slate-500">{copy.aiReviewDescription}</p>
                  {wrongQuestionItems.length === 0 && (
                    <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                      {copy.aiReviewAllCorrect}
                    </div>
                  )}
                  {wrongQuestionItems.length > 0 && !aiReviewLoading && (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {!aiReview && (
                        <button
                          type="button"
                          onClick={() => void generateAiReview(Math.min(REVIEW_BATCH_SIZE, wrongQuestionItems.length))}
                          className="inline-flex items-center gap-2 rounded-lg bg-slate-950 px-3 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
                        >
                          <Sparkles className="h-4 w-4" />
                          {copy.aiReviewGenerate}
                        </button>
                      )}
                      {aiReview && activeReviewLimit < wrongQuestionItems.length && (
                        <button
                          type="button"
                          onClick={() =>
                            void generateAiReview(Math.min(activeReviewLimit + REVIEW_BATCH_SIZE, wrongQuestionItems.length))
                          }
                          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-300"
                        >
                          <Sparkles className="h-4 w-4 text-emerald-600" />
                          {copy.aiReviewContinue}
                        </button>
                      )}
                    </div>
                  )}
                  {aiReviewLoading && (
                    <>
                      <div className="mt-4 flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        {copy.aiReviewLoading}
                      </div>
                      {aiReviewSlow && (
                        <div className="mt-2 rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-800">
                          {copy.aiReviewSlow}
                        </div>
                      )}
                    </>
                  )}
                  {aiReviewError && (
                    <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                      {aiReviewError}
                    </div>
                  )}
                  {aiReview && !aiReviewLoading && (
                    <pre className="mt-4 whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm leading-7 text-slate-700">
                      {aiReview}
                    </pre>
                  )}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}
