import { Highlight } from '@/types/reading';
import { ui } from '@/utils/uiTheme';

type Props = {
  title: string;
  content: string;
  highlights: Highlight[];
  onContextMenu: (e: React.MouseEvent) => void;
  className?: string;
};

export default function ReadingPassage({ title, content, highlights, onContextMenu, className = '' }: Props) {
  const renderHighlightedText = (passageContent: string, passageHighlights: Highlight[]) => {
    let lastIndex = 0;
    const sortedHighlights = passageHighlights
      .filter(hl => hl.textId === 'passage')
      .sort((a, b) => a.start - b.start);

    const result: React.ReactElement[] = [];

    sortedHighlights.forEach((highlight, i) => {
      if (highlight.start > lastIndex) {
        result.push(<span key={`text-${i}`}>{passageContent.slice(lastIndex, highlight.start)}</span>);
      }
      result.push(
        <span key={`highlight-${i}`} className={ui.highlight}>
          {passageContent.slice(highlight.start, highlight.end)}
        </span>
      );
      lastIndex = highlight.end;
    });

    if (lastIndex < passageContent.length) {
      result.push(<span key="text-last">{passageContent.slice(lastIndex)}</span>);
    }

    return result;
  };

  return (
    <div className={`${ui.panel} h-[75vh] overflow-y-auto p-5 sm:p-6 ${className}`}>
      <div className="mb-4 flex flex-col gap-1">
        <p className={ui.headingEyebrow}>Reading passage</p>
        <h3 className="text-xl font-semibold text-slate-950">{title}</h3>
      </div>
      <p className="passage-content whitespace-pre-wrap text-base leading-relaxed text-slate-700" onContextMenu={onContextMenu}>
        {renderHighlightedText(content, highlights)}
      </p>
    </div>
  );
}
