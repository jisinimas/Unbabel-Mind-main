'use client';

import { FastLink } from '@/components/ui/FastLink';
import type { ExamModeId } from '@/types/learning';

type VocabularySubnavProps = {
  language: 'zh' | 'en';
  mode: ExamModeId;
  active: 'review' | 'collection';
  favoriteCount?: number;
};

/**
 * 词汇复习 / 收藏本 子导航。
 */
export function VocabularySubnav({ language, mode, active, favoriteCount = 0 }: VocabularySubnavProps) {
  const copy =
    language === 'zh'
      ? { review: '百词斩复习', collection: '收藏本', favorites: '收藏' }
      : { review: 'Review', collection: 'Collection', favorites: 'Saved' };

  const base = `/vocabulary`;
  const reviewHref = `${base}/review?mode=${mode}`;
  const collectionHref = `${base}/collection?mode=${mode}`;

  return (
    <nav className="flex flex-wrap gap-2">
      <FastLink
        href={reviewHref}
        className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${
          active === 'review'
            ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
            : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
        }`}
      >
        {copy.review}
      </FastLink>
      <FastLink
        href={collectionHref}
        className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${
          active === 'collection'
            ? 'border-amber-300 bg-amber-50 text-amber-800'
            : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
        }`}
      >
        {copy.collection}
        {favoriteCount > 0 ? (
          <span className="ml-1.5 rounded-full bg-amber-200 px-1.5 py-0.5 text-[11px]">{favoriteCount}</span>
        ) : null}
      </FastLink>
    </nav>
  );
}
