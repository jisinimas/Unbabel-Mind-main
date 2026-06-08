import type { ExamModeId } from '@/types/learning';

export type ResourceArtifactSection = {
  title: string;
  items: string[];
};

export type GeneratedResourceArtifact = {
  id: string;
  title: string;
  modality: string;
  safetyNote: string;
  sections: ResourceArtifactSection[];
  markdown?: string;
};

export type SafetyReviewResult = {
  passed: boolean;
  risks: string[];
  citationsNeeded: string[];
  sanitizedNote: string;
};

export type AgentPipelineResult = {
  mode: ExamModeId;
  generatedBy: 'ai' | 'local' | 'mixed';
  stageNotes: Record<string, string>;
  resources: GeneratedResourceArtifact[];
  safetyReview: SafetyReviewResult;
  generatedAt: string;
};
