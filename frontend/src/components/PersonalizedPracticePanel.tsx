'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  Loader2,
  MessageCircleQuestion,
  RotateCcw,
  SendHorizontal,
  Sparkles
} from 'lucide-react';
import { buildPersonalizedPracticeFollowupPrompt } from '@/data/aiPrompts';
import type { SelectedPathItem } from '@/types/dailyStudyTask';
import type { ExamModeId, LearningProfile, StudyPathPlan } from '@/types/learning';
import type {
  PersonalizedPracticeAnswers,
  PersonalizedPracticeQuestion,
  PersonalizedReadingPracticeMode,
  PersonalizedPracticeSection,
  PersonalizedPracticeSet
} from '@/types/personalizedPractice';
import { markPathItemComplete } from '@/utils/dailyCheckins';
import { saveStoredLearningProfile } from '@/utils/learningProfile';
import { addPracticeRecord, getRecentPracticeRecords } from '@/utils/practiceRecords';
import { getPracticeBenchmarkAccuracy } from '@/utils/practiceAnalytics';
import { adjustProfileWithPractice } from '@/utils/profileAdjustment';
import { toErrorMessage } from '@/utils/errorMessage';
import { generateAiText } from '@/utils/aiClient';
import {
  generatePersonalizedPracticeSet,
  getDefaultPersonalizedPracticeQuestionCount,
  getPersonalizedPracticeQuestionCount,
  getPrimaryPracticeSection,
  getSelectablePersonalizedSections,
  isPersonalizedAnswerCorrect,
  PERSONALIZED_PRACTICE_QUESTION_OPTIONS,
  scorePersonalizedPractice
} from '@/utils/personalizedPractice';
import { checkAiAvailability } from '@/utils/tokenCheck';

type PersonalizedPracticePanelProps = {
  language: 'zh' | 'en';
  mode: ExamModeId;
  profile: LearningProfile;
  plan: StudyPathPlan | null;
  pathItem: SelectedPathItem;
  defaultMinutes: number;
  isCompletedToday: boolean;
  onProfileChange: (profile: LearningProfile) => void;
  onCheckin: () => void;
};

