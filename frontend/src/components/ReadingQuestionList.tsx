import { Question, Answers, Highlight } from '@/types/reading';
import { handleSelection, handleFillIn } from '@/utils/reading';
import { createContextMenu, getTextPosition } from '@/utils/contextMenu';
import { ui } from '@/utils/uiTheme';

type Props = {
  questions: Question[];
  answers: Answers;
  setAnswers: (a: Answers) => void;
  highlights: Highlight[];
  setHighlights: (h: Highlight[] | ((prev: Highlight[]) => Highlight[])) => void;
  className?: string;
};

export default function QuestionList({
  questions,
  answers,
  setAnswers,
  highlights,
  setHighlights,
  className = ''
}: Props) {
  const handleSelectionAnswer = (questionNumber: number, option: string, isMulti: boolean) =>
    setAnswers(handleSelection(questionNumber, option, isMulti, answers));

  const handleFillInAnswer = (questionNumber: number, value: string) =>
    setAnswers(handleFillIn(questionNumber, value, answers));

  const renderHighlightedText = (text: string, questionHighlights: Highlight[], textId: string) => {
    let lastIndex = 0;
    const sortedHighlights = questionHighlights
      .filter(hl => hl.textId === textId)
      .sort((a, b) => a.start - b.start);

    const result: React.ReactElement[] = [];

    sortedHighlights.forEach((highlight, i) => {
      if (highlight.start > lastIndex) {
        result.push(<span key={`text-${i}`}>{text.slice(lastIndex, highlight.start)}</span>);
      }
      result.push(
        <span key={`highlight-${i}`} className={ui.highlight}>
          {text.slice(highlight.start, highlight.end)}
        </span>
      );
      lastIndex = highlight.end;
    });

    if (lastIndex < text.length) {
      result.push(<span key="text-last">{text.slice(lastIndex)}</span>);
    }

    return result;
  };

  const handleContextMenu = (e: React.MouseEvent, text: string, textId: string) => {
    const selection = window.getSelection();
    if (!selection || selection.toString().trim() === '') return;

    const selectedText = selection.toString().trim();
    const target = e.currentTarget as HTMLElement;
    const position = getTextPosition(target, selection);
    if (!position) return;

    const { start, end } = position;

    createContextMenu(
      e,
      selectedText,
      start,
      end,
      () => setHighlights(prev => [...prev, { text: selectedText, start, end, textId }]),
      () => setHighlights(prev => prev.filter(h => !(h.textId === textId && start <= h.end && end >= h.start)))
    );
  };

  return (
    <div className={`${ui.panel} h-[75vh] overflow-y-auto p-5 sm:p-6 ${className}`}>
      <div className="mb-5 flex flex-col gap-1">
        <p className={ui.headingEyebrow}>Question deck</p>
        <h2 className="text-xl font-semibold text-slate-950">Answer queue</h2>
      </div>

      <ol className="space-y-5 text-sm text-slate-700">
        {questions.map((q, i) => {
          if (q.type === 'intro') {
            return (
              <div
                key={`intro-${i}`}
                className="mb-3 whitespace-pre-line text-base font-semibold text-slate-900"
                onContextMenu={e => handleContextMenu(e, q.text, `intro-${i}`)}
              >
                {renderHighlightedText(q.text, highlights, `intro-${i}`)}
              </div>
            );
          }

          if (q.type === 'subheading') {
            return (
              <div
                key={`subheading-${i}`}
                className="mb-2 font-semibold text-slate-900"
                onContextMenu={e => handleContextMenu(e, q.text, `subheading-${i}`)}
              >
                {renderHighlightedText(q.text, highlights, `subheading-${i}`)}
              </div>
            );
          }

          if (q.type === 'fill-in-line') {
            return (
              <li key={`fill-${q.number}`}>
                <div className="mb-2">
                  {q.text.split('____').map((part, j, arr) => (
                    <span key={j} onContextMenu={e => handleContextMenu(e, part, `fill-${q.number}-${j}`)}>
                      {renderHighlightedText(part, highlights, `fill-${q.number}-${j}`)}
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
            <li key={`q-${q.number}`}>
              <div className="mb-2 text-slate-800">
                {q.number}.{' '}
                <span onContextMenu={e => handleContextMenu(e, q.question, `q-${q.number}`)}>
                  {renderHighlightedText(q.question, highlights, `q-${q.number}`)}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {q.options.map((option, j) => (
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
                    <span onContextMenu={e => handleContextMenu(e, option, `o-${q.number}-${j}`)}>
                      {renderHighlightedText(option, highlights, `o-${q.number}-${j}`)}
                    </span>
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
