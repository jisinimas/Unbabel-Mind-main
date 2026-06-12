import { ui } from '@/utils/uiTheme';

type Props = {
  title: string;
  content: string;
  wordCount: number;
};

export default function WritingPrompt({ title, content, wordCount }: Props) {
  const progress = Math.min((wordCount / 250) * 100, 100);

  return (
    <div className={`${ui.panel} h-[75vh] overflow-y-auto p-5 sm:p-6`}>
      <div className="mb-4 flex flex-col gap-1">
        <p className={ui.headingEyebrow}>Writing prompt</p>
        <h3 className="text-xl font-semibold text-slate-950">{title}</h3>
      </div>

      <div className={`${ui.muted} mb-4 p-4`}>
        <p className="text-sm text-slate-600">Keep the tone examiner-ready while drafting.</p>
        <div className="mt-3 flex items-center justify-between text-xs uppercase tracking-wide text-slate-500">
          <span>Words</span>
          <span className="text-base font-semibold tracking-normal text-slate-900">{wordCount}/250</span>
        </div>
        <div className={`${ui.progressTrack} mt-2`}>
          <div className={ui.progressFill} style={{ width: `${progress}%` }} />
        </div>
      </div>

      <p className="whitespace-pre-wrap text-base leading-relaxed text-slate-700">{content}</p>
    </div>
  );
}
