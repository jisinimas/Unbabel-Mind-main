'use client';

import { IeltsListeningPracticePanel } from '@/components/IeltsListeningPracticePanel';

type IeltsListeningBreakdownPanelProps = {
  language: 'zh' | 'en';
};

export function IeltsListeningBreakdownPanel({ language }: IeltsListeningBreakdownPanelProps) {
  return <IeltsListeningPracticePanel language={language} />;
}
