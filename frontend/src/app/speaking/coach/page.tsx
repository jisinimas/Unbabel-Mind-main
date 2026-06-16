'use client';

import { useEffect, useMemo, useState } from 'react';
import { Bot, Loader2, MessageSquare, Mic, RefreshCw, Send, ShieldCheck, Sparkles } from 'lucide-react';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { getTrackByMode } from '@/data/englishLearning';
import {
  getSpeakingCoachRolesForMode,
  type SpeakingCoachMode,
  type SpeakingCoachRole,
  type SpeakingCoachRoleId
} from '@/data/aiSpeakingCoach';
import { useLanguage } from '@/contexts/LanguageContext';
import { loadStoredLearningProfile } from '@/utils/learningProfile';
import { speakingCoachAPI, type SpeakingCoachSession } from '@/utils/speakingCoachApi';
import { usePageTitle } from '@/utils/usePageTitle';

type CoachMessage = {
  id: string;
  role: 'learner' | 'coach';
  content: string;
};

const makeMessageId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const normalizeMode = (value: string | null): SpeakingCoachMode =>
  value === 'toefl' ? 'toefl' : 'ielts';

const localize = (value: { zh: string; en: string }, language: 'zh' | 'en') =>
  language === 'zh' ? value.zh : value.en;

const getCopy = (language: 'zh' | 'en') =>
  language === 'zh'
    ? {
        pageTitle: 'English Atlas · 口语陪练',
        eyebrow: 'AI Speaking Coach',
        title: '雅思 / 托福 AI 口语陪练',
        description: '使用讯飞数字人格角色模拟进行文本级口语陪练。当前版本先练对话与表达，后续可接入麦克风语音识别。',
        apiReady: '数字人格 API 已配置',
        apiUnavailable: '数字人格 API 暂不可用',
        qps: 'QPS',
        chooseExam: '考试类型',
        chooseRole: '陪练角色',
        start: '开始陪练',
        restarting: '正在创建会话…',
        reanswer: '重新生成上一轮',
        inputLabel: '输入你的英文回答',
        placeholder: '用英文回答角色问题，或要求开始 IELTS Part 2 / TOEFL independent 训练…',
        send: '发送',
        learner: '你',
        coach: '陪练角色',
        empty: '选择角色后点击“开始陪练”，角色会先提出一个口语问题。',
        fallback:
          '当前是文本级陪练：请先打字回答。接入 ASR 后可把麦克风录音自动转成文字。',
        errorPrefix: '口语陪练暂不可用：',
        roleHint: '每轮建议回答 3-6 句，角色会继续追问并给简短反馈。'
      }
    : {
        pageTitle: 'English Atlas · Speaking Coach',
        eyebrow: 'AI Speaking Coach',
        title: 'IELTS / TOEFL AI speaking coach',
        description:
          'Practice with Xunfei digital-persona role simulation. This version uses text first; microphone ASR can be added next.',
        apiReady: 'Character API configured',
        apiUnavailable: 'Character API unavailable',
        qps: 'QPS',
        chooseExam: 'Exam',
        chooseRole: 'Coach role',
        start: 'Start practice',
        restarting: 'Creating session…',
        reanswer: 'Regenerate last reply',
        inputLabel: 'Type your English response',
        placeholder: 'Answer in English, or ask for IELTS Part 2 / TOEFL independent practice…',
        send: 'Send',
        learner: 'You',
        coach: 'Coach',
        empty: 'Choose a role and start. The coach will ask the first speaking question.',
        fallback:
          'This is text-based speaking practice. After ASR is connected, microphone recordings can be converted to text.',
        errorPrefix: 'Speaking coach unavailable: ',
        roleHint: 'Try 3-6 sentences each turn. The coach will follow up and correct briefly.'
      };

