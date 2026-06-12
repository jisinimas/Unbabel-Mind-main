'use client';

import type { ComponentType, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { usePageTitle } from '@/utils/usePageTitle';
import { ui } from '@/utils/uiTheme';

type IeltsSkillPageShellProps = {
  pageTitle: string;
  eyebrow: string;
  title: string;
  description: string;
  backLabel: string;
  icon: ComponentType<{ className?: string }>;
  children: ReactNode;
};

export function IeltsSkillPageShell({
  pageTitle,
  eyebrow,
  title,
  description,
  backLabel,
  icon: Icon,
  children
}: IeltsSkillPageShellProps) {
  const router = useRouter();
  usePageTitle(pageTitle);

  return (
    <ProtectedRoute>
      <main className={`${ui.page} px-5 py-8`}>
        <div className={ui.pageInnerWide}>
          <header className={`${ui.card} p-6`}>
            <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
              <div className="max-w-3xl">
                <p className="inline-flex items-center gap-2 text-[11px] uppercase tracking-normal text-slate-500">
                  <Icon className="h-4 w-4" />
                  {eyebrow}
                </p>
                <h1 className="mt-2 text-3xl font-semibold text-slate-950">{title}</h1>
                <p className="mt-2 text-sm leading-7 text-slate-600">{description}</p>
              </div>
              <button
                type="button"
                onClick={() => router.push('/dashboard')}
                className={ui.btnSecondary}
              >
                <ArrowLeft className="h-4 w-4" />
                {backLabel}
              </button>
            </div>
          </header>

          {children}
        </div>
      </main>
    </ProtectedRoute>
  );
}
