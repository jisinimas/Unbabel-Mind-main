'use client';

import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import type { ReactNode } from 'react';
import { ui } from '@/utils/uiTheme';

type DashboardStudioPageShellProps = {
  language: 'zh' | 'en';
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
};

/**
 * 工作台子模块完整页通用外壳。
 */
export function DashboardStudioPageShell({
  language,
  eyebrow,
  title,
  description,
  children
}: DashboardStudioPageShellProps) {
  return (
    <ProtectedRoute>
      <main className="app-page min-h-screen text-slate-900">
        <div className={ui.pageInnerWide}>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 transition hover:text-slate-950"
          >
            <ArrowLeft className="h-4 w-4" />
            {language === 'zh' ? '返回工作台' : 'Back to workspace'}
          </Link>

          <header className="mt-5 border-b border-slate-200 pb-5">
            <p className="text-[11px] uppercase tracking-normal text-emerald-700">{eyebrow}</p>
            <h1 className="mt-2 text-3xl font-semibold text-slate-950">{title}</h1>
            <p className="mt-2 max-w-3xl text-sm leading-7 text-slate-600">{description}</p>
          </header>

          {children}
        </div>
      </main>
    </ProtectedRoute>
  );
}
