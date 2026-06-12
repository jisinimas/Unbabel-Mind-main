'use client';

import type { ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { Home } from 'lucide-react';
import { ui } from '@/utils/uiTheme';

type PracticeStat = {
  label: string;
  value: ReactNode;
  icon?: ReactNode;
};

type PracticePageShellProps = {
  backHref?: string;
  eyebrow: string;
  title: string;
  subtitle?: string;
  stats?: PracticeStat[];
  children: ReactNode;
};

/**
 * 阅读 / 听力 / 写作 / 口语练习页统一浅色外壳。
 */
export function PracticePageShell({
  backHref = '/dashboard',
  eyebrow,
  title,
  subtitle,
  stats = [],
  children
}: PracticePageShellProps) {
  const router = useRouter();

  return (
    <div className={ui.page}>
      <div className={`${ui.pageInner} ${ui.stack}`}>
        <header className={`${ui.card} p-5 sm:p-6`}>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-3">
              <button
                type="button"
                onClick={() => router.push(backHref)}
                className={ui.iconBtn}
                aria-label="Back"
              >
                <Home className="h-5 w-5" />
              </button>
              <div>
                <p className={ui.headingEyebrow}>{eyebrow}</p>
                <h1 className="mt-1 text-2xl font-semibold text-slate-950">{title}</h1>
                {subtitle ? <p className="mt-1 text-sm text-slate-600">{subtitle}</p> : null}
              </div>
            </div>

            {stats.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {stats.map(stat => (
                  <div key={stat.label} className={`${ui.statChip} flex items-center gap-2`}>
                    {stat.icon}
                    <div>
                      <p className={ui.statLabel}>{stat.label}</p>
                      <div className={ui.statValue}>{stat.value}</div>
                    </div>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        </header>

        {children}
      </div>
    </div>
  );
}
