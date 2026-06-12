'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { BookOpen, Info, PencilLine, Sparkles } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { PageLoading } from '@/components/ui/PageLoading';
import { PracticePageShell } from '@/components/ui/PracticePageShell';
import {
  getFreeWritingCopy,
  getWritingAnswersKey,
  saveFreeWritingPrompt,
  loadFreeWritingPrompt
} from '@/utils/writingFreePractice';
import { submitWriting, wordCount } from '@/utils/writing';
import { showToast } from '@/utils/toast';
import { ui } from '@/utils/uiTheme';

type WritingFreePracticeProps = {
  quizId: string;
  questionType: string;
};

/**
 * 官方写作题缺失时，提供自定义题目 + 作文 + AI 点评入口。
 */
export default function WritingFreePractice({ quizId, questionType }: WritingFreePracticeProps) {
  const router = useRouter();
  const { user, loading } = useAuth();
  const { language } = useLanguage();
  const copy = getFreeWritingCopy(language);

  const answersKey = getWritingAnswersKey(quizId, questionType);
  const [promptTitle, setPromptTitle] = useState('');
  const [promptBody, setPromptBody] = useState('');
  const [essay, setEssay] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && !user) router.push('/login');
  }, [user, loading, router]);

  useEffect(() => {
    const savedPrompt = loadFreeWritingPrompt(quizId, questionType);
    if (savedPrompt) {
      setPromptTitle(savedPrompt.title);
      setPromptBody(savedPrompt.content);
    }
    const savedEssay = localStorage.getItem(answersKey);
    if (savedEssay) setEssay(savedEssay);
  }, [answersKey, quizId, questionType]);

  useEffect(() => {
    localStorage.setItem(answersKey, essay);
  }, [answersKey, essay]);

  useEffect(() => {
    if (promptTitle.trim() || promptBody.trim()) {
      saveFreeWritingPrompt(quizId, questionType, { title: promptTitle, content: promptBody });
    }
  }, [promptTitle, promptBody, quizId, questionType]);

  const handleSubmit = async () => {
    if (isSubmitting || !user) return;

    const title = promptTitle.trim();
    const body = promptBody.trim();
    const trimmedEssay = essay.trim();

    if (title.length + body.length < 10) {
      showToast(copy.emptyPrompt, true);
      return;
    }
    if (!trimmedEssay) {
      showToast(copy.emptyEssay, true);
      return;
    }

    setIsSubmitting(true);
    saveFreeWritingPrompt(quizId, questionType, { title, content: body });

    const { ok, message } = await submitWriting({
      passageId: Number(quizId),
      questionType: Number(questionType),
      userId: Number(user.id),
      essay: trimmedEssay
    });

    if (ok) {
      showToast(language === 'zh' ? '提交成功，正在跳转 AI 点评…' : 'Submitted. Opening AI review…');
      router.push(`/writing/${quizId}/${questionType}/review?mode=free`);
    } else {
      showToast(message, true);
    }

    setIsSubmitting(false);
  };

  if (loading) return <PageLoading label={language === 'zh' ? '加载中…' : 'Loading…'} />;
  if (!user) return null;

  const words = wordCount(essay);

  return (
    <PracticePageShell
      backHref="/dashboard?tab=Writing"
      eyebrow={copy.eyebrow}
      title={copy.title}
      subtitle={`${language === 'zh' ? '套题' : 'Set'} ${quizId} · ${language === 'zh' ? '阶段' : 'Stage'} ${questionType}`}
    >
      <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
        <div className="flex items-center gap-2 font-semibold">
          <Info className="h-4 w-4" />
          {copy.noticeTitle}
        </div>
        <p className="mt-1 text-xs leading-6">{copy.noticeBody}</p>
      </div>

      <p className={ui.bodyText}>{copy.description}</p>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <section className={`${ui.panel} space-y-4 p-5 sm:p-6`}>
          <div className="flex items-center gap-2 text-sky-700">
            <Sparkles className="h-5 w-5" />
            <h2 className="text-lg font-semibold text-slate-950">
              {language === 'zh' ? '自定义题目' : 'Your prompt'}
            </h2>
          </div>

          <label className="block space-y-2">
            <span className={ui.statLabel}>{copy.promptTitleLabel}</span>
            <input
              value={promptTitle}
              onChange={event => setPromptTitle(event.target.value)}
              placeholder={copy.promptTitlePlaceholder}
              className={ui.input}
            />
          </label>

          <label className="block space-y-2">
            <span className={ui.statLabel}>{copy.promptBodyLabel}</span>
            <textarea
              value={promptBody}
              onChange={event => setPromptBody(event.target.value)}
              placeholder={copy.promptBodyPlaceholder}
              rows={10}
              className={ui.textarea}
            />
          </label>
          <p className="text-xs text-slate-500">{copy.minPromptHint}</p>
        </section>

        <section className={`${ui.panel} p-5 sm:p-6`}>
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <PencilLine className="h-5 w-5 text-amber-600" />
              <h2 className="text-lg font-semibold text-slate-950">{copy.draftBoard}</h2>
            </div>
            <span className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1 text-xs text-slate-600">{copy.autoSave}</span>
          </div>

          <textarea
            value={essay}
            onChange={event => setEssay(event.target.value)}
            placeholder={language === 'zh' ? '在此输入你的作文…' : 'Write your essay here…'}
            className={`${ui.textarea} h-[52vh]`}
          />

          <div className="mt-3 flex items-center justify-between text-sm text-slate-500">
            <span>
              {copy.wordCount}: {words}
            </span>
            <span>
              {copy.characters}: {essay.length}
            </span>
          </div>
        </section>
      </div>

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={handleSubmit} disabled={isSubmitting} className={ui.btnPrimary}>
          <Sparkles className="h-4 w-4" />
          {isSubmitting ? copy.submitting : copy.submit}
        </button>
        <button type="button" onClick={() => window.open('/QUIZ_CREATION_GUIDE.html', '_blank')} className={ui.btnSecondary}>
          <BookOpen className="h-4 w-4" />
          {copy.viewGuide}
        </button>
      </div>
    </PracticePageShell>
  );
}
