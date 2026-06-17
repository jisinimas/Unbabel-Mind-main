"use client";

import { useParams, useRouter } from 'next/navigation';
import { useEffect, useMemo, useState, useRef } from 'react';
import { ArrowRight, BookOpen, Home, Lightbulb, Loader2, MessageCircleQuestion, SendHorizontal, Sparkles, Target } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { loadPassage, loadQuestions, loadHighlights, loadExplanations, getResultsWithCorrectAnswers } from '@/utils/reading';
import { useTestPageTitle } from '@/utils/usePageTitle';
import { useLanguage } from '@/contexts/LanguageContext';
import { buildReadingFollowupPrompt } from '@/data/aiPrompts';
import { generateAiText } from '@/utils/aiClient';
import { toErrorMessage } from '@/utils/errorMessage';

interface Question {
  type: string;
  text?: string;
  number?: number;
  question?: string;
  options?: string[];
  correctAnswer?: string;
}

interface Highlight {
  text: string;
  start: number;
  end: number;
}

type ReviewResult = {
  questionId: number;
  userAnswer: string[];
  correctAnswer: string;
  isCorrect: boolean;
};

type ReadingEvidence = {
  number: number;
  text: string;
};

type ActiveFollowup = {
  questionNumber: number;
  question?: Question;
  userAnswer: string;
  correctAnswer: string;
  evidence: ReadingEvidence[];
};

const getReadingReviewCopy = (language: 'zh' | 'en') =>
  language === 'zh'
    ? {
        loading: '加载中...',
        backAria: '返回学习工作台',
        cockpit: '复盘面板',
        titlePrefix: '阅读篇章',
        stages: { 1: '预览与扫读', 2: '定位细节', 3: '推理与匹配', 4: '收尾检查' } as Record<number, string>,
        fallbackStage: '复盘洞察',
        score: '得分',
        correct: '答对',
        accuracy: '正确率',
        stage: '阶段',
        highlights: '高亮',
        examReady: '可以冲刺',
        needsPolish: '需要打磨',
        saved: '处已保存',
        aiLoading: '正在整理本地精讲...',
        aiEmpty: '点击题目下方“还不会？”，先输入你的问题，再让 AI 针对这道题讲解。',
        askTitle: '向 AI 追问这道题',
        askNote: '请先写出你卡住的地方，例如“为什么不是 C？”“定位句怎么看？”“这句话怎么翻译？”。',
        askPlaceholder: '输入你的追问...',
        askButton: '发送追问',
        asking: '正在讲解...',
        askEmpty: '请先输入你的问题。',
        askFailed: (reason: string) => `AI 追问暂不可用：${reason}`,
        selectedQuestion: '当前题目',
        fallbackGuideTitle: '本地预写解析',
        passage: '原文',
        yourAnswers: '你的答案',
        yourAnswer: '你的答案',
        correctAnswer: '正确答案',
        breakdown: '还不会？',
        totalQuestions: '总题数',
        correctAnswers: '答对题数',
        suggestionsTitle: 'English Atlas 建议',
        suggestionsDescription: '基于错题和预写解析生成的本地复盘提醒。',
        suggestionsLoading: '正在整理本地建议...',
        backToDashboard: '返回工作台',
        nextExercise: '下一组练习',
        highlight: '高亮',
        clearHighlight: '清除高亮',
        paraphrase: '查看选中文本释义',
        localGuideNote: '以下内容来自题库预写解析，不消耗 AI token。',
        noEvidence: '本题暂未配置独立解析，请回到原文定位题干关键词与正确答案。',
        defaultSuggestions: [
          '复盘错题对应的题型和定位线索',
          '练习用关键词回到原文定位答案',
          '整理同义替换和高频词块',
          '把易错题型加入下一轮限时训练'
        ]
      }
    : {
        loading: 'Loading...',
        backAria: 'Back to dashboard',
        cockpit: 'Review cockpit',
        titlePrefix: 'Reading Passage',
        stages: { 1: 'Preview & skim', 2: 'Locate details', 3: 'Reason & match', 4: 'Final sweep' } as Record<number, string>,
        fallbackStage: 'Review insights',
        score: 'Score',
        correct: 'Correct',
        accuracy: 'Accuracy',
        stage: 'Stage',
        highlights: 'Highlights',
        examReady: 'Exam ready',
        needsPolish: 'Needs polish',
        saved: 'saved',
        aiLoading: 'Preparing the local guide...',
        aiEmpty: 'Click “Still stuck?” under a question, type your question, then ask AI for targeted help.',
        askTitle: 'Ask AI about this question',
        askNote: 'Type the exact point you are stuck on, such as “Why not C?”, “How do I locate it?”, or “How should I translate this sentence?”.',
        askPlaceholder: 'Type your follow-up question...',
        askButton: 'Send question',
        asking: 'Explaining...',
        askEmpty: 'Type your question first.',
        askFailed: (reason: string) => `AI follow-up is unavailable: ${reason}`,
        selectedQuestion: 'Selected question',
        fallbackGuideTitle: 'Local stored explanation',
        passage: 'Passage',
        yourAnswers: 'Your answers',
        yourAnswer: 'Your answer',
        correctAnswer: 'Correct answer',
        breakdown: 'Still stuck?',
        totalQuestions: 'Total questions',
        correctAnswers: 'Correct answers',
        suggestionsTitle: 'English Atlas suggestions',
        suggestionsDescription: 'Local review nudges based on wrong answers and stored explanations.',
        suggestionsLoading: 'Preparing local suggestions...',
        backToDashboard: 'Back to dashboard',
        nextExercise: 'Next exercise',
        highlight: 'Highlight',
        clearHighlight: 'Clear highlight',
        paraphrase: 'Explain selected text',
        localGuideNote: 'This uses the prewritten local explanation bank and does not spend AI tokens.',
        noEvidence: 'No separate explanation is stored for this item yet. Locate the stem keywords and correct answer in the passage.',
        defaultSuggestions: [
          'Focus on reading comprehension strategies',
          'Practice identifying key information in passages',
          'Work on vocabulary building exercises',
          'Review question types you struggled with'
        ]
      };