const getCopy = (language: 'zh' | 'en') =>
  language === 'zh'
    ? {
        eyebrow: 'AI 个性化加练',
        title: '按画像生成今日加练题',
        description: '系统会结合画像、路径步骤、最近错题和所选题量生成小题组。提交前不会显示答案。',
        questionAmount: '题目数量',
        questionAmountHint: '可选择 1-10 题，系统会按题量控制生成内容。',
        questionType: '题目类型',
        questionTypeHint: (maxCount: number) => `题目类型至少选择 1 项，当前最多选择 ${maxCount} 项。`,
        selectedTypeCount: (count: number, maxCount: number) => `已选 ${count} 项，最多 ${maxCount} 项`,
        readingMode: '阅读模式',
        readingModeHint: '片段分析适合短段定位；完整阅读会生成整篇原文、题目和提交后的中文参考。',
        readingSnippet: '片段分析',
        readingFull: '完整阅读练习',
        readingFullLocksType: '完整阅读会自动只保留阅读题型，避免和词汇/翻译混生成。',
        generate: '生成加练题',
        regenerate: '重新生成',
        generating: '正在生成个性化题目…',
        fallback: '当前未使用 AI，已切换到本地轮换题池。',
        fallbackReason: (reason: string) => `原因：${reason}`,
        nonOfficial: 'AI 生成练习题，非官方真题。',
        questionCount: (count: number) => `预计 ${count} 题`,
        submit: '提交并查看解析',
        submitted: '今日加练已完成',
        score: (correct: number, total: number) => `得分 ${correct} / ${total}`,
        practiceFeedback: (accuracy: number, section: string) =>
          `本次 ${section} 正确率 ${accuracy}%，做题记录已保存，画像已按本次结果轻量微调。`,
        yourAnswer: '你的答案',
        correctAnswer: '正确答案',
        explanation: '解析',
        chineseReference: '中文参考',
        passageChinese: '原文中文',
        questionChinese: '题干中文',
        optionsChinese: '选项中文',
        evidenceQuote: '定位句',
        stillStuck: '还不会？',
        followupTitle: '向 AI 追问这道题',
        followupHint: '输入你的具体疑问，例如“为什么不是 B？”“这个词在句中怎么理解？”',
        followupPlaceholder: '把你卡住的地方写清楚…',
        followupAsk: '生成讲解',
        followupAsking: '正在讲解…',
        followupEmpty: '请先输入你的问题。',
        followupAiReply: 'AI 讲解',
        followupFailed: (reason: string) => `AI 追问暂不可用：${reason}`,
        answerCompare: '答案对照',
        nextStep: '下一步',
        nextStepText: '回看题干关键词、正确答案和解析中的同义替换，再重做同类题 1-2 道。',
        unanswered: '未作答',
        reference: '参考答案',
        source: '模拟来源',
        profileUpdated: '做题记录已保存，画像已轻量微调。',
        pathCompleted: '该路径今日已打卡，仍可继续加练。',
        choose: '选择',
        fill: '输入答案',
        multiHint: '可多选',
        aiBadge: 'AI 生成',
        localBadge: '本地题池',
        correct: '正确',
        review: '复盘',
        generationFailed: (reason: string) => `生成过程暂时中断：${reason}`,
        submitFailed: (reason: string) => `提交过程暂时中断：${reason}`
      }
    : {
        eyebrow: 'AI personalized practice',
        title: 'Generate today’s targeted drill',
        description:
          'The system uses your profile, path step, recent mistakes, and selected question count to generate a short drill. Answers stay hidden before submission.',
        questionAmount: 'Question count',
        questionAmountHint: 'Choose 1-10 questions. The generator will follow this count.',
        questionType: 'Question type',
        questionTypeHint: (maxCount: number) =>
          `Choose at least 1 type, up to ${maxCount} type${maxCount > 1 ? 's' : ''}.`,
        selectedTypeCount: (count: number, maxCount: number) => `${count} selected, max ${maxCount}`,
        readingMode: 'Reading mode',
        readingModeHint:
          'Snippet analysis keeps the previous short-passage format. Full reading generates a full passage, questions, and Chinese references after submission.',
        readingSnippet: 'Snippet analysis',
        readingFull: 'Full reading drill',
        readingFullLocksType: 'Full reading keeps reading as the only selected type to avoid mixed generation.',
        generate: 'Generate drill',
        regenerate: 'Regenerate',
        generating: 'Generating personalized questions…',
        fallback: 'AI drill is unavailable, so local template questions were used.',
        fallbackReason: (reason: string) => `Reason: ${reason}`,
        nonOfficial: 'AI-generated practice, not official exam material.',
        questionCount: (count: number) => `${count} questions expected`,
        submit: 'Submit and review',
        submitted: 'Today’s drill completed',
        score: (correct: number, total: number) => `Score ${correct} / ${total}`,
        practiceFeedback: (accuracy: number, section: string) =>
          `This ${section} drill accuracy is ${accuracy}%. The record was saved and the profile was lightly adjusted.`,
        yourAnswer: 'Your answer',
        correctAnswer: 'Correct answer',
        explanation: 'Explanation',
        chineseReference: 'Chinese reference',
        passageChinese: 'Passage in Chinese',
        questionChinese: 'Question in Chinese',
        optionsChinese: 'Options in Chinese',
        evidenceQuote: 'Evidence quote',
        stillStuck: 'Still stuck?',
        followupTitle: 'Ask AI about this question',
        followupHint: 'Type your exact confusion, such as “Why not B?” or “How is this word used here?”',
        followupPlaceholder: 'Describe where you are stuck…',
        followupAsk: 'Generate help',
        followupAsking: 'Explaining…',
        followupEmpty: 'Type your question first.',
        followupAiReply: 'AI explanation',
        followupFailed: (reason: string) => `AI follow-up is unavailable: ${reason}`,
        answerCompare: 'Answer check',
        nextStep: 'Next step',
        nextStepText:
          'Review the stem keywords, correct answer, and paraphrase in the explanation, then retry 1-2 similar items.',
        unanswered: 'Unanswered',
        reference: 'Reference answer',
        source: 'Mock source',
        profileUpdated: 'Practice record saved and profile lightly adjusted.',
        pathCompleted: 'This path is already checked in today; you can still keep practicing.',
        choose: 'Choose',
        fill: 'Type your answer',
        multiHint: 'Multiple answers allowed',
        aiBadge: 'AI',
        localBadge: 'Local',
        correct: 'Correct',
        review: 'Review',
        generationFailed: (reason: string) => `Generation was interrupted: ${reason}`,
        submitFailed: (reason: string) => `Submission was interrupted: ${reason}`
      };

const toRecordDifficulty = (difficulty: PersonalizedPracticeSet['difficulty']) => {
  if (difficulty === 'easy') return 'foundation' as const;
  if (difficulty === 'hard') return 'advanced' as const;
  if (difficulty === 'mixed') return 'mixed' as const;
  return 'standard' as const;
};

const formatAnswer = (answer: string | string[] | undefined, fallback: string) => {
  if (Array.isArray(answer)) return answer.length ? answer.join(', ') : fallback;
  return answer && answer.trim() ? answer : fallback;
};

const normalizeAnswerIds = (answer: string | string[] | undefined) =>
  (Array.isArray(answer) ? answer : answer ? [answer] : []).map((item) => String(item).trim()).filter(Boolean);

