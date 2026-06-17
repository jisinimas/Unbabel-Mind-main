'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState, useRef } from 'react';
import { Timer } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Question, Highlight, Answers } from '@/types/reading';
import { loadAnswers, saveAnswers, loadHighlights, saveHighlights, loadPassage, loadQuestions, submitAnswers } from '@/utils/reading';
import { showToast } from '@/utils/toast';
import { createContextMenu, getTextPosition } from '@/utils/contextMenu';
import ReadingPassage from '@/components/ReadingPassage';
import ReadingQuestionList from '@/components/ReadingQuestionList';
import ReadingControls from '@/components/ReadingControls';
import CopyrightMessage from '@/components/CopyrightMessage';
import { PageLoading } from '@/components/ui/PageLoading';
import { PracticePageShell } from '@/components/ui/PracticePageShell';
import { ui } from '@/utils/uiTheme';
import { useTestPageTitle } from '@/utils/usePageTitle';
import { useTimer } from '@/utils/useTimer';

export default function ReadingPage() {
  useTestPageTitle();
  
  const router = useRouter();
  const params = useParams();
  const { user, loading } = useAuth();
  const { id, type } = params as { id: string; type: string };
  const passageId = Number(id);
  const questionType = Number(type);
  const localStorageKey = `reading-answers-${id}-${type}`;
  
  const [passageTitle, setPassageTitle] = useState('');
  const [passageContent, setPassageContent] = useState('Loading passage...');
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Answers>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [highlights, setHighlights] = useState<Highlight[]>([]);
  const [questionHighlights, setQuestionHighlights] = useState<Highlight[]>([]);
  const isInitialLoad = useRef(true);
  const { timeFormatted } = useTimer({ resetKey: `${id}:${type}` });
  const singlePassageIds = new Set(['30', '40', '41']);
  const maxQuestionType = singlePassageIds.has(id) ? 1 : 4;
  const readingStages: Record<number, string> = {
    1: 'Preview & skim',
    2: 'Locate details',
    3: 'Reason & match',
    4: 'Final sweep'
  };

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
      return;
    }
  }, [user, loading, router]);

  useEffect(() => {
    setAnswers(loadAnswers(id, type));
    isInitialLoad.current = true;
  }, [id, type]);

  useEffect(() => {
    if (isInitialLoad.current) {
      isInitialLoad.current = false;
      return;
    }

    saveAnswers(id, type, answers);
  }, [answers, id, type]);

  useEffect(() => {
    (async () => {
      const { title, content } = await loadPassage(id, type);
      setPassageTitle(title);
      setPassageContent(content);
    })();
  }, [id, type]);

  useEffect(() => {
    (async () => {
      setQuestions(await loadQuestions(id, type));
    })();
  }, [id, type]);

  useEffect(() => {
    setHighlights(loadHighlights(id, type));
  }, [id, type]);

  useEffect(() => {
    saveHighlights(id, type, highlights);
  }, [highlights, id, type]);

  const handleSubmit = async () => {
    if (isSubmitting || !user) return;
    
    setIsSubmitting(true);
    const answersData = questions
      .filter(q => q.type === 'tfng' || q.type === 'single' || q.type === 'multi' || q.type === 'fill-in-line')
      .map(q => {
        const questionNumber = (q as { number: number }).number;
        const userAnswer = answers[questionNumber] || ['-'];
        return { questionId: questionNumber, userAnswer };
      });
    
    const payload = {
      passageId,
      questionType,
      userId: Number(user.id),
      answers: answersData
    };
    
    const { ok, message } = await submitAnswers(payload);
    
    if (ok) {
      showToast('Submission successful!');
      setTimeout(() => {
        localStorage.removeItem(localStorageKey);
        router.push(`/reading/${id}/${type}/review`);
      }, 1000);
    } else {
      showToast(message, true);
    }
    
    setIsSubmitting(false);
  };

  const handleNavigation = (direction: 'back' | 'next') => {
    if (direction === 'back') {
      router.push('/dashboard?tab=Reading');
    } else {
      const nextType = questionType + 1;
      if (nextType >= 1 && nextType <= maxQuestionType) {
        router.push(`/reading/${id}/${nextType}`);
      }
    }
  };

  const handleAnswersChange = (newAnswers: Answers) => {
    setAnswers(newAnswers);
  };

  const handleContextMenu = (event: React.MouseEvent) => {
    const selection = window.getSelection();
    if (!selection || selection.toString().trim() === '') return;
    
    const selectedText = selection.toString().trim();
    const container = event.currentTarget as HTMLElement;
    const position = getTextPosition(container, selection);
    if (!position) return;

    const { start, end } = position;
    
    createContextMenu(
      event,
      selectedText,
      start,
      end,
      () => setHighlights(prev => [...prev, { text: selectedText, start, end, textId: 'passage' }]),
      () => setHighlights(prev => prev.filter(h => !(h.textId === 'passage' && start <= h.end && end >= h.start)))
    );
  };

  if (loading) {
    return <PageLoading />;
  }

  if (!user) return null;

  const isContentMissing = passageContent === 'Failed to load passage.' || 
    (questions.length === 1 && questions[0].type === 'intro' && questions[0].text === 'Failed to load questions.');

  const totalQuestions = questions.filter(q => typeof (q as { number?: number }).number === 'number').length;
  const answeredCount = Object.values(answers).filter(entry => entry.some(answer => answer && answer !== '-')).length;
  const progress = totalQuestions ? Math.round((answeredCount / totalQuestions) * 100) : 0;
  const stageLabel = readingStages[questionType] || 'Active practice';

  if (isContentMissing) {
    return <CopyrightMessage quizType="reading" quizId={id} questionType={type} />;
  }

  return (
    <PracticePageShell
      backHref="/dashboard?tab=Reading"
      eyebrow="Reading practice"
      title={`Passage ${passageId}`}
      subtitle={stageLabel}
      stats={[
        {
          label: 'Timer',
          icon: <Timer className="h-4 w-4 text-sky-600" />,
          value: <span className="font-mono">{timeFormatted}</span>
        },
        {
          label: 'Progress',
          value: (
            <div className="flex items-center gap-3">
              <div className={`${ui.progressTrack} w-24`}>
                <div className={ui.progressFill} style={{ width: `${progress}%` }} />
              </div>
              <span className="text-sm font-medium text-slate-700">
                {answeredCount}/{totalQuestions || '-'}
              </span>
            </div>
          )
        }
      ]}
    >
      <div className="grid gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <ReadingPassage
          title={passageTitle}
          content={passageContent}
          highlights={highlights}
          onContextMenu={handleContextMenu}
        />
        <ReadingQuestionList
          questions={questions}
          answers={answers}
          setAnswers={handleAnswersChange}
          highlights={questionHighlights}
          setHighlights={setQuestionHighlights}
        />
      </div>

      <ReadingControls
        questionType={questionType}
        maxQuestionType={maxQuestionType}
        isSubmitting={isSubmitting}
        onSubmit={handleSubmit}
        onNavigate={handleNavigation}
      />
    </PracticePageShell>
  );
}
