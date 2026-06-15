'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, MessageCircle, Send, Trash2, X } from 'lucide-react';
import { buildGlobalEnglishAssistantPrompt } from '@/data/aiPrompts';
import { getTrackByMode } from '@/data/englishLearning';
import { useLanguage } from '@/contexts/LanguageContext';
import { generateAiText } from '@/utils/aiClient';
import { toErrorMessage } from '@/utils/errorMessage';
import { loadStoredLearningProfile, summarizeProfile } from '@/utils/learningProfile';
import { checkAiAvailability } from '@/utils/tokenCheck';
import type { ExamModeId, LearningProfile } from '@/types/learning';

type AssistantMessage = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
};

const getCopy = (language: 'zh' | 'en') =>
  language === 'zh'
    ? {
        title: 'AI 助手',
        subtitle: '只回答英语学习与考试相关问题',
        open: '打开 AI 助手',
        close: '关闭 AI 助手',
        clear: '清空对话',
        inputLabel: '向 AI 助手提问',
        placeholder: '问词汇、语法、阅读、写作、雅思托福或四六级备考…',
        send: '发送',
        loading: '正在思考…',
        empty: '你可以问：这句话怎么翻译？雅思写作如何展开观点？四级听力怎么抓关键词？',
        unavailable: 'AI 助手暂不可用，请稍后再试。',
        loginHint: '需要登录并配置可用 AI 后才能使用助手。',
        scopeHint: '我会把回答限制在英语学习、英语考试和备考规划内。',
        user: '你',
        assistant: 'AI'
      }
    : {
        title: 'AI Assistant',
        subtitle: 'English-learning and exam help only',
        open: 'Open AI assistant',
        close: 'Close AI assistant',
        clear: 'Clear chat',
        inputLabel: 'Ask the AI assistant',
        placeholder: 'Ask about vocabulary, grammar, reading, writing, IELTS, TOEFL, CET…',
        send: 'Send',
        loading: 'Thinking…',
        empty: 'Try asking: How do I translate this sentence? How can I expand an IELTS idea?',
        unavailable: 'AI assistant is temporarily unavailable. Please try again later.',
        loginHint: 'Please sign in and configure an available AI service before using the assistant.',
        scopeHint: 'Answers stay within English learning, exams, and study planning.',
        user: 'You',
        assistant: 'AI'
      };

const makeMessageId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const loadProfileSnapshot = (): LearningProfile => loadStoredLearningProfile();

type WritingTask = {
  isGeneration: boolean;
  targetWords: number | null;
  minWords: number | null;
  maxWords: number | null;
  asksLatest: boolean;
};

const clampWordCount = (value: number) => Math.max(30, Math.min(600, Math.round(value)));

const detectWritingTask = (question: string): WritingTask => {
  const normalized = question.toLowerCase();
  const isGeneration =
    /(作文|短文|文章|写一篇|生成一篇|写个|写一段|essay|composition|article|write|draft|generate)/i.test(question) &&
    /(作文|短文|文章|essay|composition|article|graduation|毕业|topic|writing|write|draft|generate)/i.test(question);
  const rangeMatch =
    normalized.match(/(\d{2,4})\s*(?:-|–|—|~|～|至|到|－)\s*(\d{2,4})\s*(?:words?|词|字|个字)?/i) ??
    normalized.match(/(?:from\s*)?(\d{2,4})\s+to\s+(\d{2,4})\s*(?:words?)?/i);
  const countPatterns = [
    /(?:around|about|approximately|approx\.?)\s*(\d{2,4})\s*(?:words?|词|字)?/i,
    /(\d{2,4})\s*(?:words?|词|字|词左右|字左右|左右)/i
  ];
  let minWords: number | null = null;
  let maxWords: number | null = null;
  let targetWords: number | null = null;

  if (rangeMatch) {
    const first = Number(rangeMatch[1]);
    const second = Number(rangeMatch[2]);
    if (Number.isFinite(first) && Number.isFinite(second)) {
      minWords = clampWordCount(Math.min(first, second));
      maxWords = clampWordCount(Math.max(first, second));
      targetWords = clampWordCount((minWords + maxWords) / 2);
    }
  } else {
    const matchedCount = countPatterns
      .map(pattern => normalized.match(pattern)?.[1])
      .find(Boolean);
    const singleTarget = matchedCount ? Number(matchedCount) : null;
    if (singleTarget && Number.isFinite(singleTarget)) {
      targetWords = clampWordCount(singleTarget);
      const tolerance = Math.max(12, Math.round(targetWords * 0.15));
      minWords = clampWordCount(targetWords - tolerance);
      maxWords = clampWordCount(targetWords + tolerance);
    }
  }

  return {
    isGeneration,
    targetWords,
    minWords,
    maxWords,
    asksLatest: /(今年最新|最新|recent|latest|current|2026)/i.test(question)
  };
};

