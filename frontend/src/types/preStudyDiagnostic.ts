import type { ExamModeId } from './learning';

export type DiagnosticDimension =
  | 'vocabulary'
  | 'grammar'
  | 'reading'
  | 'listening'
  | 'writing'
  | 'strategy';

export type DiagnosticModule =
  | 'vocabulary'
  | 'reading'
  | 'listening'
  | 'writing'
  | 'speaking'
  | 'translation'
  | 'quiz';

export type DiagnosticChoices = Record<string, string[]>;
export type PostgradEnglishTrack = 'english1' | 'english2';

export interface DiagnosticOption {
  id: string;
  label: string;
  labelEn: string;
  detail: string;
  detailEn: string;
  scores: Partial<Record<DiagnosticDimension, number>>;
  modules?: DiagnosticModule[];
}

export interface DiagnosticQuestion {
  id: string;
  dimension: DiagnosticDimension;
  title: string;
  titleEn: string;
  prompt: string;
  promptEn: string;
  multi?: boolean;
  hiddenFor?: ExamModeId[];
  options: DiagnosticOption[];
}

export interface DiagnosticChoiceSummary {
  questionId: string;
  dimension: DiagnosticDimension;
  selectedOptions: Array<{
    optionId: string;
    meaning: string;
    modules?: DiagnosticModule[];
  }>;
}

export interface PreStudyDiagnosticResult {
  examType: ExamModeId;
  postgradTrack?: PostgradEnglishTrack;
  targetScore: string;
  dimensions: Record<DiagnosticDimension, number>;
  strengths: string[];
  weaknesses: string[];
  recommendedModules: DiagnosticModule[];
  studyPace: string;
  riskNotes: string[];
  conservative: boolean;
  generatedBy: 'ai' | 'local';
  updatedAt: string;
}

export interface StoredPreStudyDiagnostic {
  choices: DiagnosticChoices;
  result: PreStudyDiagnosticResult | null;
}