const sectionLabels: Record<string, { zh: string; en: string }> = {
  vocabulary: { zh: '词汇', en: 'vocabulary' },
  grammar: { zh: '语法', en: 'grammar' },
  reading: { zh: '阅读', en: 'reading' },
  listening: { zh: '听力', en: 'listening' },
  writing: { zh: '写作', en: 'writing' },
  translation: { zh: '翻译', en: 'translation' },
  speaking: { zh: '口语', en: 'speaking' },
  quiz: { zh: '综合', en: 'quiz' }
};

const difficultyLabels: Record<string, { zh: string; en: string }> = {
  easy: { zh: '基础', en: 'easy' },
  medium: { zh: '标准', en: 'medium' },
  hard: { zh: '进阶', en: 'hard' },
  mixed: { zh: '混合', en: 'mixed' }
};

const localizedTag = (value: string, language: 'zh' | 'en', labels: Record<string, { zh: string; en: string }>) =>
  labels[value]?.[language] ?? value;

const getMaxSectionCount = (questionCount: number, availableCount: number) =>
  Math.min(questionCount >= 3 ? 3 : questionCount, availableCount);

const normalizeSectionSelection = (
  selected: PersonalizedPracticeSection[],
  selectable: PersonalizedPracticeSection[],
  maxCount: number
) => {
  const uniqueSelected = Array.from(new Set(selected)).filter((section) => selectable.includes(section));
  const normalized = uniqueSelected.slice(0, maxCount);

  if (normalized.length === 0 && selectable[0]) {
    normalized.push(selectable[0]);
  }

  return normalized;
};

const getOptionClassName = ({
  isSubmitted,
  isSelected,
  isCorrectOption
}: {
  isSubmitted: boolean;
  isSelected: boolean;
  isCorrectOption: boolean;
}) => {
  if (isSubmitted && isCorrectOption) {
    return 'border-emerald-300 bg-emerald-50 text-emerald-800';
  }

  if (isSubmitted && isSelected && !isCorrectOption) {
    return 'border-rose-300 bg-rose-50 text-rose-800';
  }

  if (isSelected) {
    return 'border-emerald-300 bg-emerald-50 text-emerald-800';
  }

  return 'border-slate-200 bg-white text-slate-700 hover:border-slate-300';
};