const normalizeBlock = (value: string) =>
  value
    .replace(/[“”"]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

const removeDuplicateBlocks = (value: string) => {
  const seen = new Set<string>();
  return value
    .split(/\n{2,}/)
    .map(block => block.trim())
    .filter(block => {
      if (!block) return false;
      const normalized = normalizeBlock(block);
      if (seen.has(normalized)) return false;
      seen.add(normalized);
      return true;
    })
    .join('\n\n');
};

const cleanWritingMeta = (value: string) => {
  const cleaned = value
    .replace(/\*\*/g, '')
    .split('\n')
    .filter(line => {
      const trimmed = line.trim().replace(/^[-*]\s*/, '');
      if (!trimmed) return true;
      if (/^#{1,6}\s*/.test(trimmed)) return false;
      if (
        /^(yes|sure|certainly|of course|here'?s|here is|this question is related|下面|以下|当然|好的)[\s!！,，:：]/i.test(
          trimmed
        )
      ) {
        return false;
      }
      if (/^(yes,?\s*)?this is related to english learning/i.test(trimmed)) {
        return false;
      }
      if (
        /^(title|word count|words|english version|english|study action|english learning focus|learning focus|字数|词数|标题|英文版|学习建议|范文|作文)\s*[:：]/i.test(
          trimmed
        )
      ) {
        return false;
      }
      if (/^(let me know|if you need|hope this helps|would you like|feel free to ask)/i.test(trimmed)) {
        return false;
      }
      if (/^(如需|如果你还需要|希望这能|你还可以继续问)/i.test(trimmed)) {
        return false;
      }
      return true;
    })
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return removeDuplicateBlocks(cleaned);
};

const countEnglishWords = (value: string) => {
  const words = value.match(/[A-Za-z]+(?:[-'][A-Za-z]+)*/g);
  return words?.length ?? 0;
};

const isWordCountAcceptable = (actual: number, writingTask: WritingTask) => {
  if (writingTask.minWords && writingTask.maxWords) {
    return actual >= writingTask.minWords && actual <= writingTask.maxWords;
  }
  if (!writingTask.targetWords) return true;
  const tolerance = Math.max(12, Math.round(writingTask.targetWords * 0.15));
  return Math.abs(actual - writingTask.targetWords) <= tolerance;
};

const describeWordTarget = (writingTask: WritingTask) => {
  if (writingTask.minWords && writingTask.maxWords) return `${writingTask.minWords}-${writingTask.maxWords}`;
  return writingTask.targetWords ? `about ${writingTask.targetWords}` : 'the requested number of';
};

const describeLengthFix = (actualWords: number, writingTask: WritingTask) => {
  const wordTarget = describeWordTarget(writingTask);
  if (writingTask.minWords && actualWords < writingTask.minWords) {
    return [
      `The current draft has only ${actualWords} English words, below the required ${wordTarget}.`,
      `Expand it to ${wordTarget} English words by adding concrete reasons, examples, and transitions.`
    ].join(' ');
  }
  if (writingTask.maxWords && actualWords > writingTask.maxWords) {
    return [
      `The current draft has ${actualWords} English words, above the required ${wordTarget}.`,
      `Shorten it to ${wordTarget} English words while keeping the main idea clear.`
    ].join(' ');
  }
  return `Rewrite it to ${wordTarget} English words.`;
};

const getAssistantMaxTokens = (writingTask: WritingTask) => {
  const wordLimit = writingTask.maxWords ?? writingTask.targetWords;
  if (!wordLimit) return 640;
  return Math.max(900, Math.min(1400, Math.round(wordLimit * 3.4)));
};

export const GlobalEnglishAssistant = () => {
  const { language } = useLanguage();
  const copy = getCopy(language);
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [profile, setProfile] = useState<LearningProfile | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setProfile(loadProfileSnapshot());
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    messagesEndRef.current?.scrollIntoView({ block: 'end' });
  }, [isOpen, messages, isLoading]);

  const examLabel = useMemo(() => {
    const mode = profile?.mode ?? 'cet4';
    return getTrackByMode(mode as ExamModeId).name;
  }, [profile?.mode]);

  const profileSummary = useMemo(
    () => (profile ? summarizeProfile(profile, language) : language === 'zh' ? '暂未生成画像' : 'No profile yet'),
    [language, profile]
  );

  const handleSend = async () => {
    const question = input.trim();
    if (!question || isLoading) return;

    const latestProfile = loadProfileSnapshot();
    setProfile(latestProfile);
    setInput('');
    setErrorMessage('');
    setIsLoading(true);
    const writingTask = detectWritingTask(question);

    const userMessage: AssistantMessage = {
      id: makeMessageId(),
      role: 'user',
      content: question
    };
    const nextMessages = [...messages, userMessage].slice(-10);
    setMessages(nextMessages);

    try {
      const availability = await checkAiAvailability();
      if (!availability.available) {
        const reason = language === 'zh' ? availability.reasonZh : availability.reasonEn;
        throw new Error(reason || copy.loginHint);
      }

      const prompt = buildGlobalEnglishAssistantPrompt({
        language,
        examMode: getTrackByMode(latestProfile.mode).name,
        profileSummary: summarizeProfile(latestProfile, language),
        recentMessages: messages.slice(-5).map(message => ({
          role: message.role,
          content: message.content
        })),
        question,
        writingTask
      });
      const maxTokens = getAssistantMaxTokens(writingTask);

      let answer = await generateAiText(prompt.userPrompt, {
        task: 'global-english-assistant',
        systemPrompt: prompt.systemPrompt,
        responseFormat: 'text',
        maxTokens,
        temperature: 0.2,
        timeoutMs: 30000,
        outputProfile: writingTask.isGeneration ? 'composition' : undefined
      });
      answer = writingTask.isGeneration ? cleanWritingMeta(answer) : answer.trim();

      if (writingTask.isGeneration && (writingTask.targetWords || writingTask.minWords || writingTask.maxWords)) {
        for (let attempt = 0; attempt < 3; attempt += 1) {
          const actualWords = countEnglishWords(answer);
          if (actualWords === 0 || isWordCountAcceptable(actualWords, writingTask)) break;

          const rewritePrompt = buildGlobalEnglishAssistantPrompt({
            language,
            examMode: getTrackByMode(latestProfile.mode).name,
            profileSummary: summarizeProfile(latestProfile, language),
            recentMessages: [],
            question: [
              describeLengthFix(actualWords, writingTask),
              'Output only the revised composition body. No title, no word count label, no greeting, no explanation.',
              'The final answer must satisfy the requested English word count range.',
              '',
              answer
            ].join('\n'),
            writingTask
          });
          const rewritten = await generateAiText(rewritePrompt.userPrompt, {
            task: 'global-english-assistant',
            systemPrompt: rewritePrompt.systemPrompt,
            responseFormat: 'text',
            maxTokens,
            temperature: 0.15,
            timeoutMs: 30000,
            outputProfile: 'composition'
          });
          const cleanedRewrite = cleanWritingMeta(rewritten);
          if (!cleanedRewrite || normalizeBlock(cleanedRewrite) === normalizeBlock(answer)) break;
          answer = cleanedRewrite;
        }
      }

      setMessages(current =>
        [
          ...current,
          {
            id: makeMessageId(),
            role: 'assistant' as const,
            content: answer.trim() || copy.unavailable
          }
        ].slice(-12)
      );
    } catch (error) {
      setErrorMessage(toErrorMessage(error, copy.unavailable));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div data-no-translate="true" className="fixed left-1/2 top-4 z-[70] -translate-x-1/2 print:hidden">
      <button
        type="button"
        onClick={() => setIsOpen(current => !current)}
        aria-label={isOpen ? copy.close : copy.open}
        title={isOpen ? copy.close : copy.open}
        className="inline-flex h-11 items-center gap-2 rounded-full border border-slate-200 bg-white/95 px-4 text-sm font-semibold text-slate-800 shadow-sm backdrop-blur-xl transition hover:border-emerald-200 hover:text-emerald-700"
      >
        <MessageCircle className="h-4 w-4" />
        <span>{copy.title}</span>
      </button>

      {isOpen && (
        <section className="absolute left-1/2 top-14 w-[min(92vw,640px)] -translate-x-1/2 rounded-xl border border-slate-200 bg-white shadow-2xl">
          <div className="flex items-start justify-between gap-3 border-b border-slate-100 p-4">
            <div>
              <h2 className="text-base font-semibold text-slate-950">{copy.title}</h2>
              <p className="mt-1 text-xs leading-5 text-slate-500">{copy.subtitle}</p>
              <p className="mt-1 text-xs leading-5 text-emerald-700">
                {examLabel} · {profileSummary}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setMessages([]);
                  setErrorMessage('');
                }}
                aria-label={copy.clear}
                title={copy.clear}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-slate-300 hover:text-slate-900"
              >
                <Trash2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label={copy.close}
                title={copy.close}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-slate-300 hover:text-slate-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="max-h-[52vh] overflow-y-auto p-4">
            {messages.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 p-4 text-sm leading-7 text-slate-600">
                <p>{copy.empty}</p>
                <p className="mt-2 text-xs text-slate-500">{copy.scopeHint}</p>
              </div>
            ) : (
              <div className="space-y-3">
                {messages.map(message => (
                  <article
                    key={message.id}
                    className={`rounded-lg border p-3 text-sm leading-7 ${
                      message.role === 'user'
                        ? 'ml-8 border-slate-200 bg-slate-50 text-slate-800'
                        : 'mr-8 border-emerald-100 bg-emerald-50/70 text-slate-800'
                    }`}
                  >
                    <p className="mb-1 text-[11px] font-semibold uppercase tracking-normal text-slate-500">
                      {message.role === 'user' ? copy.user : copy.assistant}
                    </p>
                    <p className="whitespace-pre-wrap break-words">{message.content}</p>
                  </article>
                ))}
                {isLoading && (
                  <div className="mr-8 flex items-center gap-2 rounded-lg border border-emerald-100 bg-emerald-50/70 p-3 text-sm text-emerald-700">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {copy.loading}
                  </div>
                )}
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {errorMessage && (
            <div className="mx-4 mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm leading-6 text-rose-700">
              {errorMessage}
            </div>
          )}

          <div className="border-t border-slate-100 p-4">
            <label htmlFor="global-ai-assistant-input" className="sr-only">
              {copy.inputLabel}
            </label>
            <div className="flex gap-2">
              <textarea
                id="global-ai-assistant-input"
                value={input}
                onChange={event => setInput(event.target.value)}
                onKeyDown={event => {
                  if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                    event.preventDefault();
                    void handleSend();
                  }
                }}
                placeholder={copy.placeholder}
                rows={2}
                className="min-h-12 flex-1 resize-none rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-300 focus:bg-white"
              />
              <button
                type="button"
                onClick={() => void handleSend()}
                disabled={!input.trim() || isLoading}
                aria-label={copy.send}
                title={copy.send}
                className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-slate-950 text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
