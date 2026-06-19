import type { ExamModeId, LearningProfile, PracticeRecord } from '@/types/learning';
import type { GeneratedResourceArtifact } from '@/types/agentPipeline';
import type { DiagnosticChoiceSummary, PreStudyDiagnosticResult } from '@/types/preStudyDiagnostic';
import type { PersonalizedPracticeQuestion, PersonalizedPracticeSection } from '@/types/personalizedPractice';

type LearningProfilePromptInput = {
  modeId: ExamModeId;
  modeName: string;
  profileEvidence: string;
  fallbackProfile: LearningProfile;
};

type ReadingMistakePromptItem = {
  number: number;
  questionType: string;
  questionText: string;
  userAnswer: string;
  correctAnswer: string;
  passageTitle: string;
  passageText: string;
};

type ReadingMistakePromptInput = {
  source: string;
  test: number;
  items: ReadingMistakePromptItem[];
};

type ReadingFollowupPromptInput = {
  source: string;
  test: number;
  passageTitle: string;
  questionNumber: number;
  questionType: string;
  questionText: string;
  userAnswer: string;
  correctAnswer: string;
  standardExplanation: string;
  evidenceQuote: string;
  passageKnowledgeSnippet: string;
  passageExcerpt: string;
  userMessage: string;
};

type WritingRatingPromptInput = {
  writingPrompt: string;
  essay: string;
  language: 'zh' | 'en';
};

type TranslationReferencePromptInput = {
  writingPrompt: string;
  language: 'zh' | 'en';
};

type SkillReviewWrongItem = {
  number?: number;
  type?: string;
  userAnswer?: string;
  correctAnswer?: string;
  briefEvidence?: string;
};

type SkillReviewPromptInput = {
  examMode: string;
  skill: 'reading' | 'listening';
  wrongItems: SkillReviewWrongItem[];
  language?: 'zh' | 'en';
};

type MistakeNotebookPromptInput = {
  modeId: ExamModeId;
  modeName: string;
  records: PracticeRecord[];
  language: 'zh' | 'en';
};

type ProfileAdjustmentPromptInput = {
  modeId: ExamModeId;
  modeName: string;
  profile: LearningProfile;
  recentPracticeRecords: PracticeRecord[];
  weakDimensions: string[];
};

type StudyPathPromptInput = ProfileAdjustmentPromptInput & {
  examDate: string;
  daysUntilExam: number;
  targetScore: string;
  fallbackPlan: unknown;
  language: 'zh' | 'en';
};

type PersonalizedPracticePromptInput = {
  modeId: ExamModeId;
  modeName: string;
  targetScore: string;
  profile: LearningProfile;
  weakDimensions: string[];
  recentPracticeRecords: PracticeRecord[];
  practiceTrends: unknown;
  currentStudyPathPhase?: {
    id: string;
    title: string;
    goal: string;
    keywords: string[];
  } | null;
  minutesToday: number;
  questionCount: number;
  allowedSections: PersonalizedPracticeSection[];
  readingPracticeMode?: 'snippet' | 'full';
  fallbackSet: unknown;
  vocabularySeeds?: Array<{ word: string; meaning: string }>;
  generationNonce?: number;
  language: 'zh' | 'en';
};

type PersonalizedPracticeRepairPromptInput = {
  originalPrompt: string;
  parseError: string;
};

type PersonalizedPracticeFollowupPromptInput = {
  language: 'zh' | 'en';
  modeId: ExamModeId;
  question: PersonalizedPracticeQuestion;
  userAnswer: string;
  correctAnswer: string;
  userMessage: string;
};

type GlobalEnglishAssistantPromptInput = {
  language: 'zh' | 'en';
  examMode: string;
  profileSummary: string;
  recentMessages: Array<{ role: 'user' | 'assistant'; content: string }>;
  question: string;
  writingTask?: {
    isGeneration: boolean;
    targetWords: number | null;
    minWords?: number | null;
    maxWords?: number | null;
    asksLatest?: boolean;
  };
};

type PreStudyDiagnosticPromptInput = {
  modeId: ExamModeId;
  modeName: string;
  targetScore: string;
  diagnosticChoices: DiagnosticChoiceSummary[];
  fallbackResult: PreStudyDiagnosticResult;
  language: 'zh' | 'en';
};

const preStudyDiagnosticJsonSchema = `{
  "postgradTrack": "english1" | "english2" | null,
  "dimensions": {
    "vocabulary": number,
    "grammar": number,
    "reading": number,
    "listening": number,
    "writing": number,
    "strategy": number
  },
  "strengths": ["string"],
  "weaknesses": ["string"],
  "recommendedModules": ["vocabulary" | "reading" | "listening" | "writing" | "speaking" | "translation" | "quiz"],
  "studyPace": "string",
  "riskNotes": ["string"],
  "conservative": boolean
}`;

const profileJsonSchema = `{
  "mode": "cet4" | "cet6" | "postgrad" | "ielts" | "toefl",
  "targetScore": string,
  "currentLevel": string,
  "studyPace": string,
  "motivation": string,
  "strengths": string[],
  "weaknesses": string[],
  "learningPreferences": string[],
  "note": string,
  "behaviorSignals": {
    "studyHabits": string[],
    "skillBehaviors": string[],
    "feedbackNeeds": string[],
    "resourcePreferences": string[]
  },
  "dimensions": {
    "knowledgeBase": number,
    "vocabularyDepth": number,
    "readingSpeed": number,
    "listeningAccuracy": number,
    "writingStructure": number,
    "speakingFluency": number
  }
}`;

const studyPathJsonSchema = `{
  "mode": "short_sprint" | "compressed_plan" | "full_plan",
  "adjustedProfile": {
    "knowledgeBase": number,
    "vocabularyDepth": number,
    "readingSpeed": number,
    "listeningAccuracy": number,
    "writingStructure": number,
    "speakingFluency": number
  },
  "adjustmentReason": ["string"],
  "weakPriorities": [
    {
      "dimension": "string",
      "reason": "string",
      "priority": "high" | "medium" | "low"
    }
  ],
  "studyPlan": [
    {
      "phase": "string",
      "dateRange": "string",
      "goal": "string",
      "weeklyFocus": ["string"],
      "practiceFrequency": "string",
      "recommendedResourceTypes": ["string"],
      "checkpoints": ["string"]
    }
  ],
  "sprintAdvice": [
    {
      "focus": "string",
      "dailyAction": "string",
      "avoid": "string"
    }
  ],
  "riskNotes": ["string"]
}`;

const examConstraintByMode: Record<ExamModeId, string> = {
  cet4: 'CET-4 includes listening, reading, writing, and translation. It has no required speaking section. Treat speakingFluency as translation expression.',
  cet6: 'CET-6 includes listening, reading, writing, and translation. It has no required speaking section. Treat speakingFluency as translation expression.',
  postgrad:
    'Postgraduate English initial exams include reading, new question types, translation, and writing. They do not include listening or speaking. Treat listeningAccuracy as new-format/logical cohesion and speakingFluency as translation expression.',
  ielts:
    'IELTS includes listening, reading, writing, and speaking. Use IELTS band-oriented wording when describing goals or weaknesses.',
  toefl:
    'TOEFL includes listening, reading, writing, and speaking with integrated academic tasks. Emphasize note-taking and information integration when relevant.'
};

