'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState, useRef } from 'react';
import { Home, Sparkles, Target, Timer, Waves } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Question } from '@/types/reading';
import { loadAnswers, saveAnswers, loadTranscript, loadQuestions, submitListening } from '@/utils/listening';
import { showToast } from '@/utils/toast';
import ListeningTranscript from '@/components/ListeningTranscript';
import ListeningQuestionList from '@/components/ListeningQuestionList';
import ReadingControls from '@/components/ReadingControls';
import CopyrightMessage from '@/components/CopyrightMessage';
import { useTestPageTitle } from '@/utils/usePageTitle';
import { useTimer } from '@/utils/useTimer';
import { addPracticeRecord, getRecentPracticeRecords } from '@/utils/practiceRecords';
import { getPracticeBenchmarkAccuracy } from '@/utils/practiceAnalytics';
import { loadStoredLearningProfile, saveStoredLearningProfile } from '@/utils/learningProfile';
import { adjustProfileWithPractice } from '@/utils/profileAdjustment';

export default function ListeningPage() {
  useTestPageTitle();
  
  const router = useRouter();
  const params = useParams();
  const { user, loading } = useAuth();
  const { id, type } = params as { id: string; type: string };
  const passageId = Number(id);
  const questionType = Number(type);
  const localStorageKey = `listening-answers-${id}-${type}`;
  const listeningStages: Record<number, string> = {
    1: 'Warm-up scan',
    2: 'Detail capture',
    3: 'Inference checks',
    4: 'Final sweep'
  };
  
  const [passageTitle, setPassageTitle] = useState('');
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<number, string[]>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isInitialLoad = useRef(true);
  const { timeSeconds, timeFormatted } = useTimer({ resetKey: `${id}:${type}` });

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
      const { title } = await loadTranscript(id, type);
      setPassageTitle(title);
    })();
  }, [id, type]);

  useEffect(() => {
    (async () => {
      setQuestions(await loadQuestions(id, type));
    })();
  }, [id, type]);

  const handleSubmit = async () => {
    if (isSubmitting) return;
    
    setIsSubmitting(true);
    const payload = {
      passageId,
      questionType,
      userId: Number(user?.id) || 123,
      answers: Object.entries(answers).map(([questionId, userAnswer]) => ({
        questionId: Number(questionId),
        userAnswer
      }))
    };
    
    const { ok, message, score, correctAnswers, totalQuestions } = await submitListening(payload);
    
    if (ok) {
      if (score !== undefined) {
        showToast(`Submission successful! Score: ${score}% (${correctAnswers}/${totalQuestions} correct)`);
      } else {
        showToast('Submission successful!');
      }
      if (typeof correctAnswers === 'number' && typeof totalQuestions === 'number' && totalQuestions > 0) {
        const record = addPracticeRecord({
          examType: loadStoredLearningProfile().mode,
          section: 'listening',
          source: `Listening ${id}-${type}`,
          difficulty: 'standard',
          baselineAccuracy: getPracticeBenchmarkAccuracy('listening', 'standard'),
          totalQuestions,
          correctCount: correctAnswers,
          accuracy: correctAnswers / totalQuestions,
          wrongQuestionIds: [],
          durationSeconds: timeSeconds
        });

        if (record) {
          void (async () => {
            const profile = loadStoredLearningProfile();
            if (profile.mode !== 'postgrad') {
              const { profile: nextProfile } = await adjustProfileWithPractice(
                profile,
                getRecentPracticeRecords(profile.mode, 6),
                { useAi: false }
              );
              saveStoredLearningProfile(nextProfile);
            }
          })();
        }
      }
      localStorage.removeItem(localStorageKey);
      router.push(`/listening/${id}/${type}/review`);
    } else {
      showToast(message, true);
    }
    
    setIsSubmitting(false);
  };

  const handleNavigation = (direction: 'back' | 'next') => {
    if (direction === 'back') {
      router.push('/dashboard?tab=Listening');
    } else {
      const nextType = questionType + 1;
      if (nextType >= 1 && nextType <= 4) {
        router.push(`/listening/${id}/${nextType}`);
      }
    }
  };

  if (loading) {
    return (
      <div className="app-page min-h-screen flex items-center justify-center">
        <div className="text-slate-600 text-sm">Loading...</div>
      </div>
    );
  }

  if (!user) return null;

  const isContentMissing = passageTitle === '' || 
    (questions.length === 1 && questions[0].type === 'intro' && questions[0].text === 'Failed to load questions.');

  if (isContentMissing) {
    return <CopyrightMessage quizType="listening" quizId={id} questionType={type} />;
  }

  const totalQuestions = questions.filter(q => typeof (q as { number?: number }).number === 'number').length;
  const answeredCount = Object.values(answers).filter(entry => entry.some(answer => answer && answer !== '-')).length;
  const progress = totalQuestions ? Math.round((answeredCount / totalQuestions) * 100) : 0;
  const stageLabel = listeningStages[questionType] || 'Active listening';

  return (
    <div className="app-page min-h-screen text-slate-900">
      <div className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6 lg:py-8">
          <header className="flex flex-col gap-6 surface-card p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => router.push('/dashboard?tab=Listening')}
                className="rounded-2xl interactive border border-slate-200 bg-white p-3 text-slate-600 hover:border-slate-300 hover:text-slate-950 transition"
                aria-label="Back to dashboard"
              >
                <Home className="h-5 w-5" />
              </button>
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Listening cockpit</p>
                <h1 className="text-2xl font-semibold">Passage {passageId}</h1>
                <p className="text-sm text-slate-600">{stageLabel}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-4 text-sm text-slate-700">
              <div className="rounded-2xl surface-muted px-4 py-3 flex items-center gap-3">
                <Timer className="h-5 w-5 text-sky-400" />
                <div>
                  <p className="text-[11px] uppercase tracking-[0.4em] text-slate-500">Timer</p>
                  <p className="text-lg font-semibold text-slate-950 font-mono">{timeFormatted}</p>
                </div>
              </div>
              <div className="rounded-2xl surface-muted px-4 py-3">
                <p className="text-[11px] uppercase tracking-[0.4em] text-slate-500">Progress</p>
                <div className="mt-2 flex items-center gap-4">
                  <div className="h-2 w-32 rounded-full bg-white/10 overflow-hidden">
                    <div className="h-full rounded-full bg-gradient-to-r from-sky-400 to-cyan-300" style={{ width: `${progress}%` }} />
                  </div>
                  <p className="text-sm text-slate-700">{answeredCount}/{totalQuestions || '-'}</p>
                </div>
              </div>
            </div>
          </header>

          <section className="grid gap-4 rounded-[32px] surface-card p-6 backdrop-blur-xl ] md:grid-cols-3">
            <div className="flex items-center gap-3 rounded-2xl surface-panel px-4 py-3">
              <Sparkles className="h-5 w-5 text-sky-400" />
              <div>
                <p className="text-[11px] uppercase tracking-[0.4em] text-slate-500">Mode</p>
                <p className="text-base font-semibold text-slate-950">{stageLabel}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-2xl surface-panel px-4 py-3">
              <Target className="h-5 w-5 text-emerald-400" />
              <div>
                <p className="text-[11px] uppercase tracking-[0.4em] text-slate-500">Focus</p>
                <p className="text-base font-semibold text-slate-950">
                  {questionType <= 2 ? 'Capture keywords' : 'Verify inferences'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-2xl surface-panel px-4 py-3">
              <Waves className="h-5 w-5 text-cyan-300" />
              <div>
                <p className="text-[11px] uppercase tracking-[0.4em] text-slate-500">Cue</p>
                <p className="text-base font-semibold text-slate-950">Mark intonation shifts</p>
              </div>
            </div>
          </section>

          <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <ListeningTranscript title={passageTitle} id={id} type={type} />
            <ListeningQuestionList questions={questions} answers={answers} setAnswers={setAnswers} />
          </div>
          
          <ReadingControls 
            questionType={questionType} 
            isSubmitting={isSubmitting} 
            onSubmit={handleSubmit} 
            onNavigate={handleNavigation}
          />
      </div>
    </div>
  );
} 
