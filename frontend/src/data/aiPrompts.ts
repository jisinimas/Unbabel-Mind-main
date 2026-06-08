import type { ExamModeId, LearningProfile, PracticeRecord } from '@/types/learning';
import type { DiagnosticChoiceSummary, PreStudyDiagnosticResult } from '@/types/preStudyDiagnostic';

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

type PreStudyDiagnosticPromptInput = {
  modeId: ExamModeId;
  modeName: string;
  targetScore: string;
  diagnosticChoices: DiagnosticChoiceSummary[];
  fallbackResult: PreStudyDiagnosticResult;
  language: 'zh' | 'en';
};

const preStudyDiagnosticJsonSchema = `{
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
  cet4:
    'CET-4 includes listening, reading, writing, and translation. It has no required speaking section. Treat speakingFluency as translation expression.',
  cet6:
    'CET-6 includes listening, reading, writing, and translation. It has no required speaking section. Treat speakingFluency as translation expression.',
  postgrad:
    'Postgraduate English initial exams include reading, new question types, translation, and writing. They do not include listening or speaking. Treat listeningAccuracy as new-format/logical cohesion and speakingFluency as translation expression.',
  ielts:
    'IELTS includes listening, reading, writing, and speaking. Use IELTS band-oriented wording when describing goals or weaknesses.',
  toefl:
    'TOEFL includes listening, reading, writing, and speaking with integrated academic tasks. Emphasize note-taking and information integration when relevant.'
};

export const learningProfilePromptSpec = {
  name: 'learning-profile',
  systemPrompt:
    [
      'You are a senior English-learning diagnostic analyst for a personalized exam-prep platform.',
      'Build a compact learner profile from structured questionnaire evidence.',
      'Use only the provided evidence and defaults. Do not invent personal background, health, identity, school, location, or official exam results.',
      'Respect exam structure exactly. Never recommend unavailable modules for the selected exam.',
      'Return strict JSON only. No markdown, no prose outside JSON, no comments.'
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
  systemPrompt:
    [
      'You are a pre-study diagnostic agent for an English exam learning platform.',
      'Analyze only option-choice evidence. Do not invent scores, identity, background, or study history.',
      'Respect exam differences: CET-4, CET-6, and postgraduate English have no speaking module; postgraduate initial English has no listening module; IELTS and TOEFL include listening, reading, writing, and speaking.',
      'Do not recommend unavailable modules for the selected exam.',
      'Return strict JSON only. No markdown, no prose outside JSON.'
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
  systemPrompt:
    [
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
  systemPrompt:
    [
      'You are an English exam study-path planning agent for a personalized learning platform.',
      'Only analyze the provided profile, target score, exam date, weak dimensions, and compact practice records.',
      'Respect exam structure exactly: CET-4, CET-6, and postgraduate English have no speaking module; postgraduate initial English has no listening module; IELTS and TOEFL include listening, reading, writing, and speaking.',
      'If daysUntilExam is 14 or less, output short_sprint mode with sprintAdvice only and an empty studyPlan.',
      'If daysUntilExam is 15 to 45, output compressed_plan with up to 3 phases.',
      'If daysUntilExam is greater than 45, output full_plan with up to 3 phases.',
      'Do not invent official exam policies, real scores, or unavailable resource filenames.',
      'Return strict JSON only. No markdown, no comments, no prose outside JSON.'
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
      studyPace: fallbackResult.studyPace
    }),
    '',
    'Required JSON schema:',
    preStudyDiagnosticJsonSchema,
    '',
    'Rules:',
    '- Output JSON only, no markdown fences.',
    '- dimension scores must be integers from 0 to 100.',
    '- strengths, weaknesses, recommendedModules, and riskNotes must each contain at most 3 items.',
    '- If evidence is limited or mixed, keep the scores conservative and set conservative=true.',
    '- Do not recommend modules unavailable for the selected exam.',
    '- Do not mention real official scores, identity, school, or guaranteed improvement.'
  ].join('\n')
});

const compactPracticeRecords = (records: PracticeRecord[]) =>
  records.slice(0, 5).map(record => ({
    examType: record.examType,
    section: record.section,
    source: record.source,
    totalQuestions: record.totalQuestions,
    correctCount: record.correctCount,
    accuracy: Number(record.accuracy.toFixed(2)),
    wrongQuestionIds: record.wrongQuestionIds.slice(0, 20),
    submittedAt: record.submittedAt,
    durationSeconds: record.durationSeconds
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
  resourcePack: unknown;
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
  fallbackResources,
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
    'Learner profile:',
    JSON.stringify({
      targetScore: profile.targetScore,
      currentLevel: profile.currentLevel,
      studyPace: profile.studyPace,
      motivation: profile.motivation,
      strengths: profile.strengths,
      weaknesses: profile.weaknesses,
      learningPreferences: profile.learningPreferences,
      behaviorSignals: profile.behaviorSignals,
      dimensions: profile.dimensions
    }),
    '',
    'Local fallback shape:',
    JSON.stringify(fallbackResources),
    '',
    'Required JSON schema:',
    resourcePackJsonSchema,
    '',
    'Rules:',
    '- Output JSON only, no markdown fences.',
    '- Include exactly one resource object per required id.',
    '- Each resource must have 2-3 sections with 2-4 concise items.',
    '- markdown is optional but should be under 400 characters if present.',
    '- safetyNote must warn when content is generated sample, not official material.',
    '- coachSummary: one sentence coaching focus for the learner.'
  ].join('\n')
});

/**
 * 安全智能体：审核资源包中的事实性、敏感与来源风险。
 */
export const buildSafetyReviewPrompt = ({
  modeId,
  modeName,
  resourcePack,
  language
}: SafetyReviewPromptInput) => ({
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
    'Resource pack to review:',
    JSON.stringify(resourcePack),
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
  weakPriorities: Array<{ dimension: string; reason: string; priority: string }>;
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
  systemPrompt:
    [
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
    'Analyze at most 5 wrong questions per call.',
    'Use short bullet lines.',
    'Quote only very short phrases from passage text.',
    'Avoid repeating full question or passage text.'
  ]
};

const compactText = (value: string, maxLength: number) =>
  value.replace(/\s+/g, ' ').trim().slice(0, maxLength);

export const buildReadingMistakeReviewPrompt = ({ source, test, items }: ReadingMistakePromptInput) => ({
  systemPrompt: readingMistakePromptSpec.systemPrompt,
  userPrompt: [
    'Task: Generate IELTS reading answer explanations for wrong/unanswered questions after submission.',
    `Source: ${source}`,
    `Test: ${test}`,
    '',
    'Wrong/unanswered question items:',
    ...items.slice(0, 5).map(item =>
      [
        `Q${item.number}`,
        `Passage: ${item.passageTitle}`,
        `Type: ${item.questionType}`,
        `Question: ${compactText(item.questionText, 220) || 'N/A'}`,
        `User answer: ${item.userAnswer || '未作答'}`,
        `Correct answer: ${item.correctAnswer}`,
        `Passage excerpt: ${compactText(item.passageText, 700)}`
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
