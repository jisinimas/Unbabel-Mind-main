'use client';

import { BookOpenCheck } from 'lucide-react';
import { IeltsSkillPageShell } from '@/components/IeltsSkillPageShell';
import { IeltsReadingGuidePanel } from '@/components/IeltsReadingGuidePanel';
import { useLanguage } from '@/contexts/LanguageContext';

const getCopy = (language: 'zh' | 'en') =>
  language === 'zh'
    ? {
        pageTitle: 'English Atlas · 雅思阅读精讲',
        eyebrow: 'IELTS Reading',
        title: '阅读精讲任务选择',
        description: '从已接入的 Cambridge IELTS 阅读题库中选择任务，进入考试式作答，再在提交后查看答案与得分。',
        back: '返回工作台'
      }
    : {
        pageTitle: 'English Atlas · IELTS Reading Guide',
        eyebrow: 'IELTS Reading',
        title: 'Reading breakdown task selection',
        description:
          'Choose an imported Cambridge IELTS reading task, complete it like an exam, then review answers and score after submission.',
        back: 'Back to studio'
      };

export default function IeltsReadingGuidePage() {
  const { language } = useLanguage();
  const copy = getCopy(language);

  return (
    <IeltsSkillPageShell
      pageTitle={copy.pageTitle}
      eyebrow={copy.eyebrow}
      title={copy.title}
      description={copy.description}
      backLabel={copy.back}
      icon={BookOpenCheck}
    >
      <IeltsReadingGuidePanel language={language} />
    </IeltsSkillPageShell>
  );
}