const getQuestionText = (question?: Question) => {
  if (!question) return '';
  if ('question' in question && question.question) return question.question;
  if ('text' in question && question.text) return question.text;
  return '';
};

const getQuestionOptions = (question?: Question) => {
  if (!question || !('options' in question) || !question.options?.length) return '';
  return question.options.join(' / ');
};

const getReadingSourceLabel = (id: string) => {
  if (id === '40') return 'CET-4';
  if (id === '41') return 'CET-6';
  if (id === '30') return 'TOEFL';
  return 'Reading';
};

const buildLocalQuestionGuide = ({
  language,
  question,
  questionNumber,
  userAnswer,
  correctAnswer,
  evidence,
  localGuideNote,
  noEvidence
}: {
  language: 'zh' | 'en';
  question?: Question;
  questionNumber: number;
  userAnswer: string;
  correctAnswer: string;
  evidence: ReadingEvidence[];
  localGuideNote: string;
  noEvidence: string;
}) => {
  const evidenceText = evidence.map(item => item.text).filter(Boolean).join('\n');
  const questionText = getQuestionText(question);
  const optionsText = getQuestionOptions(question);
  const typeText = question?.type ?? 'reading';

  if (language === 'zh') {
    return [
      `Q${questionNumber} 本地精讲`,
      localGuideNote,
      '',
      `题型：${typeText}`,
      questionText ? `题干：${questionText}` : '',
      optionsText ? `选项：${optionsText}` : '',
      `你的答案：${userAnswer || '未作答'}`,
      `正确答案：${correctAnswer || 'N/A'}`,
      '',
      '预写解析：',
      evidenceText || noEvidence,
      '',
      '复盘动作：先圈出题干关键词，再回到定位句核对同义替换；如果答案相反，重点检查否定词、比较关系和转折词。'
    ]
      .filter(Boolean)
      .join('\n');
  }

  return [
    `Q${questionNumber} local guide`,
    localGuideNote,
    '',
    `Type: ${typeText}`,
    questionText ? `Question: ${questionText}` : '',
    optionsText ? `Options: ${optionsText}` : '',
    `Your answer: ${userAnswer || 'Unanswered'}`,
    `Correct answer: ${correctAnswer || 'N/A'}`,
    '',
    'Stored explanation:',
    evidenceText || noEvidence,
    '',
    'Review action: underline the stem keywords, return to the evidence sentence, and check paraphrase, negation, comparison, and contrast signals.'
  ]
    .filter(Boolean)
    .join('\n');
};

