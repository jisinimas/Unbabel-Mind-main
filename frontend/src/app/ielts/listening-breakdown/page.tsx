'use client';

import { Headphones } from 'lucide-react';
import { IeltsSkillPageShell } from '@/components/IeltsSkillPageShell';
import { IeltsListeningBreakdownPanel } from '@/components/IeltsListeningBreakdownPanel';
import { useLanguage } from '@/contexts/LanguageContext';

const getCopy = (language: 'zh' | 'en') =>
  language === 'zh'
    ? {
        pageTitle: 'English Atlas · 雅思听力拆解',
        eyebrow: 'IELTS Listening',
        title: '听力拆解任务选择',
        description: '已把 Cambridge IELTS 4 Test 1 的四段音频、题目、答案与解析整合为可提交练习，并保留音频播放下载入口。',
        back: '返回工作台'
      }
    : {
        pageTitle: 'English Atlas · IELTS Listening Breakdown',
        eyebrow: 'IELTS Listening',
        title: 'Listening breakdown task selection',
        description:
          'Cambridge IELTS 4 Test 1 now combines four audio sections, questions, answers, and explanations into a submit-ready practice set.',
        back: 'Back to studio'
      };

export default function IeltsListeningBreakdownPage() {
  const { language } = useLanguage();
  const copy = getCopy(language);

  return (
    <IeltsSkillPageShell
      pageTitle={copy.pageTitle}
      eyebrow={copy.eyebrow}
      title={copy.title}
      description={copy.description}
      backLabel={copy.back}
      icon={Headphones}
    >
      <IeltsListeningBreakdownPanel language={language} />
    </IeltsSkillPageShell>
  );
}