export default function SpeakingCoachPage() {
  const { language } = useLanguage();
  const copy = getCopy(language);
  usePageTitle(copy.pageTitle);

  const [mode, setMode] = useState<SpeakingCoachMode>('ielts');
  const [selectedRoleId, setSelectedRoleId] = useState<SpeakingCoachRoleId>('ielts-examiner');
  const [session, setSession] = useState<SpeakingCoachSession | null>(null);
  const [messages, setMessages] = useState<CoachMessage[]>([]);
  const [input, setInput] = useState('');
  const [isStarting, setIsStarting] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState('');
  const [apiAvailable, setApiAvailable] = useState<boolean | null>(null);
  const [qpsHint, setQpsHint] = useState<number | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const profileMode = loadStoredLearningProfile().mode;
    const nextMode = params.get('mode') ? normalizeMode(params.get('mode')) : normalizeMode(profileMode);
    setMode(nextMode);
    const roles = getSpeakingCoachRolesForMode(nextMode);
    setSelectedRoleId(roles[0]?.id ?? 'ielts-examiner');
  }, []);

  useEffect(() => {
    let cancelled = false;
    speakingCoachAPI
      .getConfig()
      .then(config => {
        if (cancelled) return;
        setApiAvailable(config.available);
        setQpsHint(config.qpsHint);
      })
      .catch(() => {
        if (!cancelled) setApiAvailable(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const roles = useMemo(() => getSpeakingCoachRolesForMode(mode), [mode]);
  const selectedRole = roles.find(role => role.id === selectedRoleId) ?? roles[0];
  const isBusy = isStarting || isSending;

  const switchMode = (nextMode: SpeakingCoachMode) => {
    setMode(nextMode);
    const nextRole = getSpeakingCoachRolesForMode(nextMode)[0];
    if (nextRole) setSelectedRoleId(nextRole.id);
    setSession(null);
    setMessages([]);
    setError('');
  };

  const appendCoachMessage = (content: string) => {
    setMessages(current => [
      ...current,
      {
        id: makeMessageId(),
        role: 'coach',
        content
      }
    ]);
  };

  const createSession = async (role: SpeakingCoachRole) => {
    const nextSession = await speakingCoachAPI.createSession({
      mode,
      roleId: role.id
    });
    setSession(nextSession);
    return nextSession;
  };

  const handleStart = async () => {
    if (!selectedRole || isBusy) return;
    setIsStarting(true);
    setError('');
    setMessages([]);
    try {
      const nextSession = await createSession(selectedRole);
      const response = await speakingCoachAPI.sendMessage({
        sessionId: nextSession.sessionId,
        content: selectedRole.starter.en
      });
      appendCoachMessage(response.text);
    } catch (startError) {
      setError(`${copy.errorPrefix}${startError instanceof Error ? startError.message : 'unknown error'}`);
    } finally {
      setIsStarting(false);
    }
  };

  const handleSend = async () => {
    const content = input.trim();
    if (!content || isBusy || !selectedRole) return;
    setInput('');
    setError('');
    const learnerMessage: CoachMessage = {
      id: makeMessageId(),
      role: 'learner',
      content
    };
    setMessages(current => [...current, learnerMessage]);
    setIsSending(true);

    try {
      const activeSession = session ?? await createSession(selectedRole);
      const response = await speakingCoachAPI.sendMessage({
        sessionId: activeSession.sessionId,
        content
      });
      appendCoachMessage(response.text);
    } catch (sendError) {
      setError(`${copy.errorPrefix}${sendError instanceof Error ? sendError.message : 'unknown error'}`);
    } finally {
      setIsSending(false);
    }
  };

  const handleReanswer = async () => {
    if (!session || isBusy) return;
    setIsSending(true);
    setError('');
    try {
      const response = await speakingCoachAPI.reanswer({ sessionId: session.sessionId });
      appendCoachMessage(response.text);
    } catch (reanswerError) {
      setError(`${copy.errorPrefix}${reanswerError instanceof Error ? reanswerError.message : 'unknown error'}`);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <ProtectedRoute>
      <main className="app-page min-h-screen text-slate-900">
        <div className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6 lg:py-8">
          <header className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-normal text-emerald-700">{copy.eyebrow}</p>
                <h1 className="mt-2 text-3xl font-semibold text-slate-950">{copy.title}</h1>
                <p className="mt-2 max-w-3xl text-sm leading-7 text-slate-600">{copy.description}</p>
              </div>

              <div className="flex flex-wrap gap-2">
                <span
                  className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold ${
                    apiAvailable
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                      : 'border-amber-200 bg-amber-50 text-amber-700'
                  }`}
                >
                  <ShieldCheck className="h-4 w-4" />
                  {apiAvailable ? copy.apiReady : copy.apiUnavailable}
                </span>
                {qpsHint ? (
                  <span className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700">
                    {copy.qps} {qpsHint}
                  </span>
                ) : null}
              </div>
            </div>
          </header>

          <section className="grid gap-5 lg:grid-cols-[360px_minmax(0,1fr)]">
            <aside className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
              <div>
                <p className="text-sm font-semibold text-slate-700">{copy.chooseExam}</p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {(['ielts', 'toefl'] as SpeakingCoachMode[]).map(item => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => switchMode(item)}
                      className={`rounded-lg border px-3 py-3 text-sm font-semibold transition ${
                        mode === item
                          ? 'border-emerald-300 bg-emerald-600 text-white shadow-sm'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      {getTrackByMode(item).name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-6">
                <p className="text-sm font-semibold text-slate-700">{copy.chooseRole}</p>
                <div className="mt-3 space-y-3">
                  {roles.map(role => {
                    const active = selectedRole?.id === role.id;
                    return (
                      <button
                        key={role.id}
                        type="button"
                        onClick={() => {
                          setSelectedRoleId(role.id);
                          setSession(null);
                          setMessages([]);
                          setError('');
                        }}
                        className={`w-full rounded-lg border p-4 text-left transition ${
                          active
                            ? 'border-emerald-300 bg-emerald-50 shadow-sm'
                            : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <p className="font-semibold text-slate-950">{localize(role.label, language)}</p>
                          {active ? <Sparkles className="h-4 w-4 text-emerald-600" /> : null}
                        </div>
                        <p className="mt-2 text-sm leading-6 text-slate-600">{localize(role.description, language)}</p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          {role.tags.map(tag => (
                            <span key={tag.en} className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[11px] text-slate-500">
                              {localize(tag, language)}
                            </span>
                          ))}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={() => void handleStart()}
                disabled={!selectedRole || isBusy}
                className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isStarting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mic className="h-4 w-4" />}
                {isStarting ? copy.restarting : copy.start}
              </button>

              <p className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs leading-6 text-slate-600">
                {copy.fallback}
              </p>
            </aside>

            <section className="flex min-h-[680px] flex-col rounded-lg border border-slate-200 bg-white shadow-sm">
              <div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-normal text-emerald-700">
                    {selectedRole?.name ?? 'Speaking Coach'}
                  </p>
                  <h2 className="mt-1 text-xl font-semibold text-slate-950">
                    {selectedRole ? localize(selectedRole.label, language) : copy.chooseRole}
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">{copy.roleHint}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleReanswer()}
                  disabled={!session || isBusy}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-300 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <RefreshCw className="h-4 w-4" />
                  {copy.reanswer}
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5">
                {messages.length === 0 ? (
                  <div className="flex h-full min-h-[360px] items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 p-8 text-center">
                    <div>
                      <Bot className="mx-auto h-9 w-9 text-emerald-600" />
                      <p className="mt-4 text-sm leading-7 text-slate-600">{copy.empty}</p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {messages.map(message => (
                      <article
                        key={message.id}
                        className={`rounded-lg border p-4 ${
                          message.role === 'learner'
                            ? 'ml-auto max-w-[82%] border-sky-100 bg-sky-50 text-slate-800'
                            : 'mr-auto max-w-[88%] border-emerald-100 bg-emerald-50 text-slate-800'
                        }`}
                      >
                        <p className="text-[11px] font-semibold uppercase tracking-normal text-slate-500">
                          {message.role === 'learner' ? copy.learner : copy.coach}
                        </p>
                        <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-800">{message.content}</p>
                      </article>
                    ))}
                    {isSending ? (
                      <div className="mr-auto inline-flex items-center gap-2 rounded-lg border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        {language === 'zh' ? '角色正在回复…' : 'Coach is replying…'}
                      </div>
                    ) : null}
                  </div>
                )}
              </div>

              {error ? (
                <div className="mx-5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm leading-6 text-rose-700">
                  {error}
                </div>
              ) : null}

              <div className="border-t border-slate-100 p-5">
                <label htmlFor="speaking-coach-input" className="sr-only">
                  {copy.inputLabel}
                </label>
                <div className="flex gap-2">
                  <textarea
                    id="speaking-coach-input"
                    value={input}
                    onChange={event => setInput(event.target.value)}
                    onKeyDown={event => {
                      if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                        event.preventDefault();
                        void handleSend();
                      }
                    }}
                    rows={3}
                    placeholder={copy.placeholder}
                    className="min-h-20 flex-1 resize-none rounded-lg border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-300 focus:bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => void handleSend()}
                    disabled={!input.trim() || isBusy}
                    aria-label={copy.send}
                    title={copy.send}
                    className="inline-flex h-20 w-14 shrink-0 items-center justify-center rounded-lg bg-slate-950 text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  </button>
                </div>
                <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
                  <MessageSquare className="h-3.5 w-3.5" />
                  {language === 'zh' ? 'Enter 发送，Shift + Enter 换行。' : 'Enter sends, Shift + Enter adds a new line.'}
                </div>
              </div>
            </section>
          </section>
        </div>
      </main>
    </ProtectedRoute>
  );
}
