'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

/**
 * 预取一组路由，降低 Dashboard 卡片点击后的等待时间。
 */
export const usePrefetchRoutes = (hrefs: string[]) => {
  const router = useRouter();

  useEffect(() => {
    const unique = [...new Set(hrefs.filter(Boolean))];
    unique.forEach(href => {
      try {
        router.prefetch(href);
      } catch {
        // ignore prefetch failures in unsupported environments
      }
    });
  }, [router, hrefs]);
};
