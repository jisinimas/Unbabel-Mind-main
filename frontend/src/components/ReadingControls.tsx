import { ArrowLeft, ArrowRight, Send } from 'lucide-react';
import { ui } from '@/utils/uiTheme';

type Props = {
  questionType: number;
  maxQuestionType?: number;
  isSubmitting: boolean;
  onSubmit: () => void;
  onNavigate: (direction: 'back' | 'next') => void;
};

export default function ReadingControls({
  questionType,
  maxQuestionType = 4,
  isSubmitting,
  onSubmit,
  onNavigate
}: Props) {
  return (
    <div className="mt-2 flex w-full flex-wrap items-center justify-center gap-2 lg:justify-end">
      <button type="button" onClick={() => onNavigate('back')} className={ui.btnSecondary}>
        <ArrowLeft className="h-4 w-4" />
        Back
      </button>

      <button type="button" onClick={onSubmit} disabled={isSubmitting} className={ui.btnPrimary}>
        <Send className="h-4 w-4" />
        {isSubmitting ? 'Submitting…' : 'Submit answers'}
      </button>

      <button
        type="button"
        onClick={() => onNavigate('next')}
        disabled={questionType >= maxQuestionType}
        className={ui.btnSecondary}
      >
        Next
        <ArrowRight className="h-4 w-4" />
      </button>
    </div>
  );
}
