'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { VocabularyReviewPanel } from '@/components/VocabularyReviewPanel';
import { useLanguage } from '@/contexts/LanguageContext';
import { normalizeExamMode } from '@/data/englishLearning';
import { hasVocabularyDeck } from '@/data/vocabulary';
import { PageLoading } from '@/components/ui/PageLoading';
import { usePageTitle } from '@/utils/usePageTitle';

const VocabularyReviewPageContent = () => {
  const searchParams = useSearchParams();
  const { language } = useLanguage();
  const mode = normalizeExamMode(searchParams.get('mode') ?? 'cet4');

  usePageTitle(
    language === 'zh' ? 'English Atlas · 词汇卡组复习' : 'English Atlas · Vocabulary review'
  );

  if (!hasVocabularyDeck(mode)) {
    return <VocabularyReviewPanel language={language} mode={mode} />;
  }

  return <VocabularyReviewPanel language={language} mode={mode} />;
};

export default function VocabularyReviewPage() {
  return (
    <ProtectedRoute>
      <Suspense fallback={<PageLoading label="Loading vocabulary deck…" />}>
        <VocabularyReviewPageContent />
      </Suspense>
    </ProtectedRoute>
  );
}
