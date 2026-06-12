import type { ExamModeId } from './learning';

export type QuestionBankSection =
  | 'vocabulary'
  | 'reading'
  | 'listening'
  | 'writing'
  | 'speaking'
  | 'translation'
  | 'cloze'
  | 'new-format'
  | 'quiz';

export type QuestionBankQuestionType =
  | 'multiple_choice'
  | 'fill_blank'
  | 'translation'
  | 'essay'
  | 'short_answer'
  | 'tfng';

export type QuestionBankSource =
  | 'self-built'
  | 'licensed'
  | 'public-domain'
  | 'generated-sample'
  | 'local-import';

export interface QuestionBankQuestion {
  id: string;
  type: QuestionBankQuestionType;
  stem: string;
  options?: Record<string, string>;
  answer?: string | string[];
  explanation?: string;
  skills: string[];
}

export interface QuestionBankItem {
  id: string;
  exam: ExamModeId;
  section: QuestionBankSection;
  title: string;
  source: QuestionBankSource;
  year?: number;
  difficulty: 'foundation' | 'standard' | 'advanced';
  estimatedMinutes: number;
  skills: string[];
  passage?: string;
  transcript?: string;
  prompt?: string;
  resourcePath?: string;
  resourceLabel?: string;
  importNote?: string;
  questions: QuestionBankQuestion[];
  safetyNote: string;
}
