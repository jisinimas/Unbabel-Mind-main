'use client';

import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Download, Headphones, RotateCcw } from 'lucide-react';
import {
  formatIeltsMiniDuration,
  ieltsMiniManifest
} from '@/data/ieltsMini';
import {
  ieltsListeningPractices,
  isIeltsListeningAnswerCorrect,
  type IeltsListeningPractice,
  type IeltsListeningQuestion
} from '@/data/ieltsListeningPractice';
import { addPracticeRecord, getRecentPracticeRecords } from '@/utils/practiceRecords';
import { getPracticeBenchmarkAccuracy } from '@/utils/practiceAnalytics';
import { adjustProfileWithPractice } from '@/utils/profileAdjustment';
import { loadStoredLearningProfile, saveStoredLearningProfile } from '@/utils/learningProfile';
import { getDownloadFileName, getSafeStaticResourceUrl } from '@/utils/staticResources';

type IeltsListeningPracticePanelProps = {
  language: 'zh' | 'en';
};

type SubmitResult = {
  correctCount: number;
  totalQuestions: number;
  wrongQuestionIds: string[];
};

type SectionSubmitResult = SubmitResult & {
  submittedAt: string;
};

const getCopy = (language: 'zh' | 'en') =>
  language === 'zh'
    ? {
        eyebrow: 'Cambridge IELTS 4 · Test 1',
        title: '完整听力练习',
        description: '四段音频已和题目、答案、定位句及解析整合。每个 Section 独立提交，提交后才显示答案、解析和听力原文。',
        section: 'Section',
        questions: '题目',
        sectionsDone: (done: number, total: number) => `已提交 ${done} / ${total} 个 Section`,
        score: (correct: number, total: number) => `得分 ${correct} / ${total}`,
        submitSection: (section: number) => `提交 Section ${section}`,
        resetSection: '重练本 Section',
        resetAll: '全部重练',
        downloadAudio: '下载音频',
        resourceUnavailable: '音频暂不可用',
        wordLimit: '字数限制',
        corePoints: '考点',
        tips: '听力提示',
        fill: '输入答案',
        choose: '选择答案',
        unanswered: '未作答',
        yourAnswer: '你的答案',
        correctAnswer: '正确答案',
        location: '原文定位',
        explanation: '解析',
        mistakes: '易错点',
        correct: '正确',
        review: '待复盘',
        transcript: '听力原文',
        original: '英文原文',
        translation: '中文译文',
        saved: '本 Section 做题记录已保存，画像已根据本次听力正确率轻量微调。',
        localOnly: '本 Section 做题记录已保存。当前画像不是雅思轨道，因此暂未改动画像。',
        safety: '本地导入材料用于学习演示；公开提交前请补充来源与授权说明。'
      }
    : {
        eyebrow: 'Cambridge IELTS 4 · Test 1',
        title: 'Full listening practice',
        description:
          'Four audio sections are connected with questions, answers, evidence, and explanations. Each section is submitted separately, then its transcript is revealed.',
        section: 'Section',
        questions: 'Questions',
        sectionsDone: (done: number, total: number) => `${done} / ${total} sections submitted`,
        score: (correct: number, total: number) => `Score ${correct} / ${total}`,
        submitSection: (section: number) => `Submit Section ${section}`,
        resetSection: 'Retry this section',
        resetAll: 'Retry all',
        downloadAudio: 'Download audio',
        resourceUnavailable: 'Audio unavailable',
        wordLimit: 'Word limit',
        corePoints: 'Focus',
        tips: 'Listening tips',
        fill: 'Type your answer',
        choose: 'Choose answer',
        unanswered: 'Unanswered',
        yourAnswer: 'Your answer',
        correctAnswer: 'Correct answer',
        location: 'Evidence',
        explanation: 'Explanation',
        mistakes: 'Common mistake',
        correct: 'Correct',
        review: 'Review',
        transcript: 'Listening transcript',
        original: 'Original',
        translation: 'Translation',
        saved: 'This section record was saved and the IELTS listening profile was lightly adjusted.',
        localOnly: 'This section record was saved. Current profile is not IELTS, so the profile was not changed.',
        safety: 'Locally imported material is for learning demos. Add source/license notes before public submission.'
      };

const stripRenderedOptions = (question: IeltsListeningQuestion) =>
  question.options.length ? question.questionText.replace(/\s*\([^()]+\)\s*$/, '') : question.questionText;

