import { Save } from 'lucide-react';
import { wordCount } from '@/utils/writing';
import { ui } from '@/utils/uiTheme';

type Props = {
  essay: string;
  setEssay: (text: string) => void;
};

export default function EssayEditor({ essay, setEssay }: Props) {
  return (
    <div className={`${ui.panel} h-[75vh] overflow-y-auto p-5 sm:p-6`}>
      <div className="mb-4 flex items-center justify-between">
        <div>
          <p className={ui.headingEyebrow}>Essay editor</p>
          <h3 className="text-xl font-semibold text-slate-950">Draft board</h3>
        </div>
        <div className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-600">
          <Save className="h-3.5 w-3.5 text-emerald-600" />
          Auto-save on
        </div>
      </div>

      <textarea
        value={essay}
        onChange={e => setEssay(e.target.value)}
        placeholder="Start writing your essay here…"
        className={`${ui.textarea} h-[58vh] resize-none`}
      />

      <div className="mt-3 flex items-center justify-between text-sm text-slate-500">
        <p>Words: {wordCount(essay)}</p>
        <p>Characters: {essay.length}</p>
      </div>
    </div>
  );
}
