import { Question, Answers } from '@/types/reading';
import { handleSelection, handleFillIn } from '@/utils/reading';
import { ui } from '@/utils/uiTheme';

type Props = {
  questions: Question[];
  answers: Answers;
  setAnswers: (a: Answers) => void;
  className?: string;
};

export default function ListeningQuestionList({ questions, answers, setAnswers, className = '' }: Props) {
  const handleSelectionAnswer = (questionNumber: number, option: string, isMulti: boolean) =>
    setAnswers(handleSelection(questionNumber, option, isMulti, answers));

  const handleFillInAnswer = (questionNumber: number, value: string) =>
    setAnswers(handleFillIn(questionNumber, value, answers));

  return (
    <div className={`${ui.panel} h-[75vh] overflow-y-auto p-5 sm:p-6 ${className}`}>
      <div className="mb-5 flex flex-col gap-1">
        <p className={ui.headingEyebrow}>Question deck</p>
        <h2 className="text-xl font-semibold text-slate-950">Active prompts</h2>
      </div>

      <ol className="space-y-5 text-sm text-slate-700">
        {questions.map((q, i) => {
          if (q.type === 'intro') {
            return (
              <div key={`intro-${i}`} className="mb-3 whitespace-pre-line text-base font-semibold text-slate-900">
                {q.text}
              </div>
            );
          }

          if (q.type === 'subheading') {
            return (
              <div key={`subheading-${i}`} className="mb-2 font-semibold text-slate-900">
                {q.text}
              </div>
            );
          }

          if (q.type === 'fill-in-line') {
            return (
              <li key={`fill-${q.number}`} className={`${ui.muted} p-4`}>
                <div className="mb-2 font-semibold text-slate-900">
                  {q.text.split('____').map((part, j, arr) => (
                    <span key={j}>
                      {part}
                      {j < arr.length - 1 && (
                        <input
                          type="text"
                          className="mx-1 inline-block w-36 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-slate-900"
                          value={answers[q.number]?.[0] || ''}
                          placeholder="-"
                          onChange={e => handleFillInAnswer(q.number, e.target.value)}
                        />
                      )}
                    </span>
                  ))}
                </div>
              </li>
            );
          }

          return (
            <li key={`q-${q.number}`} className={`${ui.muted} p-4`}>
              <div className="mb-3 font-semibold text-slate-900">
                {q.number}. {q.question}
              </div>
              <div className="flex flex-wrap gap-2">
                {q.options?.map(option => (
                  <label
                    key={option}
                    className={`interactive flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 ${
                      answers[q.number]?.includes(option)
                        ? 'border-sky-300 bg-sky-50 text-sky-950'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <input
                      type={q.type === 'multi' ? 'checkbox' : 'radio'}
                      name={`q-${q.number}`}
                      value={option}
                      checked={answers[q.number]?.includes(option) || false}
                      onChange={() => handleSelectionAnswer(q.number, option, q.type === 'multi')}
                      className="accent-sky-600"
                    />
                    <span>{option}</span>
                  </label>
                ))}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