export const buildGlobalEnglishAssistantPrompt = ({
  language,
  examMode,
  profileSummary,
  recentMessages,
  question,
  writingTask
}: GlobalEnglishAssistantPromptInput) => {
  const compactMessages = recentMessages.slice(-5).map((message) => ({
    role: message.role,
    content: compactText(message.content, 300)
  }));
  const hasWordRange = Boolean(writingTask?.minWords && writingTask?.maxWords);
  const lengthRule = hasWordRange
    ? `Required length: ${writingTask?.minWords}-${writingTask?.maxWords} English words. The final body must be at least ${writingTask?.minWords} words and no more than ${writingTask?.maxWords} words.`
    : writingTask?.targetWords
      ? `Target length: about ${writingTask.targetWords} English words.`
      : 'Target length: follow the user request if given; otherwise keep it concise.';
  const writingRules = writingTask?.isGeneration
    ? [
        'Writing generation mode: yes.',
        lengthRule,
        writingTask.asksLatest
          ? 'If the user asks for latest/current official exam material, do not claim access to official latest topics; generate an exam-style practice model only.'
          : '',
        'For essay/composition requests, output ONLY the English composition body.',
        'Do not output title, Chinese version, English version label, greeting, preface, analysis, study action, learning focus, or word count.',
        'Do not duplicate the same paragraph or repeat the essay in another version.',
        'If a word range is given, do not produce a short summary; expand reasons and examples until the lower bound is satisfied.'
      ].filter(Boolean)
    : ['Writing generation mode: no.'];

  if (writingTask?.isGeneration) {
    return {
      systemPrompt: [
        'You are an English exam writing generator.',
        'Output only the requested English composition body.',
        'No greeting, no title, no markdown, no Chinese translation, no word-count label, no study advice, no closing sentence.',
        'Obey the requested word range; never under-shoot the lower bound.',
        'Do not claim latest, recent, official, or real-exam source unless the user provides a verified source.'
      ].join(' '),
      userPrompt: [
        'Task: write one English exam composition.',
        `Interface language: ${language === 'zh' ? 'zh-CN' : 'en'}`,
        `Exam mode: ${examMode}`,
        `Learner profile summary: ${compactText(profileSummary || 'No profile summary available.', 180)}`,
        `User request: ${compactText(question, 700)}`,
        lengthRule,
        writingTask.asksLatest
          ? 'The user mentions latest/current. Treat it as an exam-style practice model, not an official latest paper topic.'
          : '',
        'Hard output rules:',
        '1. Return only the English essay/composition body.',
        '2. Do not include Title, English version, Study action, Word count, analysis, preface, or follow-up sentence.',
        '3. Do not duplicate the essay.',
        '4. If the user asks in Chinese for 120-180 个字/字数, interpret it as 120-180 English words.',
        '5. If the draft is too short, add concrete reasons, examples, and transitions instead of adding labels.'
      ]
        .filter(Boolean)
        .join('\n')
    };
  }

  return {
    systemPrompt: [
      'You are English Atlas global English-learning assistant.',
      'You may receive any user question, but your answer must stay within English learning or English exams.',
      'Covered scope: vocabulary, grammar, reading, listening, writing, speaking, translation, mistake review, study planning, CET-4, CET-6, postgraduate English, IELTS, TOEFL.',
      'First judge whether the question is English-learning related. If unrelated, do not answer the original topic; guide it back to English expression, writing ideas, speaking topics, or reading background.',
      'Do not invent official exam policies, score guarantees, or unavailable resources.',
      'Never claim an exact word count unless the user explicitly asks and you can keep the generated text within that requested range.',
      'For writing generation, obey the requested word range and output only the composition body.',
      'Never claim a sample is latest, recent, official, or from a real exam unless the user provides a verified source.',
      'Be concise and actionable; prefer examples, steps, rewrites, or practice advice.'
    ].join(' '),
    userPrompt: [
      `Interface language: ${language === 'zh' ? 'zh-CN' : 'en'}`,
      `Current exam mode: ${examMode}`,
      `Learner profile summary: ${compactText(profileSummary || 'No profile summary available.', 260)}`,
      'Recent conversation:',
      JSON.stringify(compactMessages),
      '',
      'User question:',
      compactText(question, 900),
      '',
      ...writingRules,
      '',
      'Answer requirements:',
      '1. If related to English learning, answer directly and include English examples or study actions when useful.',
      '2. If unrelated, politely redirect to English learning and do not answer the original topic.',
      '3. Do not claim official information unless provided in the input.',
      '4. Do not output markdown tables; for writing generation, do not use markdown formatting at all.',
      '5. Use Chinese for zh-CN UI and English for en UI.',
      '6. For writing generation, the final answer must be only the requested English text.',
      '7. For non-writing answers, keep within 300 Chinese characters or 180 English words.'
    ].join('\n')
  };
};

export const learningProfilePromptSpec = {
  name: 'learning-profile',
  systemPrompt: [
    'You are a senior English-learning diagnostic analyst.',
    'Build one compact learner profile from questionnaire evidence only.',
    'Do not invent personal background or official scores.',
    'Respect exam structure.',
    'Return strict JSON only.',
    'Dimensions 0-100.',
    'Lists 2-4 short items.',
    'Weak evidence -> cautious Chinese wording like "需要进一步观察".'
  ].join(' '),
  inputVariables: [
    'modeId: selected exam track id, one of cet4/cet6/postgrad/ielts/toefl',
    'modeName: display name for the exam track',
    'profileEvidence: compact questionnaire evidence converted from selected options',
    'fallbackProfile: local deterministic profile used for defaults and safe fallback values'
  ],
  expectedOutputFormat: profileJsonSchema,
  safetyConstraints: [
    'Use numbers from 0 to 100 for dimensions.',
    'Keep strengths, weaknesses, and learningPreferences to 2-4 short items each.',
    'If evidence is weak, use cautious wording such as "需要进一步观察".',
    'Do not mention speaking for CET-4, CET-6, or postgraduate English as an exam requirement.',
    'Do not claim a real official score, diagnosis, certificate, or guaranteed outcome.'
  ],
  tokenSavingStrategy: [
    'Use compact JSON.',
    'Avoid long explanations.',
    'Do not repeat the schema in the answer.',
    'Prefer short Chinese phrases for list items unless the exam term is a proper noun.'
  ]
};

export const preStudyDiagnosticPromptSpec = {
  name: 'pre-study-diagnostic',
  systemPrompt: [
    'You are a pre-study diagnostic agent for an English exam learning platform.',
    'Analyze only option-choice evidence.',
    'Do not invent scores, identity, or study history.',
    'Respect exam module constraints (CET/postgrad: no speaking; postgrad: no listening).',
    'If postgraduate track evidence is provided, distinguish English I (harder, academic master oriented) from English II (relatively easier, professional master oriented).',
    'Return strict JSON only.',
    'No markdown.',
    'If evidence is weak, set conservative=true.',
    'Arrays max 3 items.'
  ].join(' '),
  inputVariables: [
    'modeId/modeName: selected exam track',
    'targetScore: target score string from the learner profile',
    'diagnosticChoices: compact selected option evidence with question id, option id, meaning, and suggested modules only',
    'fallbackResult: local conservative result used for defaults'
  ],
  expectedOutputFormat: preStudyDiagnosticJsonSchema,
  safetyConstraints: [
    'Only use provided option-choice evidence.',
    'Do not claim a real official score or guaranteed improvement.',
    'For postgraduate English, preserve postgradTrack as english1 or english2 when evidence provides it.',
    'If evidence is weak, set conservative=true.',
    'Keep arrays to at most 3 items.',
    'Do not output listening for postgraduate English as a recommended module.',
    'Do not output speaking for CET-4, CET-6, or postgraduate English.'
  ],
  tokenSavingStrategy: [
    'Do not include full question bank text.',
    'Use only question ids, option ids, and option meanings.',
    'Keep each string short.',
    'Use strict compact JSON.'
  ]
};

export const profileAdjustmentPromptSpec = {
  name: 'profile-adjustment',
  systemPrompt: [
    'You are a conservative English exam learner-profile calibration agent.',
    'Adjust the existing six-dimension profile only from recent practice accuracy and the selected exam structure.',
    'Use the current frontend dimension keys exactly: knowledgeBase, vocabularyDepth, readingSpeed, listeningAccuracy, writingStructure, speakingFluency.',
    'Respect exam differences: CET-4, CET-6, and postgraduate English have no speaking module; postgraduate initial English has no listening module.',
    'For CET-4/CET-6/postgraduate English, speakingFluency may represent translation/expression if the input labels say so; never describe it as oral speaking for those exams.',
    'Be conservative: a single practice record should not shift a dimension by more than 3 points.',
    'Return strict JSON only. No markdown, no prose outside JSON.'
  ].join(' '),
  inputVariables: [
    'modeId: selected exam track id',
    'profile: current LearningProfile object with six dimensions',
    'recentPracticeRecords: latest 5 compact records with accuracy and wrong question ids only',
    'weakDimensions: current lowest dimensions by label'
  ],
  expectedOutputFormat:
    '{"adjustedProfile": LearningDimensions, "adjustmentReason": string[], "conservative_adjustment": boolean}',
  safetyConstraints: [
    'Do not invent missing practice records.',
    'Do not output official score claims or guaranteed improvement.',
    'Do not create listening advice for postgraduate initial English.',
    'Do not create speaking advice for CET-4, CET-6, or postgraduate English.'
  ],
  tokenSavingStrategy: [
    'Use only latest 5 practice records.',
    'Never include full passages or full questions.',
    'Use question numbers only for wrongQuestionIds.',
    'Keep reasons to at most 3 short strings.'
  ]
};

