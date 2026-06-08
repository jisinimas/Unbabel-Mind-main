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
        description: '从已接入的 Cambridge IELTS 听力音频中选择套册、Test 和 Section，直接播放或下载音频。',
        back: '返回工作台'
      }
    : {
        pageTitle: 'English Atlas · IELTS Listening Breakdown',
        eyebrow: 'IELTS Listening',
        title: 'Listening breakdown task selection',
        description: 'Choose an imported Cambridge IELTS listening book, test, and section, then play or download the audio.',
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