const formatAnswer = (answer: string | undefined, fallback: string) =>
  answer && answer.trim() ? answer : fallback;

const getListeningDifficulty = (section: number): 'foundation' | 'standard' | 'advanced' =>
  section === 1 ? 'foundation' : section === 4 ? 'advanced' : 'standard';

export function IeltsListeningPracticePanel({ language }: IeltsListeningPracticePanelProps) {
  const copy = getCopy(language);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [sectionResults, setSectionResults] = useState<Record<string, SectionSubmitResult>>({});
  const [profileMessages, setProfileMessages] = useState<Record<string, string>>({});
  const [sectionStartedAt, setSectionStartedAt] = useState<Record<string, number>>({});

  useEffect(() => {
    const startedAt = Date.now();
    setSectionStartedAt(Object.fromEntries(ieltsListeningPractices.map(practice => [practice.id, startedAt])));
  }, []);

  const trackById = useMemo(() => {
    const book = ieltsMiniManifest.books.find(item => item.id === 'cambridge-4');
    return new Map((book?.listeningTracks ?? []).map(track => [track.id, track]));
  }, []);

  const questionToSectionId = useMemo(
    () =>
      new Map(
        ieltsListeningPractices.flatMap(practice =>
          practice.questions.map(question => [question.id, practice.id] as const)
        )
      ),
    []
  );

  const totalQuestions = ieltsListeningPractices.reduce((sum, practice) => sum + practice.questions.length, 0);
  const submittedResults = Object.values(sectionResults);
  const submittedCorrectCount = submittedResults.reduce((sum, result) => sum + result.correctCount, 0);
  const submittedQuestionCount = submittedResults.reduce((sum, result) => sum + result.totalQuestions, 0);
  const submittedSectionCount = submittedResults.length;

  const setAnswer = (questionId: number, answer: string) => {
    const sectionId = questionToSectionId.get(questionId);
    if (sectionId && sectionResults[sectionId]) return;
    setAnswers(prev => ({ ...prev, [questionId]: answer }));
  };

  const getQuestionCorrect = (question: IeltsListeningQuestion) =>
    isIeltsListeningAnswerCorrect(answers[question.id] ?? '', question.answer);

  const handleSubmitSection = async (practice: IeltsListeningPractice) => {
    if (sectionResults[practice.id]) return;

    const wrongQuestionIds = practice.questions
      .filter(question => !getQuestionCorrect(question))
      .map(question => String(question.id));
    const correctCount = practice.questions.length - wrongQuestionIds.length;
    const result = {
      correctCount,
      totalQuestions: practice.questions.length,
      wrongQuestionIds,
      submittedAt: new Date().toISOString()
    };

    setSectionResults(prev => ({ ...prev, [practice.id]: result }));

    const difficulty = getListeningDifficulty(practice.section);
    const durationSeconds = Math.max(1, Math.round((Date.now() - (sectionStartedAt[practice.id] ?? Date.now())) / 1000));
    const record = addPracticeRecord({
      examType: 'ielts',
      section: 'listening',
      source: `Cambridge IELTS 4 Test 1 Listening Section ${practice.section}`,
      difficulty,
      baselineAccuracy: getPracticeBenchmarkAccuracy('listening', difficulty),
      totalQuestions: result.totalQuestions,
      correctCount: result.correctCount,
      accuracy: result.totalQuestions > 0 ? result.correctCount / result.totalQuestions : 0,
      wrongQuestionIds,
      durationSeconds
    });

    if (!record) return;

    const storedProfile = loadStoredLearningProfile();
    if (storedProfile.mode !== 'ielts') {
      setProfileMessages(prev => ({ ...prev, [practice.id]: copy.localOnly }));
      return;
    }

    const adjusted = await adjustProfileWithPractice(storedProfile, getRecentPracticeRecords('ielts', 6), { useAi: false });
    saveStoredLearningProfile(adjusted.profile);
    setProfileMessages(prev => ({ ...prev, [practice.id]: adjusted.profile.note || copy.saved }));
  };

  const handleResetSection = (practice: IeltsListeningPractice) => {
    const questionIds = new Set(practice.questions.map(question => question.id));
    setAnswers(prev =>
      Object.fromEntries(Object.entries(prev).filter(([questionId]) => !questionIds.has(Number(questionId))))
    );
    setSectionResults(prev => {
      const next = { ...prev };
      delete next[practice.id];
      return next;
    });
    setProfileMessages(prev => {
      const next = { ...prev };
      delete next[practice.id];
      return next;
    });
    setSectionStartedAt(prev => ({ ...prev, [practice.id]: Date.now() }));
  };

  const handleResetAll = () => {
    setAnswers({});
    setSectionResults({});
    setProfileMessages({});
    setSectionStartedAt(Object.fromEntries(ieltsListeningPractices.map(practice => [practice.id, Date.now()])));
  };

  const renderQuestionInput = (question: IeltsListeningQuestion, disabled: boolean) => {
    if (question.options.length) {
      return (
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {question.options.map(option => {
            const active = answers[question.id] === option.id;
            return (
              <button
                key={option.id}
                type="button"
                disabled={disabled}
                onClick={() => setAnswer(question.id, option.id)}
                className={`rounded-lg border px-3 py-2 text-left text-sm transition ${
                  active
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                }`}
              >
                <span className="font-semibold">{option.id}. </span>
                {option.text}
              </button>
            );
          })}
        </div>
      );
    }

    return (
      <input
        disabled={disabled}
        value={answers[question.id] ?? ''}
        onChange={event => setAnswer(question.id, event.target.value)}
        placeholder={copy.fill}
        className="mt-3 w-full rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm text-slate-900 outline-none transition focus:border-emerald-300"
      />
    );
  };

  const renderSection = (practice: IeltsListeningPractice) => {
    const track = trackById.get(practice.id);
    const safeAudioUrl = track ? getSafeStaticResourceUrl(track.url) : null;
    const sectionResult = sectionResults[practice.id];
    const isSectionSubmitted = Boolean(sectionResult);
    const profileMessage = profileMessages[practice.id];

    return (
      <article key={practice.id} className="rounded-lg border border-slate-200 bg-slate-50 p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <p className="inline-flex items-center gap-2 text-xs uppercase tracking-normal text-slate-500">
              <Headphones className="h-4 w-4" />
              {copy.section} {practice.section}
            </p>
            <h3 className="mt-2 text-xl font-semibold text-slate-950">{practice.title}</h3>
            <p className="mt-2 text-sm leading-7 text-slate-600">{practice.scene}</p>
            <p className="mt-2 text-xs leading-5 text-slate-500">
              {copy.wordLimit}: {practice.wordLimit} · {copy.corePoints}: {practice.corePoints}
            </p>
          </div>
          <span className="w-fit rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600">
            {practice.questions.length} {copy.questions}
          </span>
        </div>

        {sectionResult && (
          <div className="mt-4 rounded-lg border border-emerald-200 bg-white p-4">
            <p className="font-semibold text-emerald-800">
              {copy.score(sectionResult.correctCount, sectionResult.totalQuestions)}
            </p>
            {profileMessage && <p className="mt-2 text-sm text-emerald-700">{profileMessage}</p>}
          </div>
        )}

        <div className="mt-4 rounded-lg border border-slate-200 bg-white p-4">
          {safeAudioUrl ? (
            <>
              <audio controls src={safeAudioUrl} className="w-full">
                {copy.resourceUnavailable}
              </audio>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span>
                  {track?.sourceName}
                  {track?.durationSeconds ? ` · ${formatIeltsMiniDuration(track.durationSeconds)}` : ''}
                </span>
                <a
                  href={safeAudioUrl}
                  download={getDownloadFileName(safeAudioUrl)}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-semibold text-slate-700 transition hover:border-slate-300"
                >
                  <Download className="h-4 w-4" />
                  {copy.downloadAudio}
                </a>
              </div>
            </>
          ) : (
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-500">
              {copy.resourceUnavailable}
            </div>
          )}
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          {practice.questions.map(question => {
            const correct = isSectionSubmitted ? getQuestionCorrect(question) : false;

            return (
              <div key={question.id} className="rounded-lg border border-slate-200 bg-white p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-slate-950 px-2 py-0.5 text-[11px] font-semibold text-white">
                    Q{question.id}
                  </span>
                  <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-500">
                    {question.questionType}
                  </span>
                  {isSectionSubmitted && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        correct ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      {correct ? copy.correct : copy.review}
                    </span>
                  )}
                </div>
                <p className="mt-3 text-sm font-semibold leading-7 text-slate-950">
                  {stripRenderedOptions(question)}
                </p>
                {renderQuestionInput(question, isSectionSubmitted)}

                {isSectionSubmitted && (
                  <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm leading-7 text-slate-700">
                    <p>
                      <span className="font-semibold text-slate-950">{copy.yourAnswer}: </span>
                      {formatAnswer(answers[question.id], copy.unanswered)}
                    </p>
                    <p>
                      <span className="font-semibold text-slate-950">{copy.correctAnswer}: </span>
                      {question.answer}
                    </p>
                    <p>
                      <span className="font-semibold text-slate-950">{copy.location}: </span>
                      {question.originalLocation}
                    </p>
                    <p>
                      <span className="font-semibold text-slate-950">{copy.explanation}: </span>
                      {question.analysis}
                    </p>
                    <p>
                      <span className="font-semibold text-slate-950">{copy.mistakes}: </span>
                      {question.commonMistakes}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => handleSubmitSection(practice)}
            disabled={isSectionSubmitted}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <CheckCircle2 className="h-4 w-4" />
            {sectionResult ? copy.score(sectionResult.correctCount, sectionResult.totalQuestions) : copy.submitSection(practice.section)}
          </button>
          <button
            type="button"
            onClick={() => handleResetSection(practice)}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-300"
          >
            <RotateCcw className="h-4 w-4" />
            {copy.resetSection}
          </button>
        </div>

        {isSectionSubmitted && (
          <details open className="mt-4 rounded-lg border border-emerald-200 bg-white p-4">
            <summary className="cursor-pointer text-sm font-semibold text-slate-800">{copy.transcript}</summary>
            <div className="mt-3 max-h-[460px] space-y-3 overflow-y-auto pr-2">
              {practice.transcript.map((line, index) => (
                <div key={`${practice.id}-transcript-${index}`} className="rounded-lg border border-slate-100 bg-slate-50 p-3">
                  <p className="text-[11px] font-semibold uppercase tracking-normal text-slate-500">{line.speaker}</p>
                  <p className="mt-2 text-sm leading-7 text-slate-900">
                    <span className="font-semibold text-slate-950">{copy.original}: </span>
                    {line.original}
                  </p>
                  <p className="mt-1 text-sm leading-7 text-slate-600">
                    <span className="font-semibold text-slate-950">{copy.translation}: </span>
                    {line.translation}
                  </p>
                </div>
              ))}
            </div>
          </details>
        )}

        <details className="mt-4 rounded-lg border border-slate-200 bg-white p-4">
          <summary className="cursor-pointer text-sm font-semibold text-slate-800">{copy.tips}</summary>
          <ul className="mt-3 space-y-2 text-sm leading-7 text-slate-600">
            {practice.tips.map(tip => (
              <li key={tip}>{tip}</li>
            ))}
          </ul>
        </details>
      </article>
    );
  };

  return (
    <section className="mt-6 rounded-lg border border-emerald-200 bg-emerald-50/60 p-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="max-w-3xl">
          <p className="text-[11px] uppercase tracking-normal text-emerald-700">{copy.eyebrow}</p>
          <h2 className="mt-2 text-2xl font-semibold text-slate-950">{copy.title}</h2>
          <p className="mt-2 text-sm leading-7 text-slate-600">{copy.description}</p>
          <p className="mt-3 text-xs leading-5 text-amber-700">{copy.safety}</p>
        </div>
        <div className="rounded-lg border border-emerald-200 bg-white px-4 py-3 text-center">
          <p className="text-2xl font-semibold text-slate-950">
            {submittedQuestionCount > 0 ? `${submittedCorrectCount}/${submittedQuestionCount}` : totalQuestions}
          </p>
          <p className="text-[11px] uppercase tracking-normal text-slate-500">
            {submittedQuestionCount > 0 ? copy.sectionsDone(submittedSectionCount, ieltsListeningPractices.length) : copy.questions}
          </p>
        </div>
      </div>

      {submittedQuestionCount > 0 && (
        <div className="mt-5 rounded-lg border border-emerald-200 bg-white p-4">
          <p className="font-semibold text-emerald-800">
            {copy.score(submittedCorrectCount, submittedQuestionCount)}
          </p>
          <p className="mt-2 text-sm text-emerald-700">
            {copy.sectionsDone(submittedSectionCount, ieltsListeningPractices.length)}
          </p>
        </div>
      )}

      <div className="mt-5 space-y-5">
        {ieltsListeningPractices.map(renderSection)}
      </div>

      <div className="mt-5 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={handleResetAll}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-300"
        >
          <RotateCcw className="h-4 w-4" />
          {copy.resetAll}
        </button>
      </div>
    </section>
  );
}