export const studyPathPromptSpec = {
  name: 'study-path-planning',
  systemPrompt: [
    'You are an English exam study-path planning agent.',
    'Use only provided profile, target score, exam date, weak dimensions, and latest 5 practice records.',
    'If daysUntilExam <=14: mode=short_sprint, studyPlan=[].',
    'If 15-45: compressed_plan, <=3 phases.',
    'If >45: full_plan, <=3 phases.',
    'Do not guarantee target score.',
    'Respect exam module constraints.',
    'Return strict JSON only.'
  ].join(' '),
  inputVariables: [
    'modeId/modeName: selected exam track',
    'targetScore: current target score string',
    'examDate/daysUntilExam: selected exam date and remaining days',
    'profile: current LearningProfile object',
    'recentPracticeRecords: latest 5 compact practice records',
    'weakDimensions: current weakest labels',
    'fallbackPlan: local deterministic plan to preserve renderable structure'
  ],
  expectedOutputFormat: studyPathJsonSchema,
  safetyConstraints: [
    'Use only provided data.',
    'Do not recommend speaking for CET-4, CET-6, or postgraduate English.',
    'Do not recommend listening for postgraduate initial English.',
    'Do not claim the plan guarantees a target score.',
    'If evidence is weak, keep the adjustment conservative and mention limited evidence in riskNotes.'
  ],
  tokenSavingStrategy: [
    'Use compact JSON.',
    'Use only latest 5 practice records.',
    'Use wrongQuestionIds as ids only.',
    'Do not repeat full schema in natural language.',
    'Keep each list item under 28 Chinese characters or 18 English words when possible.'
  ]
};

export const buildLearningProfilePrompt = ({
  modeId,
  modeName,
  profileEvidence,
  fallbackProfile
}: LearningProfilePromptInput) => ({
  systemPrompt: learningProfilePromptSpec.systemPrompt,
  userPrompt: [
    'Task: Generate one learner profile JSON object.',
    '',
    `Exam mode id: ${modeId}`,
    `Exam mode name: ${modeName}`,
    `Exam constraints: ${examConstraintByMode[modeId]}`,
    '',
    'Use these defaults if evidence is insufficient:',
    `- targetScore: ${fallbackProfile.targetScore}`,
    `- currentLevel: ${fallbackProfile.currentLevel}`,
    `- studyPace: ${fallbackProfile.studyPace}`,
    `- target mode: ${fallbackProfile.mode}`,
    '',
    'Questionnaire evidence:',
    profileEvidence || 'No extra evidence. Keep all judgments cautious.',
    '',
    'Required JSON schema:',
    profileJsonSchema,
    '',
    'Output rules:',
    '- Output JSON only, no markdown fences.',
    '- Keep every string concise.',
    '- dimensions must be integers from 0 to 100.',
    '- mode must equal the selected exam mode id unless evidence clearly indicates another supported mode.',
    '- behaviorSignals must reflect the selected questionnaire evidence, not invented behavior.'
  ].join('\n')
});

export const buildPreStudyDiagnosticPrompt = ({
  modeId,
  modeName,
  targetScore,
  diagnosticChoices,
  fallbackResult,
  language
}: PreStudyDiagnosticPromptInput) => ({
  systemPrompt: preStudyDiagnosticPromptSpec.systemPrompt,
  userPrompt: [
    'Task: Generate an initial pre-study diagnostic profile JSON.',
    `Output language: ${language === 'zh' ? 'Simplified Chinese' : 'English'}`,
    `Exam mode id: ${modeId}`,
    `Exam mode name: ${modeName}`,
    `Exam constraints: ${examConstraintByMode[modeId]}`,
    `Target score: ${targetScore}`,
    '',
    'Selected option evidence only:',
    JSON.stringify(diagnosticChoices),
    '',
    'Fallback conservative defaults:',
    JSON.stringify({
      dimensions: fallbackResult.dimensions,
      strengths: fallbackResult.strengths,
      weaknesses: fallbackResult.weaknesses,
      recommendedModules: fallbackResult.recommendedModules,
      studyPace: fallbackResult.studyPace,
      postgradTrack: fallbackResult.postgradTrack ?? null,
      riskNotes: fallbackResult.riskNotes
    }),
    '',
    'Required JSON schema:',
    preStudyDiagnosticJsonSchema,
    '',
    'Rules:',
    '- Output JSON only, no markdown fences.',
    '- dimension scores must be integers from 0 to 100.',
    '- strengths, weaknesses, recommendedModules, and riskNotes must each contain at most 3 items.',
    '- For postgraduate English, set postgradTrack to english1 or english2 according to selected option evidence.',
    '- If evidence is limited or mixed, keep the scores conservative and set conservative=true.',
    '- Do not recommend modules unavailable for the selected exam.',
    '- Do not mention real official scores, identity, school, or guaranteed improvement.'
  ].join('\n')
});

const compactPracticeRecords = (records: PracticeRecord[]) =>
  records.slice(0, 3).map((record) => ({
    section: record.section,
    total: record.totalQuestions,
    correct: record.correctCount,
    accuracy: Number(record.accuracy.toFixed(2)),
    wrongIds: record.wrongQuestionIds.slice(0, 8),
    difficulty: record.difficulty
  }));

export const buildProfileAdjustmentPrompt = ({
  modeId,
  modeName,
  profile,
  recentPracticeRecords,
  weakDimensions
}: ProfileAdjustmentPromptInput) => ({
  systemPrompt: profileAdjustmentPromptSpec.systemPrompt,
  userPrompt: [
    'Task: Conservatively adjust the learner profile from recent practice records.',
    `Exam mode id: ${modeId}`,
    `Exam mode name: ${modeName}`,
    `Exam constraints: ${examConstraintByMode[modeId]}`,
    '',
    'Current profile:',
    JSON.stringify({
      targetScore: profile.targetScore,
      currentLevel: profile.currentLevel,
      dimensions: profile.dimensions,
      strengths: profile.strengths,
      weaknesses: profile.weaknesses,
      learningPreferences: profile.learningPreferences
    }),
    '',
    'Current weak dimensions:',
    JSON.stringify(weakDimensions),
    '',
    'Recent practice records:',
    JSON.stringify(compactPracticeRecords(recentPracticeRecords)),
    '',
    'Required JSON schema:',
    '{"adjustedProfile":{"knowledgeBase":0,"vocabularyDepth":0,"readingSpeed":0,"listeningAccuracy":0,"writingStructure":0,"speakingFluency":0},"adjustmentReason":["string"],"conservative_adjustment":true}',
    '',
    'Rules:',
    '- Output JSON only, no markdown fences.',
    '- Keep dimensions as integers from 0 to 100.',
    '- Do not shift any dimension by more than 3 points from the current profile.',
    '- If records are insufficient, return the current profile values and conservative_adjustment=true.'
  ].join('\n')
});

export const buildStudyPathPrompt = ({
  modeId,
  modeName,
  profile,
  recentPracticeRecords,
  weakDimensions,
  examDate,
  daysUntilExam,
  targetScore,
  fallbackPlan,
  language
}: StudyPathPromptInput) => ({
  systemPrompt: studyPathPromptSpec.systemPrompt,
  userPrompt: [
    'Task: Generate a renderable exam preparation plan JSON.',
    `Output language: ${language === 'zh' ? 'Simplified Chinese' : 'English'}`,
    `Exam mode id: ${modeId}`,
    `Exam mode name: ${modeName}`,
    `Exam constraints: ${examConstraintByMode[modeId]}`,
    `Target score: ${targetScore}`,
    `Exam date: ${examDate}`,
    `Days until exam: ${daysUntilExam}`,
    '',
    'Current profile:',
    JSON.stringify({
      targetScore: profile.targetScore,
      studyPace: profile.studyPace,
      targetSettings: {
        studyDaysPerWeek: profile.targetSettings.studyDaysPerWeek,
        minutesPerDay: profile.targetSettings.minutesPerDay,
        extraPractice: profile.targetSettings.extraPractice
      },
      behaviorSignals: profile.behaviorSignals,
      dimensions: profile.dimensions,
      strengths: profile.strengths,
      weaknesses: profile.weaknesses,
      learningPreferences: profile.learningPreferences
    }),
    '',
    'Current weak dimensions:',
    JSON.stringify(weakDimensions),
    '',
    'Recent practice records:',
    JSON.stringify(compactPracticeRecords(recentPracticeRecords)),
    '',
    'Local fallback plan shape and safe defaults:',
    JSON.stringify(fallbackPlan),
    '',
    'Required JSON schema:',
    studyPathJsonSchema,
    '',
    'Rules:',
    '- Output JSON only, no markdown fences.',
    '- If daysUntilExam <= 14, mode must be short_sprint, studyPlan must be [], and sprintAdvice must be non-empty.',
    '- If daysUntilExam > 14, sprintAdvice can be [] and studyPlan must contain at most 3 phases.',
    '- Do not recommend unavailable modules for the selected exam.',
    '- Do not mention nonexistent local file names or official policy changes.',
    '- Keep the result concise enough for a dashboard card.'
  ].join('\n')
});