const buildLocalReviewSuggestions = ({
  language,
  wrongQuestions,
  evidence,
  fallback
}: {
  language: 'zh' | 'en';
  wrongQuestions: Array<Question & { userAnswer: string; correctAnswer: string }>;
  evidence: ReadingEvidence[];
  fallback: string[];
}) => {
  if (wrongQuestions.length === 0) return fallback;

  const suggestions = wrongQuestions.slice(0, 5).map(question => {
    const evidenceText = evidence.find(item => item.number === question.number)?.text ?? '';
    if (language === 'zh') {
      const clue = evidenceText ? `定位句：${evidenceText.slice(0, 52)}${evidenceText.length > 52 ? '...' : ''}` : '回到题干关键词定位原文';
      return `Q${question.number}：复盘 ${question.type} 题，${clue}`;
    }
    const clue = evidenceText ? `evidence: ${evidenceText.slice(0, 52)}${evidenceText.length > 52 ? '...' : ''}` : 'locate the stem keywords';
    return `Q${question.number}: review this ${question.type} item, ${clue}`;
  });

  return [...suggestions, ...fallback].slice(0, 5);
};

export default function ReviewPage() {
  useTestPageTitle();
  
  const router = useRouter();
  const params = useParams();
  const { user, loading } = useAuth();
  const { language } = useLanguage();
  const copy = useMemo(() => getReadingReviewCopy(language), [language]);
  const { id, type } = params as { id: string; type: string };
  
  const [passageTitle, setPassageTitle] = useState('');
  const [passageContent, setPassageContent] = useState('');
  const [questions, setQuestions] = useState<Question[]>([]);
  const [highlights, setHighlights] = useState<Highlight[]>([]);
  const [showContextMenu, setShowContextMenu] = useState(false);
  const [contextMenuPosition, setContextMenuPosition] = useState({ x: 0, y: 0 });
  const contextMenuRef = useRef<HTMLDivElement>(null);
  const [aiResponse, setAiResponse] = useState('');
  const [isFollowupLoading, setIsFollowupLoading] = useState(false);
  const [followupQuestion, setFollowupQuestion] = useState('');
  const [followupError, setFollowupError] = useState('');
  const [activeFollowup, setActiveFollowup] = useState<ActiveFollowup | null>(null);
  const isSuggestionsLoading = false;
  const [evidence, setEvidence] = useState<{ number: number; text: string }[]>([]);
  const [aiSuggestions, setAiSuggestions] = useState<string[]>([]);
  const [results, setResults] = useState<ReviewResult[]>([]);

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
      return;
    }
  }, [user, loading, router]);

  useEffect(() => {
    (async () => {
      const { title, content } = await loadPassage(id, type);
      setPassageTitle(title);
      setPassageContent(content);
    })();
    
    (async () => setQuestions(await loadQuestions(id, type)))();
    
    (async () => {
      if (user) {
        const backendResults = await getResultsWithCorrectAnswers(Number(user.id), Number(id), Number(type));
        setResults(backendResults);
      }
    })();
    
    setHighlights(loadHighlights(id, type));
    
    (async () => setEvidence(await loadExplanations(id, type)))();
  }, [id, type, user]);

  useEffect(() => {
    if (questions.length > 0 && results.length > 0) {
      const wrongQuestions = results
        .filter(result => !result.isCorrect)
        .flatMap(result => {
          const question = questions.find(q => q.number === result.questionId);
          if (!question) return [];
          return {
            ...question,
            userAnswer: result.userAnswer[0] || '',
            correctAnswer: result.correctAnswer
          };
        });

      if (wrongQuestions.length === 0) {
        setAiSuggestions(copy.defaultSuggestions);
        return;
      }

      setAiSuggestions(
        buildLocalReviewSuggestions({
          language,
          wrongQuestions,
          evidence,
          fallback: copy.defaultSuggestions
        })
      );
    }
  }, [questions, results, evidence, copy, language]);

  const handleNavigation = (direction: 'back' | 'next') => {
    const singlePassageIds = new Set(['30', '40', '41']);
    const maxQuestionType = singlePassageIds.has(id) ? 1 : 4;

    if (direction === 'back') {
      router.push('/dashboard?tab=Reading');
    } else {
      const nextType = Number(type) + 1;
      if (nextType >= 1 && nextType <= maxQuestionType) {
        router.push(`/reading/${id}/${nextType}`);
      }
    }
  };

  const handleContextMenu = (event: React.MouseEvent) => {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0 || selection.toString().trim() === '') return;

    const range = selection.getRangeAt(0);
    if (!(event.currentTarget as HTMLElement).contains(range.commonAncestorContainer)) return;

    event.preventDefault();
    setContextMenuPosition({ x: event.pageX, y: event.pageY });
    setShowContextMenu(true);
  };

  const handleHighlight = () => {
    const selection = window.getSelection();
    const container = document.querySelector('.passage-content');
    if (!selection || selection.rangeCount === 0 || !container || selection.toString().trim() === '') {
      setShowContextMenu(false);
      return;
    }
    
    const selectedText = selection.toString().trim();
    const range = selection.getRangeAt(0);
    if (!container.contains(range.commonAncestorContainer)) {
      setShowContextMenu(false);
      return;
    }

    const passageRange = range.cloneRange();
    passageRange.selectNodeContents(container);
    passageRange.setEnd(range.startContainer, range.startOffset);
    const start = passageRange.toString().length;
    
    setHighlights(prev => [...prev, { text: selectedText, start, end: start + selectedText.length }]);
    setShowContextMenu(false);
  };

  const handleClearHighlight = () => {
    const selection = window.getSelection();
    const container = document.querySelector('.passage-content');
    if (!selection || selection.rangeCount === 0 || !container || selection.toString().trim() === '') {
      setShowContextMenu(false);
      return;
    }
    
    const selectedText = selection.toString().trim();
    const range = selection.getRangeAt(0);
    if (!container.contains(range.commonAncestorContainer)) {
      setShowContextMenu(false);
      return;
    }

    const passageRange = range.cloneRange();
    passageRange.selectNodeContents(container);
    passageRange.setEnd(range.startContainer, range.startOffset);
    const start = passageRange.toString().length;
    const end = start + selectedText.length;
    
    setHighlights(prev => prev.filter(h => !(start <= h.end && end >= h.start)));
    setShowContextMenu(false);
  };

  const handleParaphrase = async () => {
    const selection = window.getSelection();
    if (!selection) return;
    
    const selectedText = selection.toString().trim();
    if (!selectedText) return;
    
    setActiveFollowup(null);
    setFollowupQuestion('');
    setFollowupError('');
    setAiResponse(
      language === 'zh'
        ? [
            '选中文本释义',
            copy.localGuideNote,
            '',
            `原文：${selectedText}`,
            '',
            '理解方法：先拆主谓宾，再看修饰成分；遇到从句先判断它修饰哪个名词或补充哪件事。',
            '复盘动作：把这段中的关键词、否定词、比较词和转折词标出来，再回到题目选项做同义替换。'
          ].join('\n')
        : [
            'Selected-text guide',
            copy.localGuideNote,
            '',
            `Text: ${selectedText}`,
            '',
            'Method: identify the main subject-verb-object first, then attach modifiers and clauses.',
            'Review action: mark keywords, negation, comparison, and contrast signals before matching options.'
          ].join('\n')
    );
    setShowContextMenu(false);
  };

  const handleExplain = (questionNumber: number, userAnswer: string, correctAnswer: string) => {
    const question = questions.find(q => q.number === questionNumber);
    setActiveFollowup({
      questionNumber,
      question,
      userAnswer,
      correctAnswer,
      evidence: evidence.filter(item => item.number === questionNumber)
    });
    setFollowupQuestion('');
    setFollowupError('');
    setAiResponse('');
  };

  const handleAskFollowup = async () => {
    const message = followupQuestion.trim();
    if (!activeFollowup) return;
    if (!message) {
      setFollowupError(copy.askEmpty);
      return;
    }

    const questionText = getQuestionText(activeFollowup.question);
    const optionsText = getQuestionOptions(activeFollowup.question);
    const evidenceText = activeFollowup.evidence.map(item => item.text).filter(Boolean).join('\n');
    const passageExcerpt = evidenceText || passageContent.slice(0, 700);

    setIsFollowupLoading(true);
    setFollowupError('');
    setAiResponse('');

    try {
      const prompt = buildReadingFollowupPrompt({
        source: getReadingSourceLabel(id),
        test: Number(type),
        passageTitle,
        questionNumber: activeFollowup.questionNumber,
        questionType: activeFollowup.question?.type ?? 'reading',
        questionText: [questionText, optionsText ? `Options: ${optionsText}` : ''].filter(Boolean).join('\n'),
        userAnswer: activeFollowup.userAnswer,
        correctAnswer: activeFollowup.correctAnswer,
        standardExplanation: evidenceText || copy.noEvidence,
        evidenceQuote: evidenceText,
        passageKnowledgeSnippet: copy.noEvidence,
        passageExcerpt,
        userMessage: message
      });

      const generated = await generateAiText(prompt.userPrompt, {
        task: 'ielts-reading-followup-tutor',
        systemPrompt: prompt.systemPrompt,
        maxTokens: prompt.outputProfile === 'translation' ? 512 : 320,
        temperature: 0.2,
        timeoutMs: 45000,
        outputProfile: prompt.outputProfile
      });

      setAiResponse(generated.trim());
    } catch (error) {
      setFollowupError(copy.askFailed(toErrorMessage(error, 'AI request failed')));
      setAiResponse(
        buildLocalQuestionGuide({
          language,
          question: activeFollowup.question,
          questionNumber: activeFollowup.questionNumber,
          userAnswer: activeFollowup.userAnswer,
          correctAnswer: activeFollowup.correctAnswer,
          evidence: activeFollowup.evidence,
          localGuideNote: copy.localGuideNote,
          noEvidence: copy.noEvidence
        })
      );
    } finally {
      setIsFollowupLoading(false);
    }
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (contextMenuRef.current && !contextMenuRef.current.contains(event.target as Node)) {
        setShowContextMenu(false);
      }
    };
    
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  if (loading) {
    return (
      <div className="app-page min-h-screen flex justify-center">
        <div className="text-slate-600 text-sm">{copy.loading}</div>
      </div>
    );
  }

  if (!user) return null;

  const totalQuestions = results.length;
  const correctAnswers = results.filter(r => r.isCorrect).length;
  const scorePercent = totalQuestions ? Math.round((correctAnswers / totalQuestions) * 100) : 0;
  const highlightCount = highlights.length;
  const stageLabel = copy.stages[Number(type)] || copy.fallbackStage;
  const singlePassageIds = new Set(['30', '40', '41']);
  const maxQuestionType = singlePassageIds.has(id) ? 1 : 4;

  return (
    <div className="app-page min-h-screen text-slate-900">
      <div className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6 lg:py-8">
          <header className="flex flex-col gap-6 surface-card p-5 sm:p-6 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => router.push('/dashboard?tab=Reading')}
                className="rounded-2xl interactive border border-slate-200 bg-white p-3 text-slate-600 hover:border-slate-300 hover:text-slate-950 transition"
                aria-label={copy.backAria}
              >
                <Home className="h-5 w-5" />
              </button>
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">{copy.cockpit}</p>
                <h1 className="text-2xl font-semibold">{copy.titlePrefix} {type}</h1>
                <p className="text-sm text-slate-600">{stageLabel}</p>
              </div>
            </div>
            <div className="flex gap-4 text-sm text-slate-700 flex-wrap">
              <div className="rounded-2xl surface-muted px-4 py-3">
                <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">{copy.score}</p>
                <p className="text-3xl font-semibold text-slate-950">{scorePercent}%</p>
              </div>
              <div className="rounded-2xl surface-muted px-4 py-3">
                <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">{copy.correct}</p>
                <p className="text-lg font-semibold text-slate-950">{correctAnswers}/{totalQuestions || '-'}</p>
              </div>
            </div>
          </header>

          <section className="grid gap-4 rounded-[32px] surface-card p-6 backdrop-blur-xl md:grid-cols-3">
            <div className="flex items-center gap-3 rounded-2xl surface-panel px-4 py-3">
              <Target className="h-5 w-5 text-emerald-400" />
              <div>
                <p className="text-[11px] uppercase tracking-[0.4em] text-slate-500">{copy.accuracy}</p>
                <p className="text-base font-semibold text-slate-950">{scorePercent >= 70 ? copy.examReady : copy.needsPolish}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-2xl surface-panel px-4 py-3">
              <BookOpen className="h-5 w-5 text-sky-400" />
              <div>
                <p className="text-[11px] uppercase tracking-[0.4em] text-slate-500">{copy.stage}</p>
                <p className="text-base font-semibold text-slate-950">{stageLabel}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-2xl surface-panel px-4 py-3">
              <Lightbulb className="h-5 w-5 text-amber-300" />
              <div>
                <p className="text-[11px] uppercase tracking-[0.4em] text-slate-500">{copy.highlights}</p>
                <p className="text-base font-semibold text-slate-950">{highlightCount} {copy.saved}</p>
              </div>
            </div>
          </section>

          <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,2fr)_minmax(0,1.2fr)] items-start">
            <div className="rounded-[28px] surface-panel p-6 backdrop-blur-2xl shadow-[0_25px_60px_rgba(2,6,23,0.45)] h-[80vh] overflow-y-auto">
              <div className="flex items-center gap-2 mb-4">
                <Sparkles className="h-5 w-5 text-sky-400" />
                <h2 className="text-lg font-semibold text-slate-950">English Atlas AI</h2>
              </div>
              {activeFollowup ? (
                <div className="space-y-4 text-sm text-slate-700">
                  <div className="rounded-2xl border border-slate-200 bg-white p-4">
                    <p className="inline-flex items-center gap-2 font-semibold text-slate-950">
                      <MessageCircleQuestion className="h-4 w-4 text-amber-600" />
                      {copy.askTitle}
                    </p>
                    <p className="mt-2 text-xs leading-5 text-slate-600">{copy.askNote}</p>
                    <div className="mt-3 rounded-xl bg-slate-50 p-3 text-xs leading-5 text-slate-700">
                      <p className="font-semibold text-slate-950">{copy.selectedQuestion} Q{activeFollowup.questionNumber}</p>
                      <p className="mt-1">{getQuestionText(activeFollowup.question)}</p>
                    </div>
                  </div>

                  <textarea
                    value={followupQuestion}
                    onChange={event => {
                      setFollowupQuestion(event.target.value);
                      if (followupError) setFollowupError('');
                    }}
                    placeholder={copy.askPlaceholder}
                    className="min-h-28 w-full resize-none rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm leading-6 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-amber-300 focus:ring-2 focus:ring-amber-100"
                  />

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleAskFollowup()}
                      disabled={isFollowupLoading}
                      className="inline-flex items-center gap-2 rounded-2xl bg-slate-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isFollowupLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <SendHorizontal className="h-4 w-4" />}
                      {isFollowupLoading ? copy.asking : copy.askButton}
                    </button>
                    {followupError ? <p className="text-xs font-medium text-rose-700">{followupError}</p> : null}
                  </div>

                  {aiResponse ? (
                    <div className="whitespace-pre-wrap rounded-2xl border border-emerald-100 bg-white p-4 text-sm leading-6 text-slate-700">
                      {aiResponse}
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs leading-5 text-slate-600">
                      {language === 'zh'
                        ? 'AI 不会在你提问前自动生成解析。你可以问选项排除、定位句、长难句翻译或词汇含义。'
                        : 'AI will not generate an explanation before you ask. You can ask about options, evidence, sentence meaning, or vocabulary.'}
                    </div>
                  )}
                </div>
              ) : aiResponse ? (
                <div className="space-y-4 whitespace-pre-wrap text-sm text-slate-700">
                  {aiResponse}
                </div>
              ) : (
                <div className="text-center text-slate-500 text-sm mt-6">{copy.aiEmpty}</div>
              )}
            </div>
            <div className="rounded-[28px] surface-panel p-6 backdrop-blur-2xl shadow-[0_25px_60px_rgba(2,6,23,0.45)] h-[80vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.4em] text-slate-500">{copy.passage}</p>
                  <h2 className="text-2xl font-semibold text-slate-950">{passageTitle}</h2>
                </div>
              </div>
              <div className="whitespace-pre-wrap text-base leading-relaxed text-slate-700 passage-content" onContextMenu={handleContextMenu}>
                {(() => {
                  let lastIndex = 0;
                  const sortedHighlights = [...highlights].sort((a, b) => a.start - b.start);
                  const result = [];
                  sortedHighlights.forEach((highlight, index) => {
                    if (highlight.start > lastIndex) {
                      result.push(<span key={`text-${index}`}>{passageContent.slice(lastIndex, highlight.start)}</span>);
                    }
                    result.push(<span key={`highlight-${index}`} className="rounded-sm bg-amber-100 px-0.5 text-slate-950 ring-1 ring-amber-200">{passageContent.slice(highlight.start, highlight.end)}</span>);
                    lastIndex = highlight.end;
                  });
                  if (lastIndex < passageContent.length) {
                    result.push(<span key="text-last">{passageContent.slice(lastIndex)}</span>);
                  }
                  return result;
                })()}
              </div>
              {showContextMenu && (
                <div
                  ref={contextMenuRef}
                  className="fixed z-50 overflow-hidden rounded-2xl border border-slate-200 bg-white text-sm text-slate-700 shadow-2xl"
                  style={{ left: contextMenuPosition.x, top: contextMenuPosition.y }}
                >
                  <button className="w-full px-4 py-2 text-left transition hover:bg-slate-50" onClick={handleHighlight}>
                    {copy.highlight}
                  </button>
                  <button className="w-full px-4 py-2 text-left transition hover:bg-slate-50" onClick={handleClearHighlight}>
                    {copy.clearHighlight}
                  </button>
                  <button className="w-full px-4 py-2 text-left transition hover:bg-slate-50" onClick={handleParaphrase}>
                    {copy.paraphrase}
                  </button>
                </div>
              )}
            </div>
            <div className="space-y-6">
              <div className="rounded-[28px] surface-panel p-6 backdrop-blur-2xl shadow-[0_25px_60px_rgba(2,6,23,0.45)] h-[80vh] overflow-y-auto">
                <h2 className="text-xl font-semibold mb-4 text-slate-950">{copy.yourAnswers}</h2>
                <ol className="space-y-4 text-sm text-slate-700">
                  {questions.map((q, i) => {
                    if (q.type === 'intro' || q.type === 'subheading') {
                      return <div key={`${q.type}-${i}`} className="text-base font-semibold mb-3 whitespace-pre-line text-slate-900">{q.text}</div>;
                    }
                    if (q.type === 'fill-in-line') {
                      const result = results.find(r => r.questionId === q.number);
                      const userAns = result?.userAnswer[0] || '-';
                      const correct = result?.correctAnswer || 'N/A';
                      const isCorrect = result?.isCorrect || false;
                      return (
                        <li key={`fill-${q.number}`} className="rounded-2xl border border-slate-200 bg-white p-3">
                          <div className="mb-2 font-semibold text-slate-950">
                            {q.number}. {q.text?.split('____').map((part, j, arr) => (
                              <span key={j}>{part}{j < arr.length - 1 && <span className="inline-block min-w-[120px] rounded-xl border border-slate-200 bg-slate-50 px-2 py-1 mx-1 text-sm text-slate-950">{userAns}</span>}</span>
                            ))}
                          </div>
                          <div className={isCorrect ? 'text-emerald-700 text-sm' : 'text-rose-600 text-sm'}>{copy.yourAnswer}: {userAns}</div>
                          <div className="text-sky-700 text-sm">{copy.correctAnswer}: {correct}</div>
                          <button
                            className="mt-3 inline-flex items-center gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-800 transition hover:border-amber-400 hover:bg-amber-100"
                            onClick={() => handleExplain(q.number!, userAns, correct)}
                          >
                            <Sparkles className="h-4 w-4" />
                            {copy.breakdown}
                          </button>
                        </li>
                      );
                    }
                    if (q.type === 'single' || q.type === 'multi' || q.type === 'tfng') {
                      const result = results.find(r => r.questionId === q.number);
                      const userAns = result?.userAnswer[0] || '-';
                      const correct = result?.correctAnswer || 'N/A';
                      const isCorrect = result?.isCorrect || false;
                      return (
                        <li key={`q-${q.number}`} className="rounded-2xl border border-slate-200 bg-white p-3">
                          <div className="mb-2 font-semibold text-slate-950">{q.number}. {q.question}</div>
                          <div className="flex flex-wrap gap-2 mb-2">{q.options?.map((o) => (
                            <span key={o} className={`px-3 py-1 rounded-full text-xs ${
                              userAns === o
                                ? 'border-sky-300 bg-sky-100 text-sky-900'
                                : correct === o
                                  ? 'border-emerald-300 bg-emerald-100 text-emerald-900'
                                  : 'border-slate-200 bg-slate-50 text-slate-700'
                            }`}>
                              {o}
                            </span>
                          ))}</div>
                          <div className={isCorrect ? 'text-emerald-700 text-sm' : 'text-rose-600 text-sm'}>{copy.yourAnswer}: {userAns}</div>
                          <div className="text-sky-700 text-sm">{copy.correctAnswer}: {correct}</div>
                          <button
                            className="mt-3 inline-flex items-center gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-800 transition hover:border-amber-400 hover:bg-amber-100"
                            onClick={() => handleExplain(q.number!, userAns, correct)}
                          >
                            <Sparkles className="h-4 w-4" />
                            {copy.breakdown}
                          </button>
                        </li>
                      );
                    }
                    if (!('number' in q) || !q.number) return null;
                    const result = results.find(r => r.questionId === q.number);
                    if (!result) return null;
                    const userAns = result.userAnswer[0] || '';
                    const correct = result.correctAnswer;
                    const isCorrect = result.isCorrect;
                    return (
                      <li key={i} className="rounded-2xl border border-slate-200 bg-white p-3">
                        <div className="mb-2 font-semibold text-slate-950">{q.number}. {q.question}</div>
                        <div className={isCorrect ? 'text-emerald-700 text-sm' : 'text-rose-600 text-sm'}>
                          {copy.yourAnswer}: {userAns || '-'}
                        </div>
                        <div className="text-sky-700 text-sm">{copy.correctAnswer}: {correct || 'N/A'}</div>
                        <button
                          className="mt-3 inline-flex items-center gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-800 transition hover:border-amber-400 hover:bg-amber-100"
                          onClick={() => handleExplain(q.number!, userAns, correct || '')}
                        >
                          <Sparkles className="h-4 w-4" />
                          {copy.breakdown}
                        </button>
                      </li>
                    );
                  })}
                </ol>
                <div className="mt-8 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700 space-y-2">
                  <p>{copy.totalQuestions}: {totalQuestions}</p>
                  <p>{copy.correctAnswers}: {correctAnswers}</p>
                  <p className="font-semibold text-slate-950">{copy.score}: {scorePercent}%</p>
                </div>
              </div>
              <div className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-[0_25px_60px_rgba(15,23,42,0.12)]">
                <div className="flex items-center gap-2 mb-3">
                  <Lightbulb className="h-5 w-5 text-amber-300" />
                  <h3 className="text-lg font-semibold text-slate-950">{copy.suggestionsTitle}</h3>
                </div>
                <p className="text-sm text-slate-700 mb-4">{copy.suggestionsDescription}</p>
                {isSuggestionsLoading ? (
                  <div className="flex justify-center py-4 text-slate-500 text-sm">{copy.suggestionsLoading}</div>
                ) : (
                  <ul className="space-y-2 text-sm text-slate-700 list-disc list-inside">
                    {aiSuggestions.map((suggestion, index) => (
                      <li key={index}>{suggestion}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-3">
            <button
              onClick={() => handleNavigation('back')}
              className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-6 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:text-slate-950"
            >
              {copy.backToDashboard}
            </button>
            <button
              onClick={() => handleNavigation('next')}
              disabled={Number(type) >= maxQuestionType}
              className={`inline-flex items-center gap-2 rounded-full border px-6 py-2 text-sm font-semibold transition ${
                Number(type) >= maxQuestionType
                  ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400'
                  : 'border-slate-200 bg-slate-950 text-white hover:bg-slate-800'
              }`}
            >
              {copy.nextExercise}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
      </div>
    </div>
  );
}
