'use client';

import { memo, useMemo, useState } from 'react';
import { ChevronDown, Loader2, MessageCircleQuestion, SendHorizontal, Target } from 'lucide-react';
import { buildReadingFollowupPrompt } from '@/data/aiPrompts';
import { getKnowledgeSnippetForQuestion } from '@/data/aiReadingGuide/readingExplanationBank';
import type { ReadingQuestionExplanation } from '@/types/aiReadingGuide';
import { generateAiText } from '@/utils/aiClient';
import { toErrorMessage } from '@/utils/errorMessage';

type ReadingFollowupTutorProps = {
  language: 'zh' | 'en';
  source: string;
  test: number;
  passageTitle: string;
  passageNumber: number;
  questionNumber: number;
  questionType: string;
  questionText: string;
  userAnswer: string;
  correctAnswer: string;
  standardExplanation: ReadingQuestionExplanation;
  passageExcerpt: string;
};

const getCopy = (language: 'zh' | 'en') =>
  language === 'zh'
    ? {
        trigger: '还不会？',
        askTitle: '向 AI 追问这道题',
        note: '请先输入你卡住的具体点，AI 会结合本题答案、定位句和预写解析回答。',
        placeholder: '例如：为什么不是 B？定位句怎么看？这句话怎么翻译？',
        ask: '生成讲解',
        asking: '正在讲解…',
        empty: '请先输入你的问题。',
        aiReply: 'AI 讲解',
        fallbackTitle: '本地参考解析',
        failed: (reason: string) => `AI 追问暂不可用：${reason}`,
        question: '题干',
        yourAnswer: '你的答案',
        correctAnswer: '正确答案',
        answerPath: '解题路径',
        evidenceQuote: '定位句',
        locatorKeywords: '定位关键词',
        nextStrategy: '下次策略',
        knowledge: '题型提示',
        excerpt: '相关原文片段',
        noAnswer: '未作答',
        noEvidence: '本题暂无独立定位句，请结合上方标准解析回到原文定位。'
      }
    : {
        trigger: 'Still stuck?',
        askTitle: 'Ask AI about this question',
        note: 'Type the exact point you are stuck on. AI will answer using this item, evidence quote, and local explanation.',
        placeholder: 'Example: Why not B? How do I locate it? How should I translate this sentence?',
        ask: 'Generate help',
        asking: 'Explaining…',
        empty: 'Type your question first.',
        aiReply: 'AI explanation',
        fallbackTitle: 'Local reference',
        failed: (reason: string) => `AI follow-up is unavailable: ${reason}`,
        question: 'Question',
        yourAnswer: 'Your answer',
        correctAnswer: 'Correct answer',
        answerPath: 'Answer path',
        evidenceQuote: 'Evidence quote',
        locatorKeywords: 'Locator keywords',
        nextStrategy: 'Next strategy',
        knowledge: 'Question-type tip',
        excerpt: 'Relevant passage excerpt',
        noAnswer: 'Unanswered',
        noEvidence: 'No separate evidence quote is stored for this item. Use the standard explanation to locate it in the passage.'
      };

const compactLines = (value: string) =>
  value
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean)
    .slice(0, 4);

/**
 * 单题「还不会？」面板：用户先输入追问，再按当前题目上下文调用 AI。
 */
