import type { QuestionBankItem, QuestionBankQuestion } from '@/types/questionBank';

const makeImportedPaperTasks = (examLabel: string): QuestionBankQuestion[] => [
  {
    id: 'writing',
    type: 'essay',
    stem: `${examLabel} 写作任务索引：查看原始 JSON 中 Part I Writing 的题目要求。`,
    skills: ['写作审题', '议论文结构']
  },
  {
    id: 'listening',
    type: 'multiple_choice',
    stem: `${examLabel} 听力任务索引：原始 JSON 包含听力选择题题干与选项，暂未接入音频和答案。`,
    skills: ['听力定位', '选项预判']
  },
  {
    id: 'reading',
    type: 'multiple_choice',
    stem: `${examLabel} 阅读任务索引：原始 JSON 包含阅读题干与选项，后续可继续拆分为可作答题库。`,
    skills: ['阅读定位', '同义替换', '篇章理解']
  },
  {
    id: 'translation',
    type: 'translation',
    stem: `${examLabel} 翻译任务索引：查看原始 JSON 中 Translation 部分文本。`,
    skills: ['翻译表达', '句式转换']
  }
];

export const cetImportedQuestionBankItems: QuestionBankItem[] = [
  {
    id: 'cet4-2025-06-set1-mineru',
    exam: 'cet4',
    section: 'quiz',
    title: '四级真题索引｜2025 年 6 月第 1 套',
    source: 'local-import',
    year: 2025,
    difficulty: 'standard',
    estimatedMinutes: 30,
    skills: ['四级真题', '写作', '听力', '阅读', '翻译', '本地导入'],
    passage:
      '2025 年 6 月大学英语四级考试真题（第 1 套）。文件由 MinerU 从 PDF 抽取为 JSON，包含 Part I Writing、Part II Listening Comprehension、阅读理解与翻译等页面文本块。',
    resourcePath: '/static/question-bank/cet46/cet4-2025-06-set1-mineru.json',
    resourceLabel: 'MinerU JSON',
    importNote: '本资源为原始 PDF 抽取 JSON，已接入四级板块作为真题索引；答案、音频和逐题判分仍需后续结构化。',
    questions: makeImportedPaperTasks('四级 2025 年 6 月第 1 套'),
    safetyNote: '本地导入的四六级真题 JSON，仅用于学习资源索引与后续题库结构化，不声称为官方授权在线题库。'
  },
  {
    id: 'cet4-2025-12-set1-mineru',
    exam: 'cet4',
    section: 'quiz',
    title: '四级真题索引｜2025 年 12 月第 1 套',
    source: 'local-import',
    year: 2025,
    difficulty: 'standard',
    estimatedMinutes: 30,
    skills: ['四级真题', '写作', '听力', '阅读', '翻译', '本地导入'],
    passage:
      '2025 年 12 月大学英语四级考试真题（第 1 套）。文件由 MinerU 从 PDF 抽取为 JSON，包含学生会工作建议写作、听力选择题、阅读与翻译等页面文本块。',
    resourcePath: '/static/question-bank/cet46/cet4-2025-12-set1-mineru.json',
    resourceLabel: 'MinerU JSON',
    importNote: '本资源为原始 PDF 抽取 JSON，已接入四级板块作为真题索引；答案、音频和逐题判分仍需后续结构化。',
    questions: makeImportedPaperTasks('四级 2025 年 12 月第 1 套'),
    safetyNote: '本地导入的四六级真题 JSON，仅用于学习资源索引与后续题库结构化，不声称为官方授权在线题库。'
  },
  {
    id: 'cet6-2025-06-set1-mineru',
    exam: 'cet6',
    section: 'quiz',
    title: '六级真题索引｜2025 年 6 月第 1 套',
    source: 'local-import',
    year: 2025,
    difficulty: 'advanced',
    estimatedMinutes: 35,
    skills: ['六级真题', '写作', '听力', '阅读', '翻译', '本地导入'],
    passage:
      '2025 年 6 月大学英语六级考试真题（第 1 套）。文件由 MinerU 从 PDF 抽取为 JSON，包含社交媒体责任使用写作、听力长对话/篇章、阅读与翻译等页面文本块。',
    resourcePath: '/static/question-bank/cet46/cet6-2025-06-set1-mineru.json',
    resourceLabel: 'MinerU JSON',
    importNote: '本资源为原始 PDF 抽取 JSON，已按内容标题归入六级板块；答案、音频和逐题判分仍需后续结构化。',
    questions: makeImportedPaperTasks('六级 2025 年 6 月第 1 套'),
    safetyNote: '本地导入的四六级真题 JSON，仅用于学习资源索引与后续题库结构化，不声称为官方授权在线题库。'
  },
  {
    id: 'cet6-2025-12-set1-mineru',
    exam: 'cet6',
    section: 'quiz',
    title: '六级真题索引｜2025 年 12 月第 1 套',
    source: 'local-import',
    year: 2025,
    difficulty: 'advanced',
    estimatedMinutes: 35,
    skills: ['六级真题', '写作', '听力', '阅读', '翻译', '本地导入'],
    passage:
      '2025 年 12 月大学英语六级考试真题（第 1 套）。文件由 MinerU 从 PDF 抽取为 JSON，包含中国梦与青年自我价值主题写作、听力、阅读与翻译等页面文本块。',
    resourcePath: '/static/question-bank/cet46/cet6-2025-12-set1-mineru.json',
    resourceLabel: 'MinerU JSON',
    importNote: '本资源为原始 PDF 抽取 JSON，已接入六级板块作为真题索引；答案、音频和逐题判分仍需后续结构化。',
    questions: makeImportedPaperTasks('六级 2025 年 12 月第 1 套'),
    safetyNote: '本地导入的四六级真题 JSON，仅用于学习资源索引与后续题库结构化，不声称为官方授权在线题库。'
  }
];