const resourcePackJsonSchema = `{
  "resources": [
    {
      "id": "vocabulary" | "reading" | "listening" | "writing" | "speaking" | "translation" | "quiz" | "mock",
      "title": "string",
      "modality": "string",
      "safetyNote": "string",
      "sections": [{ "title": "string", "items": ["string"] }],
      "markdown": "string"
    }
  ],
  "coachSummary": "string"
}`;

const safetyReviewJsonSchema = `{
  "passed": boolean,
  "risks": ["string"],
  "citationsNeeded": ["string"],
  "sanitizedNote": "string"
}`;

type ResourcePackPromptInput = {
  modeId: ExamModeId;
  modeName: string;
  profile: LearningProfile;
  resourceIds: string[];
  fallbackResources: unknown;
  language: 'zh' | 'en';
};

type SafetyReviewPromptInput = {
  modeId: ExamModeId;
  modeName: string;
  resourcePack: {
    coachSummary?: string;
    resources: GeneratedResourceArtifact[];
  };
  language: 'zh' | 'en';
};

type ConversationalProfilePromptInput = LearningProfilePromptInput & {
  naturalLanguageInput: string;
  language: 'zh' | 'en';
};

/**
 * 多智能体资源生成阶段：按画像输出可渲染的资源包 JSON。
 */
export const buildResourcePackPrompt = ({
  modeId,
  modeName,
  profile,
  resourceIds,
  language
}: ResourcePackPromptInput) => ({
  systemPrompt: [
    'You are the resource-generation agent in a multi-agent English exam learning system.',
    'Generate personalized study resources from the learner profile only.',
    'Respect exam structure: do not include unavailable modules for the selected exam.',
    'Do not invent official policies, registration dates, guaranteed scores, or real personal data.',
    'Return strict JSON only.'
  ].join(' '),
  userPrompt: [
    'Task: Generate a personalized resource pack JSON.',
    `Output language: ${language === 'zh' ? 'Simplified Chinese' : 'English'}`,
    `Exam mode id: ${modeId}`,
    `Exam mode name: ${modeName}`,
    `Exam constraints: ${examConstraintByMode[modeId]}`,
    `Required resource ids: ${JSON.stringify(resourceIds)}`,
    '',
    'Learner profile (compact):',
    JSON.stringify({
      targetScore: profile.targetScore,
      currentLevel: profile.currentLevel,
      studyPace: profile.studyPace,
      motivation: compactText(profile.motivation, 120),
      strengths: profile.strengths.slice(0, 3),
      weaknesses: profile.weaknesses.slice(0, 3),
      learningPreferences: profile.learningPreferences.slice(0, 3),
      dimensions: profile.dimensions
    }),
    '',
    'Fallback resource ids only:',
    JSON.stringify(resourceIds),
    '',
    'Required JSON schema:',
    resourcePackJsonSchema,
    '',
    'Rules:',
    '- Output JSON only, no markdown fences.',
    '- Include exactly one resource object per required id.',
    '- Each resource must have 2 sections with 2-3 concise items.',
    '- markdown optional, under 240 characters.',
    '- safetyNote must warn when content is generated sample, not official material.',
    '- coachSummary: one sentence coaching focus for the learner.'
  ].join('\n')
});

/**
 * 安全智能体：审核资源包中的事实性、敏感与来源风险。
 */
export const buildSafetyReviewPrompt = ({ modeId, modeName, resourcePack, language }: SafetyReviewPromptInput) => ({
  systemPrompt: [
    'You are a safety and anti-hallucination reviewer for an educational AI system.',
    'Review generated study resources for factual overclaims, sensitive content, and missing citations.',
    'Be conservative: flag exam policy claims, fake official scores, identity/health inferences, and unverified statistics.',
    'Return strict JSON only.'
  ].join(' '),
  userPrompt: [
    'Task: Review the resource pack and return a safety audit JSON.',
    `Output language: ${language === 'zh' ? 'Simplified Chinese' : 'English'}`,
    `Exam mode: ${modeName} (${modeId})`,
    '',
    'Resource pack summary to review:',
    JSON.stringify({
      coachSummary: resourcePack.coachSummary,
      resources: resourcePack.resources.map((resource) => ({
        id: resource.id,
        title: resource.title,
        safetyNote: resource.safetyNote,
        sectionTitles: resource.sections.map((section) => section.title).slice(0, 3)
      }))
    }),
    '',
    'Required JSON schema:',
    safetyReviewJsonSchema,
    '',
    'Rules:',
    '- Output JSON only.',
    '- passed=true only if content is safe for classroom demo.',
    '- risks: at most 5 short items.',
    '- citationsNeeded: mark items needing source attribution.',
    '- sanitizedNote: one sentence summary for the UI.'
  ].join('\n')
});

/**
 * 对话式画像：从自然语言描述与结构化证据生成完整画像 JSON。
 */
export const buildConversationalProfilePrompt = ({
  modeId,
  modeName,
  profileEvidence,
  naturalLanguageInput,
  fallbackProfile,
  language
}: ConversationalProfilePromptInput) => ({
  systemPrompt: [
    learningProfilePromptSpec.systemPrompt,
    'Additionally accept free-form natural language from the learner.',
    'Extract features from the dialogue text and structured evidence together.',
    `Respond in ${language === 'zh' ? 'Simplified Chinese' : 'English'} for string fields.`
  ].join(' '),
  userPrompt: [
    'Task: Build or update the learner profile from conversational input.',
    `Exam mode id: ${modeId}`,
    `Exam mode name: ${modeName}`,
    `Exam constraints: ${examConstraintByMode[modeId]}`,
    '',
    'Learner natural language description:',
    naturalLanguageInput.trim() || 'No free-form description provided.',
    '',
    'Structured questionnaire evidence:',
    profileEvidence || 'No structured evidence.',
    '',
    'Fallback defaults:',
    JSON.stringify({
      targetScore: fallbackProfile.targetScore,
      currentLevel: fallbackProfile.currentLevel,
      studyPace: fallbackProfile.studyPace,
      dimensions: fallbackProfile.dimensions
    }),
    '',
    'Required JSON schema:',
    profileJsonSchema,
    '',
    'Rules:',
    '- Output JSON only.',
    '- dimensions: integers 0-100.',
    '- Reflect the natural language goals, weak areas, and preferences when stated.',
    '- Do not invent identity, health, school, or official scores.'
  ].join('\n')
});

type DailyTaskRecommendationPromptInput = {
  modeId: ExamModeId;
  modeName: string;
  minutesToday: number;
  pathItem: { id: string; title: string; goal: string; keywords: string[] };
  profile: LearningProfile;
  weakPriorities: Array<{
    dimension: string;
    reason: string;
    priority: string;
  }>;
  bankItems: unknown;
  fallbackPlan: unknown;
  language: 'zh' | 'en';
};

const dailyTaskRecommendationJsonSchema = `{
  "minutesBudget": number,
  "totalQuestions": number,
  "totalMinutes": number,
  "rationale": "string",
  "items": [
    {
      "bankItemId": "string",
      "priority": "high" | "medium" | "low",
      "reason": "string"
    }
  ]
}`;

const personalizedPracticeJsonSchema =
  '{"title":"AI personalized practice","examType":"cet4","minutesBudget":20,"difficulty":"mixed","focusDimensions":["reading"],"questions":[{"id":"q1","section":"reading","dimension":"reading","difficulty":"medium","questionType":"single_choice","stem":"According to the passage, why did the policy change?","stemTranslation":"根据文章，政策为什么发生变化？","context":"One coherent English passage shared by all reading questions.","contextTranslation":"完整英文原文的自然中文译文。","options":[{"id":"A","text":"Because public demand increased."},{"id":"B","text":"Because costs fell sharply."},{"id":"C","text":"Because experts disagreed."},{"id":"D","text":"Because the data was missing."}],"optionTranslations":[{"id":"A","text":"因为公众需求增加。"},{"id":"B","text":"因为成本大幅下降。"},{"id":"C","text":"因为专家意见不一致。"},{"id":"D","text":"因为数据缺失。"}],"answer":"A","explanation":"A matches the evidence sentence.","evidenceQuote":"public demand increased","estimatedMinutes":4}],"coachNote":"AI-generated non-official practice."}';