export const ReadingFollowupTutor = memo(function ReadingFollowupTutor({
  language,
  source,
  test,
  passageTitle,
  passageNumber,
  questionNumber,
  questionType,
  questionText,
  userAnswer,
  correctAnswer,
  standardExplanation,
  passageExcerpt
}: ReadingFollowupTutorProps) {
  const copy = useMemo(() => getCopy(language), [language]);
  const [open, setOpen] = useState(false);
  const [userQuestion, setUserQuestion] = useState('');
  const [reply, setReply] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const knowledgeLines = useMemo(
    () => compactLines(getKnowledgeSnippetForQuestion(passageNumber, questionNumber)),
    [passageNumber, questionNumber]
  );
  const excerpt = passageExcerpt.trim();
  const visibleQuestionText = questionText.trim();
  const evidenceQuote = standardExplanation.evidenceQuote || '';

  const handleAsk = async () => {
    const message = userQuestion.trim();
    if (!message) {
      setError(copy.empty);
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const prompt = buildReadingFollowupPrompt({
        source,
        test,
        passageTitle,
        questionNumber,
        questionType,
        questionText,
        userAnswer,
        correctAnswer: correctAnswer || standardExplanation.correctAnswer,
        standardExplanation: standardExplanation.explanation,
        evidenceQuote,
        passageKnowledgeSnippet: knowledgeLines.join('\n'),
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
      setReply(generated.trim());
    } catch (askError) {
      setError(copy.failed(toErrorMessage(askError, 'AI request failed')));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={() => setOpen(prev => !prev)}
        className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 transition hover:border-amber-400 hover:bg-amber-100"
      >
        <MessageCircleQuestion className="h-3.5 w-3.5" />
        {copy.trigger}
        <ChevronDown className={`h-3.5 w-3.5 transition ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="mt-3 space-y-3 rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-xs leading-6 text-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="inline-flex items-center gap-1 font-semibold text-amber-900">
                <MessageCircleQuestion className="h-3.5 w-3.5" />
                {copy.askTitle}
              </p>
              <p className="mt-1 text-slate-600">{copy.note}</p>
            </div>
            <span className="rounded-full bg-white px-2 py-0.5 text-slate-600">
              {source} · Test {test} · Q{questionNumber}
            </span>
          </div>

          <textarea
            value={userQuestion}
            onChange={event => {
              setUserQuestion(event.target.value);
              if (error) setError('');
            }}
            placeholder={copy.placeholder}
            className="min-h-20 w-full resize-none rounded-lg border border-amber-200 bg-white px-3 py-2 text-sm leading-6 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-amber-400 focus:ring-2 focus:ring-amber-100"
          />
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleAsk()}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-950 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <SendHorizontal className="h-3.5 w-3.5" />}
              {isLoading ? copy.asking : copy.ask}
            </button>
            {error && <span className="text-xs font-medium text-rose-700">{error}</span>}
          </div>

          {reply && (
            <div className="rounded-lg border border-emerald-100 bg-white p-3">
              <p className="font-semibold text-emerald-800">{copy.aiReply}</p>
              <p className="mt-1 whitespace-pre-wrap text-slate-700">{reply}</p>
            </div>
          )}

          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-lg border border-amber-100 bg-white p-3">
              <p className="font-semibold text-slate-950">{copy.yourAnswer}</p>
              <p className="mt-1 text-slate-700">{userAnswer || copy.noAnswer}</p>
            </div>
            <div className="rounded-lg border border-emerald-100 bg-white p-3">
              <p className="font-semibold text-slate-950">{copy.correctAnswer}</p>
              <p className="mt-1 text-emerald-800">{correctAnswer || standardExplanation.correctAnswer}</p>
            </div>
          </div>

          {visibleQuestionText && (
            <div className="rounded-lg border border-slate-100 bg-white p-3">
              <p className="font-semibold text-slate-950">{copy.question}</p>
              <p className="mt-1 whitespace-pre-wrap text-slate-700">{visibleQuestionText}</p>
            </div>
          )}

          <div className="rounded-lg border border-slate-100 bg-white p-3">
            <p className="font-semibold text-slate-950">{copy.fallbackTitle}</p>
            <p className="mt-1 text-slate-700">{standardExplanation.explanation}</p>
          </div>

          <div className="rounded-lg border border-slate-100 bg-white p-3">
            <p className="font-semibold text-slate-950">{copy.evidenceQuote}</p>
            <p className="mt-1 text-slate-700">
              {standardExplanation.evidenceQuote ? `“${standardExplanation.evidenceQuote}”` : copy.noEvidence}
            </p>
          </div>

          {standardExplanation.locatorKeywords.length > 0 && (
            <div className="rounded-lg border border-slate-100 bg-white p-3">
              <p className="font-semibold text-slate-950">{copy.locatorKeywords}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {standardExplanation.locatorKeywords.map(keyword => (
                  <span key={keyword} className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-700">
                    {keyword}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="rounded-lg border border-slate-100 bg-white p-3">
            <p className="inline-flex items-center gap-1 font-semibold text-slate-950">
              <Target className="h-3.5 w-3.5 text-emerald-600" />
              {copy.nextStrategy}
            </p>
            <p className="mt-1 text-slate-700">{standardExplanation.strategy}</p>
          </div>

          {knowledgeLines.length > 0 && (
            <div className="rounded-lg border border-slate-100 bg-white p-3">
              <p className="font-semibold text-slate-950">{copy.knowledge}</p>
              <ul className="mt-1 space-y-1 text-slate-700">
                {knowledgeLines.map(line => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
          )}

          {excerpt && (
            <div className="rounded-lg border border-slate-100 bg-white p-3">
              <p className="font-semibold text-slate-950">{copy.excerpt}</p>
              <p className="mt-1 whitespace-pre-wrap text-slate-700">{excerpt}</p>
            </div>
          )}

          <p className="text-[11px] text-slate-500">{passageTitle}</p>
        </div>
      )}
    </div>
  );
});
