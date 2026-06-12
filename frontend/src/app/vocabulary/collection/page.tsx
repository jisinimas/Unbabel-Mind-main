'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { VocabularyCollectionPanel } from '@/components/VocabularyCollectionPanel';
import { PageLoading } from '@/components/ui/PageLoading';
import { useLanguage } from '@/contexts/LanguageContext';
import { normalizeExamMode } from '@/data/englishLearning';
import { usePageTitle } from '@/utils/usePageTitle';

const VocabularyCollectionPageContent = () => {
  const searchParams = useSearchParams();
  const { language } = useLanguage();
  const mode = normalizeExamMode(searchParams.get('mode') ?? 'cet4');

  usePageTitle(
    language === 'zh' ? 'English Atlas · 词汇收藏本' : 'English Atlas · Vocabulary collection'
  );

  return <VocabularyCollectionPanel language={language} mode={mode} />;
};

export default function VocabularyCollectionPage() {
  return (
    <ProtectedRoute>
      <Suspense fallback={<PageLoading label="Loading collection…" />}>
        <VocabularyCollectionPageContent />
      </Suspense>
    </ProtectedRoute>
  );
}