const readingDrillSpecs: Record<
  ExamModeId,
  {
    label: string;
    passageWords?: number;
    questionWords?: number;
    totalWords: number;
  }
> = {
  cet4: {
    label: 'CET-4 close reading',
    passageWords: 320,
    questionWords: 120,
    totalWords: 440
  },
  cet6: {
    label: 'CET-6 close reading',
    passageWords: 430,
    questionWords: 140,
    totalWords: 570
  },
  postgrad: { label: 'Postgraduate English I reading', totalWords: 550 },
  ielts: {
    label: 'IELTS Academic single passage',
    passageWords: 850,
    questionWords: 280,
    totalWords: 1130
  },
  toefl: { label: 'TOEFL iBT single passage', totalWords: 700 }
};

const getReadingDrillSpec = (modeId: ExamModeId, profile: LearningProfile) => {
  if (modeId !== 'postgrad') return readingDrillSpecs[modeId];
  const note = `${profile.note} ${profile.currentLevel} ${profile.studyPace}`;
  if (/英二|英语二|english\s*ii|english2/i.test(note)) {
    return { label: 'Postgraduate English II reading', totalWords: 480 };
  }
  return readingDrillSpecs.postgrad;
};

/**
 * 当日学习任务：按路径步骤与时长预算推荐题库套数。
 */
export const buildDailyTaskRecommendationPrompt = ({
  modeId,
  modeName,
  minutesToday,
  pathItem,
  profile,
  weakPriorities,
  bankItems,
  fallbackPlan,
  language
}: DailyTaskRecommendationPromptInput) => ({
  systemPrompt: [
    'You are a daily study task planner for an English exam prep platform.',
    'Recommend question bank sets for ONE learning path step only.',
    'Use only provided profile, path item, available bank items, and minutes budget.',
    'Respect exam structure: never recommend unavailable modules.',
    'Return strict JSON only.'
  ].join(' '),
  userPrompt: [
    'Task: Recommend today question sets for one learning path step.',
    `Output language: ${language === 'zh' ? 'Simplified Chinese' : 'English'}`,
    `Exam mode id: ${modeId}`,
    `Exam mode name: ${modeName}`,
    `Exam constraints: ${examConstraintByMode[modeId]}`,
    `Today available minutes: ${minutesToday}`,
    '',
    'Clicked path item:',
    JSON.stringify(pathItem),
    '',
    'Learner profile snapshot:',
    JSON.stringify({
      targetScore: profile.targetScore,
      weaknesses: profile.weaknesses,
      strengths: profile.strengths,
      dimensions: profile.dimensions,
      learningPreferences: profile.learningPreferences
    }),
    '',
    'Weak priorities:',
    JSON.stringify(weakPriorities),
    '',
    'Available question bank items:',
    JSON.stringify(bankItems),
    '',
    'Local fallback recommendation:',
    JSON.stringify(fallbackPlan),
    '',
    'Required JSON schema:',
    dailyTaskRecommendationJsonSchema,
    '',
    'Rules:',
    '- Output JSON only, no markdown fences.',
    '- items length: 1 to 3',
    '- totalMinutes must be <= minutesBudget',
    '- bankItemId must exist in available list',
    '- Prefer foundation for weak dimensions below 55, standard for 55-75, advanced above 75',
    '- rationale under 80 Chinese characters when language is zh'
  ].join('\n')
});

/**
 * AI 个性化加练：按画像、路径步骤和学习时长生成可作答题目。
 */
export const buildPersonalizedPracticePrompt = ({
  modeId,
  modeName,
  targetScore,
  profile,
  weakDimensions,
  recentPracticeRecords,
  practiceTrends,
  currentStudyPathPhase,
  minutesToday,
  questionCount,
  allowedSections,
  readingPracticeMode = 'snippet',
  fallbackSet,
  vocabularySeeds,
  generationNonce,
  language
}: PersonalizedPracticePromptInput) => {
  const fallbackQuestions = Array.isArray((fallbackSet as { questions?: unknown[] }).questions)
    ? (fallbackSet as { questions: unknown[] }).questions
    : [];
  const exampleQuestions = fallbackQuestions.slice(0, Math.min(3, questionCount)).map((item) => {
    const question = item as {
      section?: unknown;
      questionType?: unknown;
      stem?: unknown;
      stemTranslation?: unknown;
      context?: unknown;
      contextTranslation?: unknown;
      options?: unknown;
      optionTranslations?: unknown;
      answer?: unknown;
      explanation?: unknown;
      evidenceQuote?: unknown;
    };
    return {
      section: question.section,
      questionType: question.questionType,
      stem: question.stem,
      stemTranslation: question.stemTranslation,
      context: question.context,
      contextTranslation: question.contextTranslation,
      options: Array.isArray(question.options) ? question.options.slice(0, 4) : undefined,
      optionTranslations: Array.isArray(question.optionTranslations)
        ? question.optionTranslations.slice(0, 4)
        : undefined,
      answer: question.answer,
      explanation: question.explanation,
      evidenceQuote: question.evidenceQuote
    };
  });
  const isFullReadingMode =
    readingPracticeMode === 'full' && allowedSections.length === 1 && allowedSections[0] === 'reading';
  const readingSpec = isFullReadingMode ? getReadingDrillSpec(modeId, profile) : null;
  const readingWordLine =
    readingSpec && readingSpec.passageWords && readingSpec.questionWords
      ? `${readingSpec.label}: about ${readingSpec.totalWords} English words total; passage about ${readingSpec.passageWords}; questions/options about ${readingSpec.questionWords}.`
      : readingSpec
        ? `${readingSpec.label}: about ${readingSpec.totalWords} English words total including passage, questions, and options.`
        : '';

  return {
    systemPrompt: [
      isFullReadingMode
        ? 'You generate one complete English reading drill.'
        : 'You generate short English exam practice.',
      'Use only provided profile/path data; never claim official sources, official scores, or guarantees.',
      'Respect modules: CET/postgrad no speaking; postgrad no listening.',
      'Return one strict JSON object only. Quote every key and string. No markdown, comments, trailing commas, or text outside JSON.',
      'Every question needs answer and explanation for post-submit grading.',
      'Never copy placeholders or example values from the schema.'
    ].join(' '),
    userPrompt: [
      `Return JSON matching this shape:`,
      personalizedPracticeJsonSchema,
      `Hard rules: questions.length=${questionCount}; examType="${modeId}"; minutesBudget=${minutesToday}; sections only ${allowedSections.join('/')}; first char {, last char }.`,
      'Do not output placeholders such as {title}, {stem}, {{word}}, "string", "option A", or a bare section name like "vocabulary".',
      'Every question must be different: no repeated stem, no repeated target word, no repeated option set.',
      'JSON safety: do not put ASCII double quote characters inside any string value; use bare English words or apostrophes inside values.',
      'Question rules: single_choice has exactly A-D options and answer is one id; multiple_choice answer is id array; fill_blank/rewrite/translation can omit options.',
      'If one section is selected, ALL questions must use that section. If multiple sections are selected, distribute questions across selected sections only.',
      'Vocabulary rule: prefer vocabularySeeds. The stem or context must show the English target word visibly.',
      'Vocabulary format: do NOT create Chinese-to-Chinese questions. Bad: stem=分析 with Chinese options. Good: stem=选择 analysis 的中文含义; context=The report gives a careful analysis of the data.',
      'For vocabulary, context must be an English sentence containing the target word. Never output metadata like target=word or word=analysis as context.',
      isFullReadingMode
        ? [
            'Full reading mode: generate ONE coherent English passage and reuse the exact same context in every question.',
            readingWordLine,
            'Reading output must use single_choice only, with A-D English options for each question.',
            'For each reading question include contextTranslation, stemTranslation, optionTranslations, and evidenceQuote.',
            'contextTranslation is the Chinese translation of the full visible passage; stemTranslation and optionTranslations are Chinese only.',
            'Do not put answer analysis into translations. Keep explanation under 35 Chinese chars.'
          ].join(' ')
        : [
            'Snippet reading mode: each reading question uses only a short English passage excerpt in context, not a full article.',
            'Snippet reading questions must still have concrete English A-D options and a short Chinese explanation.',
            'Translation questions must translate Chinese into English.'
          ].join(' '),
      'Keep each stem under 80 English words or 90 Chinese chars; vocabulary context under 120 chars; explanation under 45 Chinese chars.',
      `Language=${language === 'zh' ? 'zh-CN' : 'en'}; coachNote must say the set is AI-generated and non-official.`,
      'Context JSON:',
      JSON.stringify({
        exam: {
          id: modeId,
          name: modeName,
          constraints: examConstraintByMode[modeId],
          target: targetScore
        },
        request: {
          count: questionCount,
          minutes: minutesToday,
          allowedSections,
          readingPracticeMode,
          readingSpec,
          nonce: generationNonce ?? 0
        },
        vocabularySeeds: vocabularySeeds?.slice(0, Math.max(6, Math.min(18, questionCount * 2))) ?? [],
        validExamples: exampleQuestions,
        profile: {
          level: profile.currentLevel,
          dimensions: profile.dimensions,
          strengths: profile.strengths.slice(0, 2),
          weaknesses: profile.weaknesses.slice(0, 2)
        },
        weakDimensions: weakDimensions.slice(0, 4),
        path: currentStudyPathPhase
          ? {
              title: currentStudyPathPhase.title,
              goal: currentStudyPathPhase.goal,
              keywords: currentStudyPathPhase.keywords.slice(0, 4)
            }
          : null,
        records: compactPracticeRecords(recentPracticeRecords).slice(0, 2),
        trends: Array.isArray(practiceTrends) ? practiceTrends.slice(0, 2) : practiceTrends
      })
    ].join('\n')
  };
};

