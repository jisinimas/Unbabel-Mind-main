import section1 from '@/data/ieltsListeningPractice/cambridge-4-test-1-section-1.json';
import section2 from '@/data/ieltsListeningPractice/cambridge-4-test-1-section-2.json';
import section3 from '@/data/ieltsListeningPractice/cambridge-4-test-1-section-3.json';
import section4 from '@/data/ieltsListeningPractice/cambridge-4-test-1-section-4.json';

export type IeltsListeningQuestionType = 'fill_blank' | 'single_choice' | 'matching';

export type IeltsListeningOption = {
  id: string;
  text: string;
};

export type IeltsListeningQuestion = {
  id: number;
  questionText: string;
  questionType: IeltsListeningQuestionType;
  options: IeltsListeningOption[];
  answer: string;
  originalLocation: string;
  analysis: string;
  commonMistakes: string;
};

export type IeltsListeningPractice = {
  id: string;
  bookId: string;
  test: number;
  section: number;
  title: string;
  scene: string;
  questionTypeLabel: string;
  totalQuestions: number;
  difficulty: string;
  corePoints: string;
  wordLimit: string;
  transcript: Array<{
    speaker: string;
    original: string;
    translation: string;
  }>;
  questions: IeltsListeningQuestion[];
  tips: string[];
};

type RawListeningPractice = {
  exam_basic_info: {
    title: string;
    scene: string;
    question_type: string;
    total_questions: number;
    difficulty: string;
    core_examination_points: string;
    word_limit: string;
  };
  full_listening_text_with_translation: Array<{
    speaker: string;
    original: string;
    translation: string;
  }>;
  official_exam_questions: Array<{
    id: number;
    question_text: string;
  }>;
  answers_and_detailed_analysis: Array<{
    id: number;
    standard_answer: string;
    original_location: string;
    analysis: string;
    common_mistakes: string;
  }>;
  core_listening_tips: string[];
};

const rawPractices = [section1, section2, section3, section4] as RawListeningPractice[];

const extractOptions = (questionText: string): IeltsListeningOption[] => {
  const optionBlock = questionText.match(/\(([^()]+)\)\s*$/)?.[1];
  if (!optionBlock) return [];

  return optionBlock
    .split(/\s+(?=[A-E]\.\s*)/)
    .map(chunk => chunk.match(/^([A-E])\.\s*(.+)$/))
    .filter((match): match is RegExpMatchArray => Boolean(match))
    .map(match => ({
      id: match[1],
      text: match[2].trim()
    }));
};

const getQuestionType = (
  questionText: string,
  answer: string,
  options = extractOptions(questionText)
): IeltsListeningQuestionType => {
  if (options.length >= 2 && /^[A-E]$/i.test(answer.trim())) {
    return questionText.includes(': ______') && options.length >= 4 ? 'matching' : 'single_choice';
  }

  return 'fill_blank';
};

export const normalizeListeningAnswer = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/\b(\d+)(st|nd|rd|th)\b/g, '$1')
    .replace(/[“”"']/g, '')
    .replace(/[.,，。;；:：!?！？]/g, '')
    .replace(/\s+/g, ' ');

export const isIeltsListeningAnswerCorrect = (userAnswer: string, correctAnswer: string) =>
  correctAnswer
    .split('/')
    .map(answer => normalizeListeningAnswer(answer))
    .filter(Boolean)
    .includes(normalizeListeningAnswer(userAnswer));

const buildPractice = (raw: RawListeningPractice, index: number): IeltsListeningPractice => {
  const answers = new Map(raw.answers_and_detailed_analysis.map(answer => [answer.id, answer]));
  const section = index + 1;

  return {
    id: `cambridge-4-test-1-section-${section}`,
    bookId: 'cambridge-4',
    test: 1,
    section,
    title: raw.exam_basic_info.title,
    scene: raw.exam_basic_info.scene,
    questionTypeLabel: raw.exam_basic_info.question_type,
    totalQuestions: raw.exam_basic_info.total_questions,
    difficulty: raw.exam_basic_info.difficulty,
    corePoints: raw.exam_basic_info.core_examination_points,
    wordLimit: raw.exam_basic_info.word_limit,
    transcript: raw.full_listening_text_with_translation,
    questions: raw.official_exam_questions.map((question, questionIndex, questions) => {
      const answer = answers.get(question.id);
      const standardAnswer = answer?.standard_answer ?? '';
      const directOptions = extractOptions(question.question_text);
      const previousOptions = [...questions]
        .slice(0, questionIndex)
        .reverse()
        .map(item => extractOptions(item.question_text))
        .find(options => options.length >= 2);
      const options = directOptions.length ? directOptions : /^[A-E]$/i.test(standardAnswer) ? previousOptions ?? [] : [];

      return {
        id: question.id,
        questionText: question.question_text,
        questionType: getQuestionType(question.question_text, standardAnswer, options),
        options,
        answer: standardAnswer,
        originalLocation: answer?.original_location ?? '',
        analysis: answer?.analysis ?? '',
        commonMistakes: answer?.common_mistakes ?? ''
      };
    }),
    tips: raw.core_listening_tips
  };
};

export const ieltsListeningPractices = rawPractices.map(buildPractice);

export const getIeltsListeningPracticeByTrackId = (trackId: string) =>
  ieltsListeningPractices.find(practice => practice.id === trackId) ?? null;