export function PersonalizedPracticePanel({
  language,
  mode,
  profile,
  plan,
  pathItem,
  defaultMinutes,
  isCompletedToday,
  onProfileChange,
  onCheckin
}: PersonalizedPracticePanelProps) {
  const copy = getCopy(language);
  const [questionCount, setQuestionCount] = useState(getDefaultPersonalizedPracticeQuestionCount(defaultMinutes));
  const selectableSections = useMemo(() => getSelectablePersonalizedSections(mode), [mode]);
  const [selectedSections, setSelectedSections] = useState<PersonalizedPracticeSection[]>(selectableSections);
  const [readingPracticeMode, setReadingPracticeMode] = useState<PersonalizedReadingPracticeMode>('snippet');
  const [practice, setPractice] = useState<PersonalizedPracticeSet | null>(null);
  const [answers, setAnswers] = useState<PersonalizedPracticeAnswers>({});
  const [isGenerating, setIsGenerating] = useState(false);
  const [fallbackUsed, setFallbackUsed] = useState(false);
  const [submitted, setSubmitted] = useState<{
    correctCount: number;
    totalQuestions: number;
    wrongQuestionIds: string[];
  } | null>(null);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [profileMessage, setProfileMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [expandedHelpIds, setExpandedHelpIds] = useState<Record<string, boolean>>({});
  const [followupInputs, setFollowupInputs] = useState<Record<string, string>>({});
  const [followupReplies, setFollowupReplies] = useState<Record<string, string>>({});
  const [followupErrors, setFollowupErrors] = useState<Record<string, string>>({});
  const [followupLoadingIds, setFollowupLoadingIds] = useState<Record<string, boolean>>({});

  const resetGeneratedPractice = useCallback(() => {
    setPractice(null);
    setAnswers({});
    setSubmitted(null);
    setFallbackUsed(false);
    setProfileMessage('');
    setErrorMessage('');
    setExpandedHelpIds({});
    setFollowupInputs({});
    setFollowupReplies({});
    setFollowupErrors({});
    setFollowupLoadingIds({});
  }, []);

  const expectedQuestions = useMemo(() => getPersonalizedPracticeQuestionCount(questionCount), [questionCount]);
  const maxSectionCount = useMemo(
    () => getMaxSectionCount(expectedQuestions, selectableSections.length),
    [expectedQuestions, selectableSections.length]
  );
  const activeSections = useMemo(
    () => normalizeSectionSelection(selectedSections, selectableSections, maxSectionCount),
    [maxSectionCount, selectableSections, selectedSections]
  );
  const showReadingMode = activeSections.includes('reading');
  const estimatedMinutes = useMemo(
    () =>
      Math.max(
        1,
        practice?.questions.reduce((sum, question) => sum + question.estimatedMinutes, 0) ?? expectedQuestions * 3
      ),
    [expectedQuestions, practice?.questions]
  );

  useEffect(() => {
    setSelectedSections(selectableSections.slice(0, 1));
    setReadingPracticeMode('snippet');
    resetGeneratedPractice();
  }, [pathItem.id, mode, resetGeneratedPractice, selectableSections]);

  const handleQuestionCountChange = (count: number) => {
    if (isGenerating || count === questionCount) return;
    const nextMaxSectionCount = getMaxSectionCount(
      getPersonalizedPracticeQuestionCount(count),
      selectableSections.length
    );
    setQuestionCount(count);
    setSelectedSections((prev) => normalizeSectionSelection(prev, selectableSections, nextMaxSectionCount));
    resetGeneratedPractice();
  };

  const toggleSection = (section: PersonalizedPracticeSection) => {
    if (isGenerating) return;

    if (section !== 'reading' || (section === 'reading' && activeSections.includes('reading') && activeSections.length > 1)) {
      setReadingPracticeMode('snippet');
    }

    setSelectedSections((prev) => {
      const current = normalizeSectionSelection(prev, selectableSections, maxSectionCount);

      if (current.includes(section)) {
        if (current.length <= 1) return current;

        return current.filter((item) => item !== section);
      }

      if (maxSectionCount <= 1) {
        return [section];
      }

      if (current.length >= maxSectionCount) {
        return current;
      }

      return [...current, section];
    });
    resetGeneratedPractice();
  };

  const handleReadingPracticeModeChange = (nextMode: PersonalizedReadingPracticeMode) => {
    if (isGenerating || nextMode === readingPracticeMode) return;
    setReadingPracticeMode(nextMode);
    if (nextMode === 'full') {
      setSelectedSections(['reading']);
    }
    resetGeneratedPractice();
  };

  const handleGenerate = async () => {
    setIsGenerating(true);
    setSubmitted(null);
    setAnswers({});
    setProfileMessage('');
    setErrorMessage('');
    setExpandedHelpIds({});
    setFollowupInputs({});
    setFollowupReplies({});
    setFollowupErrors({});
    setFollowupLoadingIds({});

    try {
      const aiAvailability = await checkAiAvailability();
      const nextPractice = await generatePersonalizedPracticeSet({
        mode,
        profile,
        questionCount: expectedQuestions,
        pathItem,
        plan,
        language,
        useAi: aiAvailability.available,
        requestedSections: activeSections,
        readingPracticeMode,
        aiUnavailableReason: language === 'zh' ? aiAvailability.reasonZh : aiAvailability.reasonEn
      });
      setPractice(nextPractice);
      setFallbackUsed(!aiAvailability.available || nextPractice.generatedBy === 'local');
      setStartedAt(Date.now());
    } catch (error) {
      setErrorMessage(copy.generationFailed(toErrorMessage(error, 'AI generation failed')));
    } finally {
      setIsGenerating(false);
    }
  };

  const setAnswer = (question: PersonalizedPracticeQuestion, value: string | string[]) => {
    setAnswers((prev) => ({ ...prev, [question.id]: value }));
  };

  const toggleHelp = (questionId: string) => {
    setExpandedHelpIds((prev) => ({
      ...prev,
      [questionId]: !prev[questionId]
    }));
  };

  const updateFollowupInput = (questionId: string, value: string) => {
    setFollowupInputs((prev) => ({ ...prev, [questionId]: value }));
    setFollowupErrors((prev) => {
      if (!prev[questionId]) return prev;
      const next = { ...prev };
      delete next[questionId];
      return next;
    });
  };

  const handleFollowupSubmit = async (question: PersonalizedPracticeQuestion) => {
    const userMessage = (followupInputs[question.id] ?? '').trim();
    if (!userMessage) {
      setFollowupErrors((prev) => ({
        ...prev,
        [question.id]: copy.followupEmpty
      }));
      return;
    }

    setFollowupLoadingIds((prev) => ({ ...prev, [question.id]: true }));
    setFollowupErrors((prev) => {
      const next = { ...prev };
      delete next[question.id];
      return next;
    });

    try {
      const prompt = buildPersonalizedPracticeFollowupPrompt({
        language,
        modeId: mode,
        question,
        userAnswer: formatAnswer(answers[question.id], copy.unanswered),
        correctAnswer: formatAnswer(question.answer, copy.reference),
        userMessage
      });
      const reply = await generateAiText(prompt.userPrompt, {
        task: 'personalized-practice-followup',
        systemPrompt: prompt.systemPrompt,
        maxTokens: 360,
        temperature: 0.2,
        timeoutMs: 30000,
        outputProfile: 'short'
      });
      setFollowupReplies((prev) => ({ ...prev, [question.id]: reply.trim() }));
    } catch (error) {
      setFollowupErrors((prev) => ({
        ...prev,
        [question.id]: copy.followupFailed(toErrorMessage(error, 'AI request failed'))
      }));
    } finally {
      setFollowupLoadingIds((prev) => {
        const next = { ...prev };
        delete next[question.id];
        return next;
      });
    }
  };

  const toggleMultiAnswer = (question: PersonalizedPracticeQuestion, optionId: string) => {
    const current = Array.isArray(answers[question.id]) ? (answers[question.id] as string[]) : [];
    const next = current.includes(optionId) ? current.filter((item) => item !== optionId) : [...current, optionId];
    setAnswer(question, next);
  };

  const handleSubmit = async () => {
    if (!practice || submitted) return;
    setErrorMessage('');

    try {
      const score = scorePersonalizedPractice(practice, answers);
      const durationSeconds = startedAt
        ? Math.max(1, Math.round((Date.now() - startedAt) / 1000))
        : estimatedMinutes * 60;
      const record = addPracticeRecord({
        examType: mode,
        section: getPrimaryPracticeSection(practice.questions),
        source: 'ai-personalized-practice',
        difficulty: toRecordDifficulty(practice.difficulty),
        baselineAccuracy: getPracticeBenchmarkAccuracy(
          getPrimaryPracticeSection(practice.questions),
          toRecordDifficulty(practice.difficulty)
        ),
        totalQuestions: score.totalQuestions,
        correctCount: score.correctCount,
        accuracy: score.totalQuestions > 0 ? score.correctCount / score.totalQuestions : 0,
        wrongQuestionIds: score.wrongQuestionIds,
        durationSeconds
      });

      if (record) {
        const recentRecords = [record, ...getRecentPracticeRecords(mode, 5).filter((item) => item.id !== record.id)];
        const adjusted = await adjustProfileWithPractice(profile, recentRecords, { useAi: false });
        saveStoredLearningProfile(adjusted.profile);
        onProfileChange(adjusted.profile);
        setProfileMessage(
          copy.practiceFeedback(
            Math.round((score.totalQuestions > 0 ? score.correctCount / score.totalQuestions : 0) * 100),
            localizedTag(record.section, language, sectionLabels)
          )
        );
      }

      markPathItemComplete({
        examType: mode,
        pathItemId: pathItem.id,
        completedItemIds: practice.questions.map((question) => question.id),
        minutesUsed: Math.max(1, Math.round(durationSeconds / 60))
      });
      onCheckin();
      setSubmitted(score);
    } catch (error) {
      setErrorMessage(copy.submitFailed(toErrorMessage(error, 'Submission failed')));
    }
  };

  const renderAnswerInput = (question: PersonalizedPracticeQuestion) => {
    const isSubmitted = Boolean(submitted);
    const correctOptionIds = normalizeAnswerIds(question.answer);

    if (question.questionType === 'single_choice' && question.options?.length) {
      return (
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {question.options.map((option) => {
            const active = answers[question.id] === option.id;
            const isCorrectOption = correctOptionIds.includes(option.id);
            return (
              <button
                key={option.id}
                type="button"
                disabled={isSubmitted}
                onClick={() => setAnswer(question, option.id)}
                className={`rounded-lg border px-3 py-3 text-left text-sm transition ${getOptionClassName({
                  isSubmitted,
                  isSelected: active,
                  isCorrectOption
                })}`}
              >
                <span className="font-semibold">{option.id}. </span>
                {option.text}
              </button>
            );
          })}
        </div>
      );
    }

    if (question.questionType === 'multiple_choice' && question.options?.length) {
      return (
        <div className="mt-3">
          <p className="text-xs text-slate-500">{copy.multiHint}</p>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {question.options.map((option) => {
              const current = Array.isArray(answers[question.id]) ? (answers[question.id] as string[]) : [];
              const active = current.includes(option.id);
              const isCorrectOption = correctOptionIds.includes(option.id);
              return (
                <button
                  key={option.id}
                  type="button"
                  disabled={isSubmitted}
                  onClick={() => toggleMultiAnswer(question, option.id)}
                  className={`rounded-lg border px-3 py-3 text-left text-sm transition ${getOptionClassName({
                    isSubmitted,
                    isSelected: active,
                    isCorrectOption
                  })}`}
                >
                  <span className="font-semibold">{option.id}. </span>
                  {option.text}
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    const isLong =
      question.questionType === 'short_answer' ||
      question.questionType === 'rewrite' ||
      question.questionType === 'translation';
    const value = Array.isArray(answers[question.id])
      ? (answers[question.id] as string[]).join(', ')
      : (answers[question.id] ?? '');

    return isLong ? (
      <textarea
        disabled={Boolean(submitted)}
        value={value}
        onChange={(event) => setAnswer(question, event.target.value)}
        placeholder={copy.fill}
        className="mt-3 min-h-24 w-full rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm text-slate-900 outline-none transition focus:border-emerald-300"
      />
    ) : (
      <input
        disabled={Boolean(submitted)}
        value={value}
        onChange={(event) => setAnswer(question, event.target.value)}
        placeholder={copy.fill}
        className="mt-3 w-full rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm text-slate-900 outline-none transition focus:border-emerald-300"
      />
    );
  };

  return (
    <div className="mt-5 rounded-lg border border-emerald-200 bg-emerald-50/50 p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="text-[11px] uppercase tracking-normal text-emerald-700">{copy.eyebrow}</p>
          <h3 className="mt-2 text-xl font-semibold text-slate-950">{copy.title}</h3>
          <p className="mt-2 max-w-3xl text-sm leading-7 text-slate-600">{copy.description}</p>
        </div>
        <span className="rounded-full border border-emerald-200 bg-white px-3 py-1 text-xs font-semibold text-emerald-700">
          {copy.questionCount(expectedQuestions)}
        </span>
      </div>

      <div className="mt-5 rounded-lg border border-emerald-100 bg-white/75 p-3 shadow-sm">
        <div className="mb-3 flex items-center justify-between gap-3">
          <span className="text-sm font-semibold text-slate-700">{copy.questionAmount}</span>
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            {copy.questionCount(expectedQuestions)}
          </span>
        </div>
        <div className="grid grid-cols-5 gap-2 sm:flex sm:flex-wrap sm:gap-3">
          {PERSONALIZED_PRACTICE_QUESTION_OPTIONS.map((count) => (
            <button
              key={count}
              type="button"
              onClick={() => handleQuestionCountChange(count)}
              disabled={isGenerating}
              className={`inline-flex min-h-12 min-w-12 items-center justify-center gap-2 rounded-lg border-2 px-4 py-2 text-sm font-semibold shadow-sm transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-100 disabled:cursor-not-allowed disabled:opacity-60 ${
                questionCount === count
                  ? 'border-emerald-700 bg-emerald-600 text-white shadow-md shadow-emerald-100 ring-4 ring-emerald-100'
                  : 'border-slate-300 bg-white text-slate-700 hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-800'
              }`}
            >
              {questionCount === count && <CheckCircle2 className="h-4 w-4" />}
              {language === 'zh' ? `${count}题` : `${count}`}
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs leading-6 text-slate-500">{copy.questionAmountHint}</p>
      </div>

      <div className="mt-4 rounded-lg border border-emerald-100 bg-white/75 p-3 shadow-sm">
        <div className="mb-3 flex items-center justify-between gap-3">
          <span className="text-sm font-semibold text-slate-700">{copy.questionType}</span>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
            {copy.selectedTypeCount(activeSections.length, maxSectionCount)}
          </span>
        </div>
        <div className="flex flex-wrap gap-3">
          {selectableSections.map((section) => {
            const isActive = activeSections.includes(section);
            return (
              <button
                key={section}
                type="button"
                aria-pressed={isActive}
                onClick={() => toggleSection(section)}
                disabled={
                  isGenerating || (!isActive && activeSections.length >= maxSectionCount && maxSectionCount > 1)
                }
                className={`inline-flex min-h-12 min-w-24 items-center justify-center gap-2 rounded-lg border-2 px-5 py-2 text-sm font-semibold shadow-sm transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-100 disabled:cursor-not-allowed disabled:opacity-60 ${
                  isActive
                    ? 'border-emerald-700 bg-emerald-600 text-white shadow-md shadow-emerald-100 ring-4 ring-emerald-100'
                    : 'border-slate-300 bg-white text-slate-700 hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-800'
                }`}
              >
                {isActive && <CheckCircle2 className="h-4 w-4" />}
                {localizedTag(section, language, sectionLabels)}
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-xs leading-6 text-slate-500">{copy.questionTypeHint(maxSectionCount)}</p>
      </div>

      {showReadingMode && (
        <div className="mt-4 rounded-lg border border-emerald-100 bg-white/75 p-3 shadow-sm">
          <div className="mb-3 flex items-center justify-between gap-3">
            <span className="text-sm font-semibold text-slate-700">{copy.readingMode}</span>
            {readingPracticeMode === 'full' && (
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                {language === 'zh' ? '阅读专用' : 'Reading only'}
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-3">
            {(['snippet', 'full'] as const).map((item) => {
              const active = readingPracticeMode === item;
              return (
                <button
                  key={item}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleReadingPracticeModeChange(item)}
                  disabled={isGenerating}
                  className={`inline-flex min-h-12 min-w-32 items-center justify-center gap-2 rounded-lg border-2 px-5 py-2 text-sm font-semibold shadow-sm transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-100 disabled:cursor-not-allowed disabled:opacity-60 ${
                    active
                      ? 'border-emerald-700 bg-emerald-600 text-white shadow-md shadow-emerald-100 ring-4 ring-emerald-100'
                      : 'border-slate-300 bg-white text-slate-700 hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-800'
                  }`}
                >
                  {active && <CheckCircle2 className="h-4 w-4" />}
                  {item === 'full' ? copy.readingFull : copy.readingSnippet}
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-xs leading-6 text-slate-500">{copy.readingModeHint}</p>
          {readingPracticeMode === 'full' && (
            <p className="mt-1 text-xs leading-6 text-emerald-700">{copy.readingFullLocksType}</p>
          )}
        </div>
      )}

      <div className="mt-5 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => void handleGenerate()}
          disabled={isGenerating}
          className="inline-flex items-center gap-2 rounded-lg bg-slate-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isGenerating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {isGenerating ? copy.generating : practice ? copy.regenerate : copy.generate}
        </button>
        {submitted && (
          <span className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-white px-4 py-3 text-sm font-semibold text-emerald-700">
            <CheckCircle2 className="h-4 w-4" />
            {copy.submitted}
          </span>
        )}
      </div>

      {errorMessage && (
        <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-6 text-rose-700">
          {errorMessage}
        </div>
      )}

      {fallbackUsed && (
        <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <p>{copy.fallback}</p>
          {practice?.fallbackReason && (
            <p className="mt-1 text-xs leading-6">{copy.fallbackReason(practice.fallbackReason)}</p>
          )}
        </div>
      )}

      {isCompletedToday && !submitted && (
        <div className="mt-4 rounded-lg border border-emerald-200 bg-white px-4 py-3 text-sm text-emerald-700">
          {copy.pathCompleted}
        </div>
      )}

      {practice && (
        <div className="mt-5 rounded-lg border border-slate-200 bg-white p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h4 className="text-lg font-semibold text-slate-950">{practice.title}</h4>
              <p className="mt-2 text-sm leading-7 text-slate-600">{practice.coachNote || copy.nonOfficial}</p>
            </div>
            <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-600">
              {practice.generatedBy === 'ai' ? copy.aiBadge : copy.localBadge}
            </span>
          </div>

          {submitted && (
            <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-4">
              <p className="font-semibold text-emerald-800">
                {copy.score(submitted.correctCount, submitted.totalQuestions)}
              </p>
              {profileMessage && <p className="mt-2 text-sm text-emerald-700">{profileMessage}</p>}
            </div>
          )}

          <div className="mt-4 space-y-4">
            {practice.questions.map((question, index) => {
              const correct = submitted ? isPersonalizedAnswerCorrect(question, answers[question.id]) : false;
              return (
                <div key={question.id} className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-slate-950 px-2 py-0.5 text-[11px] font-semibold text-white">
                      Q{index + 1}
                    </span>
                    <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[11px] text-slate-600">
                      {localizedTag(question.section, language, sectionLabels)}
                    </span>
                    <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[11px] text-slate-600">
                      {localizedTag(question.difficulty, language, difficultyLabels)}
                    </span>
                    {submitted && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          correct ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        {correct ? copy.correct : copy.review}
                      </span>
                    )}
                  </div>
                  <p className="mt-3 text-sm leading-7 text-slate-700">{question.context}</p>
                  {question.sourceFile && (
                    <p className="mt-1 text-[11px] uppercase tracking-normal text-slate-500">
                      {copy.source}: {question.sourceFile}
                    </p>
                  )}
                  <p className="mt-3 font-semibold leading-7 text-slate-950">{question.stem}</p>
                  {renderAnswerInput(question)}

                  {submitted && (
                    <div className="mt-4 rounded-lg border border-slate-200 bg-white p-4 text-sm leading-7 text-slate-700">
                      <p>
                        <span className="font-semibold text-slate-950">{copy.yourAnswer}: </span>
                        {formatAnswer(answers[question.id], copy.unanswered)}
                      </p>
                      <p>
                        <span className="font-semibold text-slate-950">{copy.correctAnswer}: </span>
                        {formatAnswer(question.answer, copy.reference)}
                      </p>
                      <p>
                        <span className="font-semibold text-slate-950">{copy.explanation}: </span>
                        {question.explanation}
                      </p>
                      {question.section === 'reading' &&
                        (question.contextTranslation ||
                          question.stemTranslation ||
                          question.optionTranslations?.length ||
                          question.evidenceQuote) && (
                          <div className="mt-3 rounded-lg border border-sky-100 bg-sky-50 p-3 text-xs leading-6 text-slate-700">
                            <p className="font-semibold text-sky-900">{copy.chineseReference}</p>
                            {index === 0 && question.contextTranslation && (
                              <p className="mt-2">
                                <span className="font-semibold text-slate-950">{copy.passageChinese}: </span>
                                {question.contextTranslation}
                              </p>
                            )}
                            {question.stemTranslation && (
                              <p className="mt-2">
                                <span className="font-semibold text-slate-950">{copy.questionChinese}: </span>
                                {question.stemTranslation}
                              </p>
                            )}
                            {question.optionTranslations?.length ? (
                              <div className="mt-2">
                                <p className="font-semibold text-slate-950">{copy.optionsChinese}</p>
                                <div className="mt-1 grid gap-1 sm:grid-cols-2">
                                  {question.optionTranslations.map((option) => (
                                    <p key={`${question.id}-translation-${option.id}`}>
                                      <span className="font-semibold">{option.id}. </span>
                                      {option.text}
                                    </p>
                                  ))}
                                </div>
                              </div>
                            ) : null}
                            {question.evidenceQuote && (
                              <p className="mt-2">
                                <span className="font-semibold text-slate-950">{copy.evidenceQuote}: </span>
                                {question.evidenceQuote}
                              </p>
                            )}
                          </div>
                        )}
                      <button
                        type="button"
                        onClick={() => toggleHelp(question.id)}
                        className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 transition hover:border-amber-400 hover:bg-amber-100"
                      >
                        <MessageCircleQuestion className="h-3.5 w-3.5" />
                        {copy.stillStuck}
                        <ChevronDown
                          className={`h-3.5 w-3.5 transition ${expandedHelpIds[question.id] ? 'rotate-180' : ''}`}
                        />
                      </button>
                      {expandedHelpIds[question.id] && (
                        <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-xs leading-6 text-slate-800">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <p className="inline-flex items-center gap-1 font-semibold text-amber-900">
                                <MessageCircleQuestion className="h-3.5 w-3.5" />
                                {copy.followupTitle}
                              </p>
                              <p className="mt-1 text-slate-600">{copy.followupHint}</p>
                            </div>
                            <span className="rounded-full bg-white px-2 py-0.5 text-slate-600">
                              {localizedTag(question.section, language, sectionLabels)}
                            </span>
                          </div>

                          <textarea
                            value={followupInputs[question.id] ?? ''}
                            onChange={(event) => updateFollowupInput(question.id, event.target.value)}
                            placeholder={copy.followupPlaceholder}
                            className="mt-3 min-h-20 w-full resize-none rounded-lg border border-amber-200 bg-white px-3 py-2 text-sm leading-6 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-amber-400 focus:ring-2 focus:ring-amber-100"
                          />
                          <div className="mt-2 flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => void handleFollowupSubmit(question)}
                              disabled={Boolean(followupLoadingIds[question.id])}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-950 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              {followupLoadingIds[question.id] ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <SendHorizontal className="h-3.5 w-3.5" />
                              )}
                              {followupLoadingIds[question.id] ? copy.followupAsking : copy.followupAsk}
                            </button>
                            {followupErrors[question.id] && (
                              <span className="text-xs font-medium text-rose-700">{followupErrors[question.id]}</span>
                            )}
                          </div>

                          {followupReplies[question.id] && (
                            <div className="mt-3 rounded-lg border border-emerald-100 bg-white p-3">
                              <p className="font-semibold text-emerald-800">{copy.followupAiReply}</p>
                              <p className="mt-1 whitespace-pre-wrap text-slate-700">{followupReplies[question.id]}</p>
                            </div>
                          )}

                          <div className="mt-3 rounded-lg border border-slate-100 bg-white p-3">
                            <p className="font-semibold text-slate-950">{copy.answerCompare}</p>
                            <p className="mt-1">
                              {copy.yourAnswer}: {formatAnswer(answers[question.id], copy.unanswered)}
                            </p>
                            <p className="mt-1 text-emerald-800">
                              {copy.correctAnswer}: {formatAnswer(question.answer, copy.reference)}
                            </p>
                            <p className="mt-1 text-slate-700">
                              {copy.explanation}: {question.explanation}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => void handleSubmit()}
              disabled={Boolean(submitted)}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4" />
              {submitted ? copy.submitted : copy.submit}
            </button>
            {submitted && (
              <button
                type="button"
                onClick={() => {
                  setPractice(null);
                  setAnswers({});
                  setSubmitted(null);
                  setProfileMessage('');
                  setErrorMessage('');
                  setExpandedHelpIds({});
                  setFollowupInputs({});
                  setFollowupReplies({});
                  setFollowupErrors({});
                  setFollowupLoadingIds({});
                }}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-300"
              >
                <RotateCcw className="h-4 w-4" />
                {copy.regenerate}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