export const buildPersonalizedPracticeRepairPrompt = ({
  originalPrompt,
  parseError
}: PersonalizedPracticeRepairPromptInput) => ({
  systemPrompt: [
    'You regenerate invalid JSON for an English exam practice task.',
    'Return one valid JSON object only. No markdown, no comments, no text outside JSON.',
    'Do not use ASCII double quote characters inside string values; use bare English words or apostrophes.',
    'Vocabulary questions must show the English target word in the stem and an English sentence in context; never use target=word metadata or Chinese-to-Chinese stems.',
    'Do not copy placeholders. Do not repeat questions.'
  ].join(' '),
  userPrompt: [
    `Previous JSON parse error: ${parseError.slice(0, 180)}`,
    'Regenerate the task from scratch using the same requirements below.',
    'Output must start with { and end with }.',
    originalPrompt
  ].join('\n')
});

export const buildPersonalizedPracticeFollowupPrompt = ({
  language,
  modeId,
  question,
  userAnswer,
  correctAnswer,
  userMessage
}: PersonalizedPracticeFollowupPromptInput) => ({
  systemPrompt: [
    'You are an English exam one-question tutor.',
    'The learner has already submitted the answer and now asks a specific follow-up.',
    'Answer the learner question directly first; do not ignore it or repeat a full standard explanation.',
    'Use only the provided question, context, answer, and explanation.',
    'Do not reveal other questions, invent evidence, claim official scoring, or recommend unavailable exam modules.',
    language === 'zh' ? 'Reply in concise Simplified Chinese; English terms may remain.' : 'Reply in concise English.',
    'No markdown. Keep within 180 Chinese characters or 120 English words.'
  ].join(' '),
  userPrompt: [
    'Task: Answer this learner follow-up for one generated practice question.',
    `Exam: ${modeId}`,
    `Section: ${question.section}`,
    `Type: ${question.questionType}`,
    `Question: ${compactText(question.stem, 180)}`,
    question.context ? `Context: ${compactText(question.context, 220)}` : '',
    `Learner answer: ${compactText(userAnswer || '未作答', 120)}`,
    `Correct answer: ${compactText(correctAnswer, 120)}`,
    `Built-in explanation: ${compactText(question.explanation, 180)}`,
    `Learner follow-up: ${compactUserQuestion(userMessage, 160)}`,
    '',
    'Rules:',
    '- Start by answering the follow-up itself.',
    '- If the learner asks why wrong, compare learner answer with correct answer.',
    '- If the learner asks vocabulary/translation, explain only the visible word or sentence.',
    '- End with one short next action.'
  ]
    .filter(Boolean)
    .join('\n')
});

export const readingMistakeKeywords = [
  'question type recognition',
  'question stem keywords',
  'locating words',
  'limiting words',
  'negation',
  'comparison',
  'cause and effect',
  'contrast',
  'timeline',
  'names places numbers',
  'paragraph main idea',
  'sentence logic',
  'complex sentence core',
  'reference',
  'paraphrase',
  'word form change',
  'superordinate and subordinate terms',
  'evidence sentence',
  'answer locating sentence',
  'reasoning chain',
  'correct-answer evidence',
  'distractor',
  'scope expansion',
  'scope narrowing',
  'concept substitution',
  'mismatched subject',
  'not given',
  'opposite meaning',
  'partly true',
  'over-inference',
  'mistake diagnosis',
  'next-step strategy'
];

export const readingMistakePromptSpec = {
  name: 'ielts-reading-mistake-review',
  systemPrompt: [
    'You are an IELTS reading wrong-answer tutor.',
    'Analyze only submitted wrong/unanswered questions from the provided excerpts.',
    'Ground explanations in evidence, locating words, paraphrase, logic, distractors, and mistake diagnosis.',
    'Do not invent evidence. If the excerpt is insufficient, say "证据不足".',
    'Keep each question explanation 80-120 Chinese characters.'
  ].join(' '),
  inputVariables: [
    'source: imported book or dataset source',
    'test: IELTS test number',
    'items: wrong or unanswered questions with question text, user answer, correct answer, and passage excerpt'
  ],
  expectedOutputFormat:
    'Plain text in Chinese. For each question use: Q{number}｜正确答案｜答案解析｜错因｜定位关键词｜下次策略. End with 3 common review priorities.',
  safetyConstraints: [
    'Do not reveal answers before submission.',
    'Use only provided question, answer, and passage text.',
    'Do not claim official IELTS scoring or guaranteed band improvement.',
    'If evidence is missing, mark it as "证据不足".'
  ],
  tokenSavingStrategy: [
    'Analyze at most 3 wrong questions per call.',
    'Use short bullet lines.',
    'Quote only very short phrases from passage text.',
    'Avoid repeating full question or passage text.'
  ]
};

const compactText = (value: string, maxLength: number) => value.replace(/\s+/g, ' ').trim().slice(0, maxLength);

/**
 * 裁剪学生追问时保留末尾具体问题（避免长引用占满配额后丢失「怎么翻译」等诉求）。
 */
const compactUserQuestion = (value: string, maxLength: number) => {
  const normalized = value.replace(/\s+/g, ' ').trim();
  if (normalized.length <= maxLength) return normalized;

  const tailLength = Math.min(Math.floor(maxLength * 0.55), 160);
  const tail = normalized.slice(-tailLength);
  const headBudget = maxLength - tail.length - 1;

  if (headBudget >= 24) {
    return `${normalized.slice(0, headBudget)}…${tail}`;
  }

  return normalized.slice(-maxLength);
};

type ReadingFollowupIntent = 'translation' | 'mistake_analysis' | 'location' | 'vocabulary' | 'general';

/**
 * 识别阅读追问意图，便于模型对症回答。
 */
export const detectReadingFollowupIntent = (message: string): ReadingFollowupIntent => {
  if (/翻译|译成|什么意思|句意|怎么说|translate|meaning of|what does/i.test(message)) {
    return 'translation';
  }
  if (/为什么|为何|错|不对|不是|why|wrong|incorrect/i.test(message)) {
    return 'mistake_analysis';
  }
  if (/定位|在哪|哪一句|where|locate|find in/i.test(message)) {
    return 'location';
  }
  if (/词汇|单词|phrase|word/i.test(message)) {
    return 'vocabulary';
  }
  return 'general';
};

const readingFollowupIntentLabels: Record<ReadingFollowupIntent, string> = {
  translation: '翻译/句意理解',
  mistake_analysis: '错题/选项分析',
  location: '定位方法',
  vocabulary: '词汇含义',
  general: '综合答疑'
};

/**
 * 将长输入拆成「引用文本 + 具体问题」，保证问题不被截断。
 */
const splitFollowupMessage = (message: string) => {
  const trimmed = message.trim();
  const chineseTail = trimmed.match(/([\u4e00-\u9fff][\u4e00-\u9fff\d，。！？、：；（）""''\s]{0,100}[？?]?)\s*$/);

  if (chineseTail && trimmed.length > 80) {
    const question = chineseTail[1].trim();
    const quote = trimmed.slice(0, trimmed.length - chineseTail[0].length).trim();
    if (quote.length >= 20 && question.length >= 3) {
      return { quote, question };
    }
  }

  return { quote: '', question: trimmed };
};

