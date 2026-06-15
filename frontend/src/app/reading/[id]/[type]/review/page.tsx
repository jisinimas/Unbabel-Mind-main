"use client";

import { useParams, useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState, useRef } from 'react';
import { ArrowRight, BookOpen, Home, Lightbulb, Sparkles, Target } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { loadPassage, loadQuestions, loadHighlights, loadExplanations, getResultsWithCorrectAnswers } from '@/utils/reading';
import { useTestPageTitle } from '@/utils/usePageTitle';
import { generateAiText } from '@/utils/aiClient';
import { checkTokenAndWarn } from '@/utils/tokenCheck';
import { buildReviewSuggestionsPrompt } from '@/data/aiPrompts';
import { useLanguage } from '@/contexts/LanguageContext';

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
        aiLoading: '正在整理你的复盘建议...',
        aiEmpty: '选择一道题，获取即时讲解。',
        passage: '原文',
        yourAnswers: '你的答案',
        yourAnswer: '你的答案',
        correctAnswer: '正确答案',
        breakdown: 'English Atlas 讲解',
        totalQuestions: '总题数',
        correctAnswers: '答对题数',
        suggestionsTitle: 'English Atlas 建议',
        suggestionsDescription: '基于错题生成的个性化复盘提醒。',
        suggestionsLoading: '正在生成个性化建议...',
        backToDashboard: '返回工作台',
        nextExercise: '下一组练习',
        highlight: '高亮',
        clearHighlight: '清除高亮',
        paraphrase: '用 English Atlas 改写释义',
        tokenMissing: '请先在画像页配置可用 AI 后再使用复盘建议。',
        timeoutError: 'AI 请求超时，讯飞服务响应较慢；可先查看答案和本地复盘建议。',
        emptyAi: 'AI 暂无回复',
        apiError: 'English Atlas API 暂不可用，请稍后重试。',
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
        aiLoading: 'Crunching your insights...',
        aiEmpty: 'Select a question to get instant coaching.',
        passage: 'Passage',
        yourAnswers: 'Your answers',
        yourAnswer: 'Your answer',
        correctAnswer: 'Correct answer',
        breakdown: 'English Atlas breakdown',
        totalQuestions: 'Total questions',
        correctAnswers: 'Correct answers',
        suggestionsTitle: 'English Atlas suggestions',
        suggestionsDescription: 'Personalized nudges based on every miss.',
        suggestionsLoading: 'Generating personalized suggestions...',
        backToDashboard: 'Back to dashboard',
        nextExercise: 'Next exercise',
        highlight: 'Highlight',
        clearHighlight: 'Clear highlight',
        paraphrase: 'Paraphrase with English Atlas',
        tokenMissing: 'Please configure an available AI service in your profile to use review suggestions.',
        timeoutError: 'AI request timed out. You can review answers and local suggestions first.',
        emptyAi: 'No response from AI',
        apiError: 'English Atlas API is temporarily unavailable. Please try again later.',
        defaultSuggestions: [
          'Focus on reading comprehension strategies',
          'Practice identifying key information in passages',
          'Work on vocabulary building exercises',
          'Review question types you struggled with'
        ]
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
  const [isLoading, setIsLoading] = useState(false);
  const [evidence, setEvidence] = useState<{ number: number; text: string }[]>([]);
  const [aiSuggestions, setAiSuggestions] = useState<string[]>([]);
  const [results, setResults] = useState<{ questionId: number; userAnswer: string[]; correctAnswer: string; isCorrect: boolean }[]>([]);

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

  const callGptApi = useCallback(async (prompt: string, systemPrompt?: string): Promise<string> => {
    try {
      const hasToken = await checkTokenAndWarn();
      if (!hasToken) return copy.tokenMissing;

      return await generateAiText(prompt, {
        task: 'reading-review',
        systemPrompt
      }) || copy.emptyAi;
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      if (/timed out|timeout/i.test(message)) return copy.timeoutError;
      if (/authentication|login|401|403|not configured/i.test(message)) return copy.tokenMissing;
      return message ? `${copy.apiError}（${message.slice(0, 90)}）` : copy.apiError;
    }
  }, [copy]);

  useEffect(() => {
    if (questions.length > 0 && results.length > 0 && evidence.length > 0) {
      const wrongQuestions = results
        .filter(result => !result.isCorrect)
        .map(result => {
          const question = questions.find(q => q.number === result.questionId);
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

      setIsLoading(true);
      const prompt = buildReviewSuggestionsPrompt({
        examMode: 'IELTS',
        skill: 'reading',
        language,
        wrongItems: wrongQuestions.map(q => ({
          number: q.number,
          type: q.type,
          userAnswer: q.userAnswer,
          correctAnswer: q.correctAnswer,
          briefEvidence: evidence.filter(item => item.number === q.number).map(item => item.text).join('; ')
        }))
      });

      callGptApi(prompt.userPrompt, prompt.systemPrompt)
        .then(response => {
          try {
            if (
              response.startsWith(copy.timeoutError) ||
              response.startsWith(copy.tokenMissing) ||
              response.startsWith(copy.apiError)
            ) {
              setAiSuggestions([response, ...copy.defaultSuggestions.slice(0, 3)]);
              return;
            }

            const suggestions = response
              .split('\n')
              .map(line => line.trim())
              .filter(line => line.length > 0)
              .slice(0, 6);
            
            if (suggestions.length > 0) {
              setAiSuggestions(suggestions);
            } else {
              setAiSuggestions(copy.defaultSuggestions);
            }
          } catch {
            setAiSuggestions(copy.defaultSuggestions);
          }
        })
        .finally(() => {
          setIsLoading(false);
        });
    }
  }, [questions, results, evidence, copy, language, callGptApi]);

  const handleNavigation = (direction: 'back' | 'next') => {
    if (direction === 'back') {
      router.push('/dashboard?tab=Reading');
    } else {
      const nextType = Number(type) + 1;
      if (nextType >= 1 && nextType <= 4) {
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
    
    setIsLoading(true);
    try {
      const prompt = language === 'zh'
        ? `你是雅思阅读辅导老师。请用简体中文解释下列英文，并给出更简单的英文改写。

Text: "${selectedText}"

请先给出中文释义，再给出适合 B1-B2 学习者的英文改写。`
        : `You are an expert IELTS tutor helping students understand complex vocabulary. Your task is to paraphrase the selected text using simpler, more common words while maintaining the same meaning.

Text: "${selectedText}"

Please paraphrase using simpler vocabulary for B1-B2 level learners.`;
      
      const response = await callGptApi(prompt);
      setAiResponse(response);
    } finally {
      setIsLoading(false);
      setShowContextMenu(false);
    }
  };

  const handleExplain = async (questionNumber: number, userAnswer: string, correctAnswer: string) => {
    setIsLoading(true);
    try {
      const question = questions.find(q => q.number === questionNumber);
      if (!question) return;
      
      const questionEvidence = evidence.filter(e => e.number === questionNumber);
      const backgroundInfo = `This is an IELTS Reading test. The user is reviewing their performance on question ${questionNumber} of passage ${id}, type ${type}.`;
      
      const prompt = language === 'zh'
        ? `你是雅思阅读复盘老师。请只根据题目、学生答案、正确答案和证据句进行讲解，不要编造原文之外的信息。

背景：
${backgroundInfo}

题目分析：
- 题号：${questionNumber}
- 题型：${question.type}
- 题干：${question.question}
- 选项：${question.options?.join(', ') || 'N/A'}
- 学生答案："${userAnswer}"
- 正确答案："${correctAnswer}"

原文证据：
${questionEvidence.map(e => `- Evidence ${e.number}: ${e.text}`).join('\n')}

请用简体中文输出：

正确答案为什么对：
[结合证据句说明]

这题可能错在哪里：
[指出干扰项或定位问题]

需要提升的能力：
[具体阅读技能]

下一步建议：
[3条可执行建议]

不要使用 Markdown 表格，保持简洁。`
        : `You are an expert IELTS tutor with deep knowledge of reading comprehension strategies and test preparation.

Background Setting:
${backgroundInfo}

Question Analysis:
- Question Number: ${questionNumber}
- Question Type: ${question.type}
- Question: ${question.question}
- Available Options: ${question.options?.join(', ') || 'N/A'}
- User's Answer: "${userAnswer}"
- Correct Answer: "${correctAnswer}"

Evidence from Reading Passage:
${questionEvidence.map(e => `- Evidence ${e.number}: ${e.text}`).join('\n')}

Your Task:
1. Analyze why the correct answer "${correctAnswer}" is the right choice based on the evidence provided
2. Analyze why the user might have chosen "${userAnswer}" - what could have led to this mistake?
3. Identify the specific reading skills or strategies the user needs to improve
4. Provide specific, actionable suggestions for improvement

IMPORTANT: Respond in plain text format, NOT JSON. Structure your response as follows:

**Why the correct answer is right:**
[Your explanation here]

**Why the user made this mistake:**
[Your analysis here]

**Skills to improve:**
[Specific reading skills that need work]

**Suggestions:**
[3-4 actionable tips for improvement]

Keep your response concise, clear, encouraging, and focused on helping the user improve their reading comprehension skills.`;
      
      const response = await callGptApi(prompt);
      setAiResponse(response);
    } finally {
      setIsLoading(false);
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
              {isLoading ? (
                <div className="flex justify-center h-32 items-center text-slate-500 text-sm">{copy.aiLoading}</div>
              ) : aiResponse ? (
                <div className="space-y-4 text-sm text-slate-700 whitespace-pre-wrap">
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
                          {!isCorrect && (
                            <>
                              <div className="text-sky-700 text-sm">{copy.correctAnswer}: {correct}</div>
                              <button
                                className="mt-3 inline-flex items-center gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-800 transition hover:border-amber-400 hover:bg-amber-100"
                                onClick={() => handleExplain(q.number!, userAns, correct)}
                              >
                                <Sparkles className="h-4 w-4" />
                                {copy.breakdown}
                              </button>
                            </>
                          )}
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
                          {!isCorrect && (
                            <>
                              <div className="text-sky-700 text-sm">{copy.correctAnswer}: {correct}</div>
                              <button
                                className="mt-3 inline-flex items-center gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-800 transition hover:border-amber-400 hover:bg-amber-100"
                                onClick={() => handleExplain(q.number!, userAns, correct)}
                              >
                                <Sparkles className="h-4 w-4" />
                                {copy.breakdown}
                              </button>
                            </>
                          )}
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
                        {!isCorrect && (
                          <>
                            <div className="text-sky-700 text-sm">{copy.correctAnswer}: {correct || 'N/A'}</div>
                            <button
                              className="mt-3 inline-flex items-center gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-800 transition hover:border-amber-400 hover:bg-amber-100"
                              onClick={() => handleExplain(q.number!, userAns, correct || '')}
                            >
                              <Sparkles className="h-4 w-4" />
                              {copy.breakdown}
                            </button>
                          </>
                        )}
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
                {isLoading ? (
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
              disabled={type === '3'}
              className={`inline-flex items-center gap-2 rounded-full border px-6 py-2 text-sm font-semibold transition ${
                type === '3'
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
