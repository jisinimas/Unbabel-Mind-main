'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState, useRef } from 'react';
import { Home, Mic, Sparkles, Target, Timer } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Question } from '@/types/reading';
import { loadAnswers, saveAnswers, loadSpeakingPrompt, loadQuestions, submitSpeaking } from '@/utils/speaking';
import { showToast } from '@/utils/toast';
import SpeakingPrompt from '@/components/SpeakingPrompt';
import ListeningQuestionList from '@/components/ListeningQuestionList';
import ReadingControls from '@/components/ReadingControls';
import CopyrightMessage from '@/components/CopyrightMessage';
import { useTestPageTitle } from '@/utils/usePageTitle';
import { useTimer } from '@/utils/useTimer';

export default function SpeakingPage() {
  useTestPageTitle();
  
  const router = useRouter();
  const params = useParams();
  const { user, loading } = useAuth();
  const { id, type } = params as { id: string; type: string };
  const passageId = Number(id);
  const questionType = Number(type);
  const localStorageKey = `speaking-answers-${id}-${type}`;
  const speakingStages: Record<number, string> = {
    1: 'Warm launch',
    2: 'Detail dive',
    3: 'Opinion clarity',
    4: 'Wrap-up polish'
  };
  
  const [passageTitle, setPassageTitle] = useState('');
  const [passageContent, setPassageContent] = useState('Loading speaking prompt...');
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<number, string[]>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [recording, setRecording] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const isInitialLoad = useRef(true);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<BlobPart[]>([]);
  const audioUrlRef = useRef<string | null>(null);
  const { timeFormatted } = useTimer({ resetKey: `${id}:${type}` });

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
      const { title, content } = await loadSpeakingPrompt(id, type);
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
    audioUrlRef.current = audioUrl;
  }, [audioUrl]);

  useEffect(() => {
    return () => {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      mediaStreamRef.current?.getTracks().forEach(track => track.stop());
      if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
    };
  }, []);

  const startRecording = async () => {
    if (recording) return;

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      showToast('This browser does not support recording.', true);
      return;
    }

    try {
      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
        setAudioUrl(null);
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      mediaStreamRef.current = stream;
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = event => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        setAudioUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach(track => track.stop());
        mediaStreamRef.current = null;
        mediaRecorderRef.current = null;
        setRecording(false);
      };

      recorder.start();
      setRecording(true);
    } catch {
      showToast('Microphone permission was denied or unavailable.', true);
      mediaStreamRef.current?.getTracks().forEach(track => track.stop());
      mediaStreamRef.current = null;
      mediaRecorderRef.current = null;
      setRecording(false);
    }
  };
  
  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      return;
    }

    setRecording(false);
  };

  const playRecording = () => {
    if (!audioUrl) return;
    const audio = new Audio(audioUrl);
    audio.play().catch(() => {
      showToast('Unable to play the recording.', true);
    });
  };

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
    
    const { ok, message } = await submitSpeaking(payload);
    
    if (ok) {
      showToast('Submission successful!');
      localStorage.removeItem(localStorageKey);
      router.push('/dashboard');
    } else {
      showToast(message, true);
    }
    
    setIsSubmitting(false);
  };

  const handleNavigation = (direction: 'back' | 'next') => {
    if (direction === 'back') {
      router.push('/dashboard?tab=Speaking');
    } else {
      const nextType = questionType + 1;
      if (nextType >= 1 && nextType <= 4) {
        router.push(`/speaking/${id}/${nextType}`);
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
    passageContent === 'Failed to load speaking prompt.' || 
    (questions.length === 1 && questions[0].type === 'intro' && questions[0].text === 'Failed to load questions.');

  if (isContentMissing) {
    return <CopyrightMessage quizType="speaking" quizId={id} questionType={type} />;
  }

  const totalQuestions = questions.filter(q => typeof (q as { number?: number }).number === 'number').length;
  const answeredCount = Object.values(answers).filter(entry => entry.some(answer => answer && answer !== '-')).length;
  const progress = totalQuestions ? Math.round((answeredCount / totalQuestions) * 100) : 0;
  const stageLabel = speakingStages[questionType] || 'Live rehearsal';

  return (
    <div className="app-page min-h-screen text-slate-900">
      <div className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6 lg:py-8">
          <header className="flex flex-col gap-6 surface-card p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => router.push('/dashboard?tab=Speaking')}
                className="rounded-2xl interactive border border-slate-200 bg-white p-3 text-slate-600 hover:border-slate-300 hover:text-slate-950 transition"
                aria-label="Back to dashboard"
              >
                <Home className="h-5 w-5" />
              </button>
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Speaking cockpit</p>
                <h1 className="text-2xl font-semibold">Task {passageId}</h1>
                <p className="text-sm text-slate-600">{stageLabel}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-4 text-sm text-slate-700">
              <div className="rounded-2xl surface-muted px-4 py-3 flex items-center gap-3">
                <Timer className="h-5 w-5 text-pink-300" />
                <div>
                  <p className="text-[11px] uppercase tracking-[0.4em] text-slate-500">Timer</p>
                  <p className="text-lg font-semibold text-slate-950 font-mono">{timeFormatted}</p>
                </div>
              </div>
              <div className="rounded-2xl surface-muted px-4 py-3">
                <p className="text-[11px] uppercase tracking-[0.4em] text-slate-500">Progress</p>
                <div className="mt-2 flex items-center gap-4">
                  <div className="h-2 w-32 rounded-full bg-white/10 overflow-hidden">
                    <div className="h-full rounded-full bg-gradient-to-r from-rose-300 to-amber-300" style={{ width: `${progress}%` }} />
                  </div>
                  <p className="text-sm text-slate-700">{answeredCount}/{totalQuestions || '-'}</p>
                </div>
              </div>
            </div>
          </header>

          <section className="grid gap-4 rounded-[32px] surface-card p-6 backdrop-blur-xl ] md:grid-cols-3">
            <div className="flex items-center gap-3 rounded-2xl surface-panel px-4 py-3">
              <Mic className="h-5 w-5 text-rose-600" />
              <div>
                <p className="text-[11px] uppercase tracking-[0.4em] text-slate-500">Mic status</p>
                <p className="text-base font-semibold text-slate-950">{recording ? 'Recording live' : 'Ready'}</p>
              </div>
            </div>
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
                  {questionType <= 2 ? 'Paint vivid scenes' : 'Defend your stance'}
                </p>
              </div>
            </div>
          </section>

          <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <SpeakingPrompt 
              title={passageTitle} 
              content={passageContent} 
              recording={recording} 
              audioUrl={audioUrl} 
              onStartRecording={startRecording} 
              onStopRecording={stopRecording}
              onPlayRecording={playRecording}
            />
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