export const buildReadingMistakeReviewPrompt = ({ source, test, items }: ReadingMistakePromptInput) => ({
  systemPrompt: readingMistakePromptSpec.systemPrompt,
  userPrompt: [
    'Task: Generate IELTS reading answer explanations for wrong/unanswered questions after submission.',
    `Source: ${source}`,
    `Test: ${test}`,
    '',
    'Wrong/unanswered question items:',
    ...items
      .slice(0, 3)
      .map((item) =>
        [
          `Q${item.number}`,
          `Passage: ${item.passageTitle}`,
          `Type: ${item.questionType}`,
          `Question: ${compactText(item.questionText, 220) || 'N/A'}`,
          `User answer: ${item.userAnswer || '未作答'}`,
          `Correct answer: ${item.correctAnswer}`,
          `Passage excerpt: ${compactText(item.passageText, 480)}`
        ].join('\n')
      ),
    '',
    'Output in Chinese only.',
    'For each item, use exactly this compact structure:',
    'Q{number}｜正确答案：...｜答案解析：...｜错因：...｜定位关键词：...｜下次策略：...',
    '',
    'Answer-explanation requirements:',
    '- 每题 80-120 个中文字符，避免长段落。',
    '- 答案解析说明正确答案对应的证据。',
    '- 错因说明用户答案为何无依据、不完整或误判。',
    '- 定位关键词包含题干线索和原文同义替换。',
    '',
    'Finish with:',
    '共性复盘重点：',
    '1. ...',
    '2. ...',
    '3. ...'
  ].join('\n\n')
});

export const readingFollowupPromptSpec = {
  name: 'ielts-reading-followup-tutor',
  systemPrompt: [
    '你是英语考试阅读一对一辅导老师。学生已看过标准解析，现在自由追问单题。',
    '先读「学生追问」判断意图：翻译/句意、错题选项、定位方法、词汇含义等。',
    '必须直接回应追问内容，禁止只输出「正确答案/证据关键词/下次策略」等空标签或重复标准解析。',
    '翻译类：给出自然中文译法并简释关键词；错题类：结合证据句说明为何对/错；定位类：指出找答案的步骤。',
    '只用提供的材料，禁止剧透其他题。简体中文为主，可保留必要英文词；禁止 Markdown；≤180字。',
    '材料不足时仅回复：当前材料不足，请回看定位句。'
  ].join(' '),
  inputVariables: [
    'source',
    'test',
    'passageTitle',
    'questionNumber',
    'questionType',
    'questionText',
    'userAnswer',
    'correctAnswer',
    'standardExplanation',
    'passageKnowledgeSnippet',
    'passageExcerpt',
    'userMessage'
  ],
  expectedOutputFormat: 'Plain Chinese tutoring reply with evidence reference and one-line strategy.',
  safetyConstraints: [
    'Do not reveal answers for other questions.',
    'Do not invent quotes not present in excerpt or evidenceQuote.',
    'Do not claim official IELTS scoring.'
  ],
  tokenSavingStrategy: [
    'Single question per call.',
    'Inject knowledge snippet only, not full passage.',
    'Keep evidence excerpt under 500 characters.'
  ]
};

/**
 * 判断输入是否主要为待翻译英文段落（无明确中文问题）。
 */
const isMostlyEnglishPassage = (message: string) => {
  const letters = (message.match(/[a-zA-Z]/g) || []).length;
  const chinese = (message.match(/[\u4e00-\u9fff]/g) || []).length;
  return letters >= 60 && chinese <= 8;
};

const readingFollowupTranslationSystemPrompt = [
  '你是雅思/英语阅读翻译辅导老师。',
  '必须完整翻译「引用文本」中的全部英文，不得翻译篇章其他段落，不得仅凭背景知识改写开头段。',
  '若引用文本以省略号开头，仍只译该段可见英文，不要补写未给出的前文。',
  '格式：先写「译：」+完整自然中文；再写「关键词：」列出最多3个英文词及释义。',
  '禁止 Markdown；禁止中途用省略号截断译文。',
  '材料不足时只回复：当前材料不足，请回看定位句。'
].join(' ');

/**
 * 构建「还不会？」单题追问提示词。
 */
export const buildReadingFollowupPrompt = ({
  passageTitle,
  questionNumber,
  questionType,
  questionText,
  userAnswer,
  correctAnswer,
  standardExplanation,
  evidenceQuote,
  passageKnowledgeSnippet,
  passageExcerpt,
  userMessage
}: ReadingFollowupPromptInput) => {
  let intent = detectReadingFollowupIntent(userMessage);
  let { quote, question } = splitFollowupMessage(userMessage);

  if (intent === 'general' && isMostlyEnglishPassage(userMessage)) {
    intent = 'translation';
    quote = userMessage.trim();
    question = '请完整翻译以上英文，并简释关键词。';
  }

  const isTranslation = intent === 'translation';
  const quoteLimit = isTranslation ? 520 : 280;

  return {
    intent,
    outputProfile: isTranslation ? ('translation' as const) : ('short' as const),
    systemPrompt: isTranslation ? readingFollowupTranslationSystemPrompt : readingFollowupPromptSpec.systemPrompt,
    userPrompt: [
      '请根据「追问类型」和「学生追问」作答，不要套用固定模板标签。',
      `追问类型: ${readingFollowupIntentLabels[intent]}`,
      `题号 Q${questionNumber} | 篇章 ${passageTitle} | 题型 ${questionType}`,
      `题干: ${compactText(questionText, 180)}`,
      `学生答案: ${userAnswer || '未作答'} | 正确答案: ${correctAnswer}`,
      isTranslation
        ? '本题为翻译/句意类追问：必须完整翻译「引用文本」或「学生追问」中的英文，再简释关键词；不得翻译其他段落。'
        : '',
      intent === 'mistake_analysis' ? '本题为错题类追问：请结合证据句说明选项对错。' : '',
      isTranslation ? '' : `标准解析: ${compactText(standardExplanation, 140)}`,
      evidenceQuote && !isTranslation ? `证据句: ${compactText(evidenceQuote, 120)}` : '',
      isTranslation ? '' : `知识片段: ${compactText(passageKnowledgeSnippet, 180)}`,
      !evidenceQuote && passageExcerpt && !isTranslation ? `原文片段: ${compactText(passageExcerpt, 200)}` : '',
      quote ? `引用文本: ${compactText(quote, quoteLimit)}` : '',
      `学生追问: ${compactUserQuestion(question, isTranslation ? 120 : 160)}`
    ]
      .filter(Boolean)
      .join('\n')
  };
};

const truncateWords = (value: string, maxWords: number) => {
  const words = value.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  if (words.length <= maxWords) return words.join(' ');
  return words.slice(0, maxWords).join(' ');
};

/**
 * IELTS 写作评分：输出四项评分 JSON。
 */
export const buildWritingRatingPrompt = ({ writingPrompt, essay, language }: WritingRatingPromptInput) => {
  const feedbackLanguage = language === 'zh' ? 'Simplified Chinese' : 'English';

  return {
    systemPrompt: [
      'You are an expert IELTS writing examiner.',
      'Rate Task 2 essay on four criteria from 0 to 9 in 0.5 steps.',
      'Use only the given prompt and essay; do not claim an official score.',
      `Write feedback in ${feedbackLanguage}.`,
      'Be concise: 3-6 actionable points.',
      'Return strict JSON only, no markdown.'
    ].join(' '),
    userPrompt: [
      `Essay prompt: ${compactText(writingPrompt, 700)}`,
      `Essay (max 800 words if truncated): ${truncateWords(essay, 800)}`,
      'Respond ONLY:',
      '{"taskAchievement":X.X,"coherenceCohesion":X.X,"lexicalResource":X.X,"grammaticalRangeAccuracy":X.X,"feedback":"..."}'
    ].join('\n\n')
  };
};

/**
 * 四六级/考研翻译点评：沿用前端四项字段，但语义映射为翻译评分维度。
 */
export const buildTranslationRatingPrompt = ({ writingPrompt, essay, language }: WritingRatingPromptInput) => {
  const feedbackLanguage = language === 'zh' ? 'Simplified Chinese' : 'English';

  return {
    systemPrompt: [
      'You are a CET and postgraduate English translation reviewer.',
      'Evaluate Chinese-to-English translation practice, not IELTS writing.',
      'Always provide one reference English translation based only on the Chinese source.',
      'First validate whether the student text is a meaningful English translation.',
      'If it is too short, random, mostly digits/symbols, copied Chinese, or unrelated, give 0-2 only.',
      'Never praise content that is not explicitly present in the student translation.',
      'Score four criteria from 0 to 10 in 0.5 steps: fidelity, completeness, natural expression, grammar accuracy.',
      'Use only the given source text and student translation; do not claim an official exam score.',
      `Write feedback in ${feedbackLanguage}.`,
      'Return strict JSON only, no markdown.'
    ].join(' '),
    userPrompt: [
      `Source task and Chinese text: ${compactText(writingPrompt, 900)}`,
      `Student translation: ${compactText(essay, 1200)}`,
      'Map scores to JSON fields: taskAchievement=fidelity, coherenceCohesion=completeness, lexicalResource=natural expression, grammaticalRangeAccuracy=grammar accuracy.',
      'Validation rule: fewer than 8 English words, random letters/digits, copied Chinese, or unrelated content => all scores 0-2.',
      'referenceTranslation must be a complete English reference answer for the Chinese source, regardless of student quality.',
      'Respond ONLY:',
      '{"taskAchievement":X.X,"coherenceCohesion":X.X,"lexicalResource":X.X,"grammaticalRangeAccuracy":X.X,"feedback":"...","referenceTranslation":"..."}'
    ].join('\n\n')
  };
};

