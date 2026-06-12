export type ExamModeId = 'cet4' | 'cet6' | 'postgrad' | 'ielts' | 'toefl';

export interface LearningDimensions {
  knowledgeBase: number;
  vocabularyDepth: number;
  readingSpeed: number;
  listeningAccuracy: number;
  writingStructure: number;
  speakingFluency: number;
}

export interface LearningTargetSettings {
  score: number;
  sectionScores: Record<string, number>;
  studyDaysPerWeek: number;
  minutesPerDay: number;
  extraPractice: string[];
}

export interface LearningBehaviorSignals {
  studyHabits: string[];
  skillBehaviors: string[];
  feedbackNeeds: string[];
  resourcePreferences: string[];
}

export interface LearningProfile {
  mode: ExamModeId;
  targetScore: string;
  currentLevel: string;
  studyPace: string;
  targetSettings: LearningTargetSettings;
  behaviorSignals: LearningBehaviorSignals;
  motivation: string;
  strengths: string[];
  weaknesses: string[];
  learningPreferences: string[];
  note: string;
  dimensions: LearningDimensions;
  lastUpdated: string;
}

export type PracticeSection =
  | 'reading'
  | 'listening'
  | 'writing'
  | 'translation'
  | 'vocabulary'
  | 'grammar'
  | 'speaking'
  | 'quiz'
  | 'mock';

export interface PracticeRecord {
  id: string;
  examType: ExamModeId;
  section: PracticeSection;
  source: string;
  difficulty?: 'foundation' | 'standard' | 'advanced' | 'mixed';
  baselineAccuracy?: number;
  totalQuestions: number;
  correctCount: number;
  accuracy: number;
  wrongQuestionIds: string[];
  submittedAt: string;
  durationSeconds?: number;
}

export type StudyPlanMode = 'short_sprint' | 'compressed_plan' | 'full_plan';

export interface WeakPriority {
  dimension: string;
  reason: string;
  priority: 'high' | 'medium' | 'low';
}

export interface StudyPlanPhase {
  phase: string;
  dateRange: string;
  goal: string;
  weeklyFocus: string[];
  practiceFrequency: string;
  recommendedResourceTypes: string[];
  checkpoints: string[];
}

export interface SprintAdvice {
  focus: string;
  dailyAction: string;
  avoid: string;
}

export interface StudyPathPlan {
  mode: StudyPlanMode;
  examType: ExamModeId;
  targetScore: string;
  examDate: string;
  daysUntilExam: number;
  generatedBy: 'ai' | 'local';
  adjustedProfile: LearningDimensions;
  adjustmentReason: string[];
  weakPriorities: WeakPriority[];
  studyPlan: StudyPlanPhase[];
  sprintAdvice: SprintAdvice[];
  riskNotes: string[];
  generatedAt: string;
}

export interface ExamTrack {
  id: ExamModeId;
  name: string;
  subtitle: string;
  audience: string;
  goal: string;
  focus: string[];
  challenges: string[];
  accent: string;
  chip: string;
}

export interface AgentStage {
  id: string;
  title: string;
  role: string;
  description: string;
  output: string;
  accent: string;
}

export interface ResourceType {
  id: string;
  title: string;
  description: string;
  badge: string;
  accent: string;
}

export interface LearningPathStep {
  title: string;
  detail: string;
  time: string;
}

export interface TrackBlueprint {
  headline: string;
  summary: string;
  previewTitle: string;
  previewBullets: string[];
  pathTitle: string;
  pathSteps: LearningPathStep[];
  samplePrompt: string;
  resourceLead: string;
}
