import readingAnswersRaw from './aiReadingGuide/cambridge-ielts-5-test-1-reading-answers.json';
import readingDatasetRaw from './aiReadingGuide/cambridge-ielts-5-test-1-reading.json';
import type {
  AiReadingGuideAlignment,
  AiReadingGuideAnswerFile,
  AiReadingGuideDataset,
  AiReadingGuideQuestionResult,
  AiReadingGuideScore
} from '@/types/aiReadingGuide';

export const aiReadingGuideDataset = readingDatasetRaw as unknown as AiReadingGuideDataset;
export const aiReadingGuideAnswerFile = readingAnswersRaw as unknown as AiReadingGuideAnswerFile;

const normalizeAnswer = (value: string) => value.trim().replace(/\s+/g, ' ').toUpperCase();

const anyOrderQuestionGroups = [[1, 2, 3]];

const getAnyOrderGroupForQuestion = (questionNumber: number) =>
  anyOrderQuestionGroups.find(group => group.includes(questionNumber));

export const getAiReadingGuideAnswerMap = () => {
  const answerGroups = aiReadingGuideAnswerFile.Cambridge_IELTS_5_Test_1_Reading;

  return Object.values(answerGroups).reduce<Record<string, string>>((answers, group) => {
    Object.entries(group.answers).forEach(([number, answer]) => {
      answers[number] = answer;
    });
    return answers;
  }, {});
};

export const getAiReadingGuideEmbeddedAnswerMap = () =>
  aiReadingGuideDataset.passages.reduce<Record<string, string>>((answers, passage) => {
    Object.entries(passage.answers).forEach(([number, answer]) => {
      answers[number] = answer;
    });
    return answers;
  }, {});

export const getAiReadingGuideAlignment = (): AiReadingGuideAlignment => {
  const questionNumbers = aiReadingGuideDataset.passages.flatMap(passage =>
    passage.questions
      .map(question => question.number)
      .filter((number): number is number => typeof number === 'number')
  );
  const answerMap = getAiReadingGuideAnswerMap();
  const embeddedAnswerMap = getAiReadingGuideEmbeddedAnswerMap();
  const issues: string[] = [];

  for (let number = 1; number <= aiReadingGuideDataset.metadata.totalQuestions; number += 1) {
    const key = String(number);
    const fileAnswer = answerMap[key];
    const embeddedAnswer = embeddedAnswerMap[key];

    if (!questionNumbers.includes(number)) issues.push(`Missing question ${number}`);
    if (!fileAnswer) issues.push(`Missing answer file entry ${number}`);
    if (!embeddedAnswer) issues.push(`Missing embedded answer ${number}`);
    if (fileAnswer && embeddedAnswer && normalizeAnswer(fileAnswer) !== normalizeAnswer(embeddedAnswer)) {
      issues.push(`Answer mismatch ${number}`);
    }
  }

  const duplicatedQuestionNumbers = questionNumbers.filter(
    (number, index) => questionNumbers.indexOf(number) !== index
  );

  if (duplicatedQuestionNumbers.length > 0) {
    issues.push(`Duplicated question numbers: ${Array.from(new Set(duplicatedQuestionNumbers)).join(', ')}`);
  }

  return {
    isAligned: issues.length === 0,
    questionCount: questionNumbers.length,
    answerFileCount: Object.keys(answerMap).length,
    embeddedAnswerCount: Object.keys(embeddedAnswerMap).length,
    firstQuestion: Math.min(...questionNumbers),
    lastQuestion: Math.max(...questionNumbers),
    issues,
    passageSummaries: aiReadingGuideDataset.passages.map(passage => {
      const fileAnswerCount = Object.keys(answerMap).filter(number => {
        const parsedNumber = Number(number);
        return parsedNumber >= passage.questionRange[0] && parsedNumber <= passage.questionRange[1];
      }).length;

      return {
        passageNumber: passage.passageNumber,
        title: passage.title,
        questionRange: passage.questionRange,
        recommendedMinutes: passage.recommendedMinutes,
        questionCount: passage.questions.filter(question => typeof question.number === 'number').length,
        answerCount: Object.keys(passage.answers).length,
        fileAnswerCount
      };
    })
  };
};

export const getAiReadingGuideNumberedQuestions = () =>
  aiReadingGuideDataset.passages.flatMap(passage =>
    passage.questions.filter(question => typeof question.number === 'number')
  );

export const gradeAiReadingGuideAnswers = (userAnswers: Record<string, string>): AiReadingGuideScore => {
  const answerMap = getAiReadingGuideAnswerMap();
  const questionNumbers = getAiReadingGuideNumberedQuestions().map(question => String(question.number));
  const results = questionNumbers.reduce<Record<string, AiReadingGuideQuestionResult>>((currentResults, number) => {
    const questionNumber = Number(number);
    const userAnswer = userAnswers[number]?.trim() ?? '';
    const correctAnswer = answerMap[number] ?? '';
    const anyOrderGroup = getAnyOrderGroupForQuestion(questionNumber);
    const normalizedUserAnswer = normalizeAnswer(userAnswer);
    const normalizedCorrectAnswer = normalizeAnswer(correctAnswer);
    const groupCorrectAnswers = anyOrderGroup?.map(item => normalizeAnswer(answerMap[String(item)] ?? '')) ?? [];
    const groupUserAnswers = anyOrderGroup?.map(item => normalizeAnswer(userAnswers[String(item)] ?? '')) ?? [];
    const repeatedUserAnswer =
      Boolean(anyOrderGroup) && normalizedUserAnswer
        ? groupUserAnswers.filter(answer => answer === normalizedUserAnswer).length > 1
        : false;
    const isCorrect = Boolean(
      normalizedUserAnswer &&
        (anyOrderGroup
          ? groupCorrectAnswers.includes(normalizedUserAnswer) && !repeatedUserAnswer
          : normalizedUserAnswer === normalizedCorrectAnswer)
    );

    currentResults[number] = {
      number,
      userAnswer,
      correctAnswer: anyOrderGroup ? groupCorrectAnswers.join(' / ') : correctAnswer,
      isCorrect,
      unanswered: !userAnswer
    };

    return currentResults;
  }, {});

  return {
    score: Object.values(results).filter(result => result.isCorrect).length,
    total: questionNumbers.length,
    results
  };
};