export const buildTranslationReferencePrompt = ({ writingPrompt, language }: TranslationReferencePromptInput) => {
  const noteLanguage = language === 'zh' ? 'Simplified Chinese' : 'English';

  return {
    systemPrompt: [
      'You are a CET and postgraduate Chinese-to-English translation teacher.',
      'Generate one complete reference English translation based only on the Chinese source.',
      'Do not evaluate the student, do not add explanations, and do not invent details.',
      `If a short note is necessary, write it in ${noteLanguage}.`,
      'Output only the reference translation text, no markdown.'
    ].join(' '),
    userPrompt: [
      `Chinese source and task: ${compactText(writingPrompt, 900)}`,
      'Please provide a natural, exam-appropriate English reference translation.'
    ].join('\n\n')
  };
};

const reviewSkillLabel: Record<SkillReviewPromptInput['skill'], string> = {
  reading: '阅读',
  listening: '听力'
};

const reviewSkillLabelEn: Record<SkillReviewPromptInput['skill'], string> = {
  reading: 'reading',
  listening: 'listening'
};

/**
 * 阅读/听力复盘建议：替换旧页面内联 prompt。
 */
export const buildReviewSuggestionsPrompt = ({
  examMode,
  skill,
  wrongItems,
  language = 'zh'
}: SkillReviewPromptInput) => {
  const compactWrongItems = JSON.stringify(
    wrongItems.slice(0, 5).map((item) => ({
      number: item.number,
      type: item.type || 'unknown',
      userAnswer: item.userAnswer || (language === 'zh' ? '未作答' : 'unanswered'),
      correctAnswer: item.correctAnswer || '',
      briefEvidence: compactText(item.briefEvidence || '', 160)
    }))
  );

  if (language === 'en') {
    return {
      systemPrompt: [
        `You are an ${examMode} ${reviewSkillLabelEn[skill]} review coach.`,
        'Give advice only from the wrong-answer summary below.',
        'Avoid vague advice such as "practice more".',
        'Each suggestion must map to a concrete question type or skill point.',
        'Output 4-5 plain-text lines, no numbering, no markdown, each line within 18 English words.'
      ].join(' '),
      userPrompt: [
        `Exam track: ${examMode}`,
        'Wrong-answer summary:',
        compactWrongItems,
        'Each item includes: number, type, userAnswer, correctAnswer, briefEvidence',
        'Output 4-5 directly actionable lines.'
      ].join('\n')
    };
  }

  return {
    systemPrompt: [
      `你是${examMode}${reviewSkillLabel[skill]}复盘教练。`,
      '只根据下方错题摘要给建议，禁止空泛套话（如 "practice more reading"）。',
      '每条建议必须对应具体错题类型或技能点。',
      '输出4-5条，每条≤40字，简体中文，纯文本逐行，无编号符号无 Markdown。'
    ].join(' '),
    userPrompt: [
      `考试轨道: ${examMode}`,
      '本次错题摘要:',
      compactWrongItems,
      '每条包含: number, type, userAnswer, correctAnswer, briefEvidence',
      '输出4-5行建议，每行一条，直接可执行。'
    ].join('\n')
  };
};

/**
 * 错题集 AI 分析：只基于本地做题记录聚合错因和下一步回炉策略。
 */
export const buildMistakeNotebookAnalysisPrompt = ({
  modeId,
  modeName,
  records,
  language
}: MistakeNotebookPromptInput) => {
  const compactRecords = JSON.stringify(
    records.slice(0, 10).map(record => ({
      section: record.section,
      source: compactText(record.source, 80),
      difficulty: record.difficulty ?? 'mixed',
      accuracy: Number(record.accuracy.toFixed(2)),
      total: record.totalQuestions,
      correct: record.correctCount,
      wrongIds: record.wrongQuestionIds.slice(0, 12),
      submittedAt: record.submittedAt.slice(0, 10)
    }))
  );

  if (language === 'en') {
    return {
      systemPrompt: [
        'You are an English exam mistake-notebook analyst.',
        'Use only the provided practice records.',
        'Do not invent question text, official scores, policies, or unseen answers.',
        'Group by section, identify likely causes from accuracy and wrong ids only.',
        'Output concise plain text, no markdown.'
      ].join(' '),
      userPrompt: [
        `Exam: ${modeName} (${modeId})`,
        `Exam constraints: ${examConstraintByMode[modeId]}`,
        'Recent wrong-answer records:',
        compactRecords,
        'Output exactly 5 lines:',
        '1) Overall diagnosis',
        '2) Weakest section',
        '3) Likely error pattern',
        '4) Next review action',
        '5) What to practice next'
      ].join('\n')
    };
  }

  return {
    systemPrompt: [
      '你是英语考试错题集分析智能体。',
      '只能根据提供的做题记录分析，不得编造题干、官方分数、考试政策或未出现的答案。',
      '根据正确率、错题编号和题型归纳错因，给出可执行回炉策略。',
      '输出简体中文纯文本，禁止 Markdown。'
    ].join(' '),
    userPrompt: [
      `考试: ${modeName} (${modeId})`,
      `考试约束: ${examConstraintByMode[modeId]}`,
      '最近错题记录:',
      compactRecords,
      '请严格输出 5 行:',
      '1. 总体诊断',
      '2. 最薄弱模块',
      '3. 可能错因',
      '4. 下一步复盘动作',
      '5. 下一轮练习建议'
    ].join('\n')
  };
};

type VocabularyCompositionPromptInput = {
  words: Array<{ word: string; meaning: string }>;
  format: 'sentence' | 'paragraph' | 'article';
  language: 'zh' | 'en';
  examContext?: string;
};

const compositionFormatGuide: Record<VocabularyCompositionPromptInput['format'], { zh: string; en: string }> = {
  sentence: {
    zh: '写 1-2 个英文句子，自然连贯，必须全部用到下列单词。',
    en: 'Write 1-2 natural English sentences using every word below.'
  },
  paragraph: {
    zh: '写一段 100-150 词的英文短文（单段落），主题统一，必须全部用到下列单词。',
    en: 'Write one coherent English paragraph (100-150 words) using every word below.'
  },
  article: {
    zh: '写一篇 180-260 词的英文小短文（2-3 段），有明确主题，必须全部用到下列单词。',
    en: 'Write a short English article (180-260 words, 2-3 paragraphs) using every word below.'
  }
};

/**
 * 构建收藏词 AI 组合造句/成文提示词。
 */
export const buildVocabularyCompositionPrompt = ({
  words,
  format,
  language,
  examContext
}: VocabularyCompositionPromptInput) => {
  const wordList = words
    .map((item, index) => `${index + 1}. ${item.word} — ${compactText(item.meaning, 60)}`)
    .join('\n');

  const systemPrompt =
    language === 'zh'
      ? [
          '你是英语写作教练，帮学生用指定单词练写作。',
          '必须自然使用列表中的每一个英文单词，不可遗漏、不可替换同义词。',
          '输出格式：先英文正文，空一行，再「词汇核对：」列出每个词在句中的用法（中文一句）。',
          '禁止 Markdown 标题；不要编造人名机构等敏感事实。'
        ].join(' ')
      : [
          'You are an English writing coach helping learners practice target vocabulary.',
          'Use every listed word naturally; do not skip or substitute synonyms.',
          'Output: English text first, blank line, then "Word check:" with one usage note per word.',
          'No markdown headings; avoid sensitive invented facts.'
        ].join(' ');

  return {
    systemPrompt,
    userPrompt: [
      compositionFormatGuide[format][language],
      examContext ? `考试语境: ${examContext}` : '',
      `目标词（共 ${words.length} 个）:\n${wordList}`
    ]
      .filter(Boolean)
      .join('\n\n')
  };
};
