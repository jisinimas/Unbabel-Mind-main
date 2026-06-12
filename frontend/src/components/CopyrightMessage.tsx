'use client';

import { useRouter } from 'next/navigation';
import { BookOpen, Info } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

type QuizType = 'writing' | 'reading' | 'listening' | 'speaking';

const quizTypeLabels: Record<'zh' | 'en', Record<QuizType, string>> = {
  zh: {
    writing: '写作',
    reading: '阅读',
    listening: '听力',
    speaking: '口语'
  },
  en: {
    writing: 'Writing',
    reading: 'Reading',
    listening: 'Listening',
    speaking: 'Speaking'
  }
};

const getCopy = (language: 'zh' | 'en') =>
  language === 'zh'
    ? {
        title: '内容暂未收录',
        subtitle: (typeLabel: string) => `系统中暂无此${typeLabel}题目内容。`,
        copyrightTitle: '版权说明',
        copyrightBody:
          '因版权限制，本项目无法直接将官方真题上传至 GitHub。如需使用官方题目，请自行从 IELTS 官网下载并按指南导入系统。',
        detailsTitle: '题目信息',
        typeLabel: '类型',
        quizIdLabel: '套题 ID',
        questionTypeLabel: '题型编号',
        viewGuide: '查看题目导入指南',
        backDashboard: '返回工作台',
        footer:
          '这是向系统中添加新题目的标准方式。请阅读指南，了解如何创建并导入自定义题库内容。'
      }
    : {
        title: 'Content Not Available',
        subtitle: (typeLabel: string) => `This ${typeLabel.toLowerCase()} quiz content is not currently available in our system.`,
        copyrightTitle: 'For Copyright Reasons',
        copyrightBody:
          'Due to copyright restrictions, we cannot upload official questions to GitHub directly. Download them from the IELTS website and add them to the system yourself.',
        detailsTitle: 'Quiz Details',
        typeLabel: 'Type',
        quizIdLabel: 'Quiz ID',
        questionTypeLabel: 'Question Type',
        viewGuide: 'View Quiz Creation Guide',
        backDashboard: 'Back to Dashboard',
        footer:
          'This is the standard way to add new quizzes to the system. Follow the guide to learn how to create and contribute your own quiz content.'
      };

/**
 * 官方题库缺失时的版权说明页（阅读 / 听力 / 口语等）。
 */
export default function CopyrightMessage({
  quizType,
  quizId,
  questionType
}: {
  quizType: QuizType;
  quizId: string;
  questionType: string;
}) {
  const router = useRouter();
  const { language } = useLanguage();
  const copy = getCopy(language);
  const typeLabel = quizTypeLabels[language][quizType] ?? quizType;

  const handleGuideClick = () => window.open('/QUIZ_CREATION_GUIDE.html', '_blank');

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="w-full max-w-2xl rounded-2xl bg-white p-8 text-center shadow-xl">
        <div className="mb-6">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-blue-100">
            <Info className="h-8 w-8 text-blue-600" />
          </div>
          <h1 className="mb-2 text-2xl font-bold text-gray-800">{copy.title}</h1>
          <p className="text-gray-600">{copy.subtitle(typeLabel)}</p>
        </div>

        <div className="mb-6 rounded-lg border border-blue-200 bg-blue-50 p-6">
          <h2 className="mb-3 flex items-center justify-center text-lg font-semibold text-blue-800">
            <BookOpen className="mr-2 h-5 w-5" />
            {copy.copyrightTitle}
          </h2>
          <p className="mb-4 text-blue-700">{copy.copyrightBody}</p>
          <div className="text-sm text-blue-600">
            <p className="mb-2">
              <strong>{copy.detailsTitle}:</strong>
            </p>
            <p>
              {copy.typeLabel}: {typeLabel}
            </p>
            <p>
              {copy.quizIdLabel}: {quizId}
            </p>
            <p>
              {copy.questionTypeLabel}: {questionType}
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <button
            type="button"
            onClick={handleGuideClick}
            className="flex w-full items-center justify-center rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white transition-colors hover:bg-blue-700"
          >
            <BookOpen className="mr-2 h-5 w-5" />
            {copy.viewGuide}
          </button>
          <button
            type="button"
            onClick={() => router.push('/dashboard')}
            className="w-full rounded-lg bg-gray-100 px-6 py-3 font-semibold text-gray-700 transition-colors hover:bg-gray-200"
          >
            {copy.backDashboard}
          </button>
        </div>

        <div className="mt-6 border-t border-gray-200 pt-4">
          <p className="text-xs text-gray-500">{copy.footer}</p>
        </div>
      </div>
    </div>
  );
}
