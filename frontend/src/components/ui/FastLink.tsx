'use client';

import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';

type FastLinkProps = Omit<ComponentProps<typeof Link>, 'prefetch'> & {
  children: ReactNode;
  /** 默认开启 Next.js 路由预取 */
  prefetch?: boolean;
};

/**
 * 带预取的 Link 封装，用于工作台卡片等高频跳转。
 */
export function FastLink({ children, prefetch = true, className, ...rest }: FastLinkProps) {
  return (
    <Link prefetch={prefetch} className={className} {...rest}>
      {children}
    </Link>
  );
}
