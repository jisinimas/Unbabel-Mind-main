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
