'use client';

import { memo, useCallback, useMemo, useState } from 'react';
import { Loader2, MessageCircleQuestion, Send } from 'lucide-react';
import { buildReadingFollowupPrompt, detectReadingFollowupIntent } from '@/data/aiPrompts';
import { getKnowledgeSnippetForQuestion } from '@/data/aiReadingGuide/readingExplanationBank';
import type { ReadingQuestionExplanation } from '@/types/aiReadingGuide';
import { generateAiText } from '@/utils/aiClient';
import { checkTokenAndWarn } from '@/utils/tokenCheck';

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
        placeholder: '粘贴句子 + 你的问题，例如：…dictionary workshop. 这句话怎么翻译？',
        hint: '长句请把问题写在最后；按 ⌘/Ctrl + Enter 发送。',
        send: '问 AI',
        tokenMissing: '请先在 Profile 配置 AI Token，或重新登录后再追问。',
        timeout: 'AI 响应超时，请稍后重试或把问题写得更具体。',
        unavailable: '追问暂不可用，请稍后重试。',
        emptyMessage: '请先输入你的疑问',
        thinking: 'AI 正在回答…'
      }
    : {
        trigger: 'Still stuck?',
        placeholder: 'Paste the sentence + your question, e.g. …dictionary workshop. What does this mean?',
        hint: 'Put your question at the end; press ⌘/Ctrl + Enter to send.',
        send: 'Ask AI',
        tokenMissing: 'Configure your AI token in Profile, or log in again before asking.',
        timeout: 'AI response timed out. Try again or ask a more specific question.',
        unavailable: 'Follow-up is temporarily unavailable. Try again later.',
        emptyMessage: 'Enter your question first',
        thinking: 'AI is responding…'
      };

/**
 * 单题「还不会？」追问面板：基于标准解析与篇章知识库做精准答疑。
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
  const [userMessage, setUserMessage] = useState('');
  const [reply, setReply] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleAsk = useCallback(async () => {
    const trimmed = userMessage.trim();
    if (!trimmed) {
      setError(copy.emptyMessage);
      return;
    }

    setLoading(true);
    setError('');
    setReply('');

    try {
      const hasToken = await checkTokenAndWarn();
      if (!hasToken) {
        setError(copy.tokenMissing);
        return;
      }

      const passageKnowledgeSnippet = getKnowledgeSnippetForQuestion(passageNumber, questionNumber);
      const prompt = buildReadingFollowupPrompt({
        source,
        test,
        passageTitle,
        questionNumber,
        questionType,
        questionText,
        userAnswer: userAnswer || (language === 'zh' ? '未作答' : 'unanswered'),
        correctAnswer,
        standardExplanation: standardExplanation.explanation,
        evidenceQuote: standardExplanation.evidenceQuote,
        passageKnowledgeSnippet,
        passageExcerpt,
        userMessage: trimmed
      });

      const response = await generateAiText(prompt.userPrompt, {
        task: 'ielts-reading-followup-tutor',
        systemPrompt: prompt.systemPrompt,
        outputProfile: prompt.outputProfile,
        maxTokens: prompt.outputProfile === 'translation' ? 512 : undefined
      });

      setReply(response.trim());
    } catch (askError) {
      const message = askError instanceof Error ? askError.message : '';
      if (/timed out|timeout/i.test(message)) {
        setError(copy.timeout);
      } else if (/token|not configured|401|403|Authorization/i.test(message)) {
        setError(copy.tokenMissing);
      } else {
        setError(copy.unavailable);
      }
    } finally {
      setLoading(false);
    }
  }, [
    copy,
    correctAnswer,
    language,
    passageExcerpt,
    passageNumber,
    passageTitle,
    questionNumber,
    questionText,
    questionType,
    source,
    standardExplanation,
    test,
    userAnswer,
    userMessage
  ]);

  const intentHint = useMemo(() => {
    const trimmed = userMessage.trim();
    if (!trimmed) return null;
    const intent = detectReadingFollowupIntent(trimmed);
    if (language === 'zh') {
      if (intent === 'translation') return '将按「翻译/句意」回答';
      if (intent === 'mistake_analysis') return '将按「错题分析」回答';
      if (intent === 'location') return '将按「定位方法」回答';
      return null;
    }
    if (intent === 'translation') return 'Will answer as translation/meaning';
    if (intent === 'mistake_analysis') return 'Will answer as mistake analysis';
    if (intent === 'location') return 'Will answer as locating strategy';
    return null;
  }, [language, userMessage]);

  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={() => setOpen(prev => !prev)}
        className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 transition hover:border-amber-300 hover:bg-amber-100"
      >
        <MessageCircleQuestion className="h-3.5 w-3.5" />
        {copy.trigger}
      </button>

      {open && (
        <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50/60 p-3" data-no-translate>
          <textarea
            value={userMessage}
            onChange={event => {
              setUserMessage(event.target.value);
              if (error) setError('');
            }}
            onKeyDown={event => {
              if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
                event.preventDefault();
                if (!loading) void handleAsk();
              }
            }}
            rows={3}
            placeholder={copy.placeholder}
            className="w-full resize-y rounded-lg border border-amber-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-emerald-300"
          />
          <p className="mt-1.5 text-[11px] text-amber-700">{intentHint ?? copy.hint}</p>
          <div className="mt-2 flex items-center justify-between gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={() => void handleAsk()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-950 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
              {copy.send}
            </button>
            {loading && <span className="text-xs text-amber-700">{copy.thinking}</span>}
          </div>
          {error && <p className="mt-2 text-xs text-rose-600">{error}</p>}
          {reply && (
            <p className="mt-3 whitespace-pre-wrap rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs leading-6 text-emerald-900">
              {reply}
            </p>
          )}
        </div>
      )}
    </div>
  );
});
