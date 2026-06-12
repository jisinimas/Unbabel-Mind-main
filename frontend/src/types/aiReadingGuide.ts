export interface AiReadingQuestion {
  type: string;
  number?: number;
  text?: string;
  question?: string;
  options?: string[];
}

export interface AiReadingPassage {
  passageNumber: number;
  title: string;
  questionRange: [number, number];
  recommendedMinutes: number;
  passageText: string;
  questions: AiReadingQuestion[];
  answers: Record<string, string>;
}

export interface AiReadingGuideDataset {
  metadata: {
    source: string;
    test: number;
    section: string;
    totalQuestions: number;
    sourcePdf: string;
    note: string;
  };
  passages: AiReadingPassage[];
}

export interface AiReadingGuideAnswerFile {
  Cambridge_IELTS_5_Test_1_Reading: Record<
    string,
    {
      answers: Record<string, string>;
    }
  >;
}

export interface AiReadingGuidePassageSummary {
  passageNumber: number;
  title: string;
  questionRange: [number, number];
  recommendedMinutes: number;
  questionCount: number;
  answerCount: number;
  fileAnswerCount: number;
}

export interface AiReadingGuideAlignment {
  isAligned: boolean;
  questionCount: number;
  answerFileCount: number;
  embeddedAnswerCount: number;
  firstQuestion: number;
  lastQuestion: number;
  issues: string[];
  passageSummaries: AiReadingGuidePassageSummary[];
}

export interface AiReadingGuideQuestionResult {
  number: string;
  userAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
  unanswered: boolean;
}

export interface AiReadingGuideScore {
  score: number;
  total: number;
  results: Record<string, AiReadingGuideQuestionResult>;
}

export interface ReadingPassageKnowledgeEntry {
  passageNumber: number;
  title: string;
  paragraphMap: Array<{
    label: string;
    summary: string;
    keywords: string[];
  }>;
  questionTypeTips: Record<string, string>;
  locatorIndex: Array<{
    questionNumbers: number[];
    anchorPhrases: string[];
    logic: string;
  }>;
  commonTraps: string[];
}

export interface ReadingPassageKnowledgeFile {
  source: string;
  test: number;
  passages: ReadingPassageKnowledgeEntry[];
}

export interface ReadingQuestionExplanation {
  passageNumber: number;
  questionType: string;
  correctAnswer: string;
  evidenceQuote: string;
  explanation: string;
  locatorKeywords: string[];
  strategy: string;
}

export type ReadingQuestionExplanationBank = Record<string, ReadingQuestionExplanation>;
