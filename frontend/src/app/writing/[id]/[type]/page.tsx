'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { PencilLine, Timer } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { loadWritingPrompt, submitWriting, wordCount } from '@/utils/writing';
import { showToast } from '@/utils/toast';
import WritingPrompt from '@/components/WritingPrompt';
import EssayEditor from '@/components/EssayEditor';
import ReadingControls from '@/components/ReadingControls';
import { PageLoading } from '@/components/ui/PageLoading';
import { PracticePageShell } from '@/components/ui/PracticePageShell';
import { ui } from '@/utils/uiTheme';
import WritingFreePractice from '@/components/WritingFreePractice';
import { useTestPageTitle } from '@/utils/usePageTitle';
import { useTimer } from '@/utils/useTimer';

export default function WritingPage() {
  useTestPageTitle();
  
  const router = useRouter();
  const params = useParams();
  const { user, loading } = useAuth();
  const { id, type } = params as { id: string; type: string };
  const passageId = Number(id);
  const questionType = Number(type);
  const localStorageKey = `writing-answers-${id}-${type}`;
  const isCETTranslation = (id === '40' || id === '41') && type === '2';
  const writingStages: Record<number, string> = {
    1: 'Outline sketch',
    2: 'Body build',
    3: 'Refine tone',
    4: 'Polish & send'
  };
  
  const [passageTitle, setPassageTitle] = useState('');
  const [passageContent, setPassageContent] = useState('Loading writing prompt...');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [essay, setEssay] = useState('');
  const [showConfirm, setShowConfirm] = useState(false);
  const { timeFormatted } = useTimer({ resetKey: `${id}:${type}` });

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  useEffect(() => {
    (async () => {
      const { title, content } = await loadWritingPrompt(id, type);
      setPassageTitle(title);
      setPassageContent(content);
    })();
  }, [id, type]);

  useEffect(() => {
    const saved = localStorage.getItem(localStorageKey);
    if (saved) {
      setEssay(saved);
    }
  }, [localStorageKey]);

  useEffect(() => {
    localStorage.setItem(localStorageKey, essay);
  }, [localStorageKey, essay]);

  const handleSubmit = async () => {
    if (isSubmitting) return;
    
    const trimmedEssay = essay.trim();
    if (!trimmedEssay) {
      setShowConfirm(true);
      return;
    }
    
    setIsSubmitting(true);
    const payload = {
      passageId,
      questionType,
      userId: Number(user?.id),
      essay: trimmedEssay
    };
    
    const { ok, message } = await submitWriting(payload);
    
    if (ok) {
      showToast('Submission successful!');
      localStorage.removeItem(localStorageKey);
      router.push(`/writing/${id}/${type}/review`);
    } else {
      showToast(message, true);
    }
    
    setIsSubmitting(false);
  };

  const confirmEmpty = async () => {
    setShowConfirm(false);
    setIsSubmitting(true);
    
    const payload = {
      passageId,
      questionType,
      userId: Number(user?.id),
      essay: ''
    };
    
    const { ok, message } = await submitWriting(payload);
    
    if (ok) {
      showToast('Empty submission confirmed and submitted!');
      localStorage.removeItem(localStorageKey);
      router.push(`/writing/${id}/${type}/review`);
    } else {
      showToast(message, true);
    }
    
    setIsSubmitting(false);
  };

  const handleNavigation = (direction: 'back' | 'next') => {
    if (direction === 'back') {
      router.push('/dashboard?tab=Writing');
    } else {
      const nextType = questionType + 1;
      if (nextType >= 1 && nextType <= 4) {
        router.push(`/writing/${id}/${nextType}`);
      }
    }
  };

  if (loading) {
    return <PageLoading />;
  }

  if (!user) return null;

  const isContentMissing = passageTitle === '' || passageContent === 'Failed to load writing prompt.';
  
  if (isContentMissing) {
    return <WritingFreePractice quizId={id} questionType={type} />;
  }

  const words = wordCount(essay);
  const stageLabel = isCETTranslation ? '段落翻译' : writingStages[questionType] || 'Calm drafting';

  return (
    <>
      {showConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/30 px-4 backdrop-blur-sm">
          <div className={`${ui.card} w-full max-w-md p-6`}>
            <h3 className="text-lg font-semibold text-slate-950">Submit empty response?</h3>
            <p className="mt-2 text-sm text-slate-600">You are about to send a blank essay. Continue?</p>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button type="button" onClick={() => setShowConfirm(false)} className={ui.btnSecondary}>
                Cancel
              </button>
              <button type="button" onClick={confirmEmpty} className={`${ui.btnPrimary} bg-rose-600 hover:bg-rose-500`}>
                Submit empty
              </button>
            </div>
          </div>
        </div>
      )}

      <PracticePageShell
        backHref="/dashboard?tab=Writing"
        eyebrow={isCETTranslation ? 'Translation practice' : 'Writing practice'}
        title={isCETTranslation ? passageTitle : `Task ${passageId}`}
        subtitle={stageLabel}
        stats={[
          {
            label: 'Timer',
            icon: <Timer className="h-4 w-4 text-amber-600" />,
            value: <span className="font-mono">{timeFormatted}</span>
          },
          {
            label: 'Word count',
            icon: <PencilLine className="h-4 w-4 text-sky-600" />,
            value: words
          }
        ]}
      >
        <div className="grid gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <WritingPrompt title={passageTitle} content={passageContent} wordCount={words} />
          <EssayEditor essay={essay} setEssay={setEssay} />
        </div>

        <ReadingControls
          questionType={questionType}
          isSubmitting={isSubmitting}
          onSubmit={handleSubmit}
          onNavigate={handleNavigation}
        />
      </PracticePageShell>
    </>
  );
}
