import type { ExamModeId, PracticeSection } from '@/types/learning';

export type PersonalizedPracticeDifficulty = 'easy' | 'medium' | 'hard' | 'mixed';

export type PersonalizedPracticeQuestionType =
  | 'single_choice'
  | 'multiple_choice'
  | 'fill_blank'
  | 'short_answer'
  | 'rewrite'
  | 'translation';

export type PersonalizedPracticeDimension = 'vocabulary' | 'grammar' | 'reading' | 'listening' | 'writing' | 'strategy';

export type PersonalizedPracticeSection = PracticeSection | 'translation' | 'speaking';

export type PersonalizedReadingPracticeMode = 'snippet' | 'full';

export type PersonalizedPracticeOption = {
  id: string;
  text: string;
};

export type PersonalizedPracticeQuestion = {
  id: string;
  section: PersonalizedPracticeSection;
  dimension: PersonalizedPracticeDimension;
  difficulty: Exclude<PersonalizedPracticeDifficulty, 'mixed'>;
  questionType: PersonalizedPracticeQuestionType;
  stem: string;
  context?: string;
  contextTranslation?: string;
  stemTranslation?: string;
  optionTranslations?: PersonalizedPracticeOption[];
  evidenceQuote?: string;
  sourceFile?: string;
  options?: PersonalizedPracticeOption[];
  answer: string | string[];
  explanation: string;
  estimatedMinutes: number;
};

export type PersonalizedPracticeSet = {
  title: string;
  examType: ExamModeId;
  minutesBudget: number;
  difficulty: PersonalizedPracticeDifficulty;
  focusDimensions: PersonalizedPracticeDimension[];
  questions: PersonalizedPracticeQuestion[];
  coachNote: string;
  generatedBy: 'ai' | 'local';
  fallbackReason?: string;
};

export type PersonalizedPracticeAnswers = Record<string, string | string[]>;

export type PersonalizedPracticeResult = {
  totalQuestions: number;
  correctCount: number;
  wrongQuestionIds: string[];
  submittedAt: string;
  durationSeconds: number;
};
