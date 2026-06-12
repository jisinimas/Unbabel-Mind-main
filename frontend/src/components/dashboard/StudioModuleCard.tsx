'use client';

import type { LucideIcon } from 'lucide-react';
import { ArrowUpRight } from 'lucide-react';
import { FastLink } from '@/components/ui/FastLink';
import { ui } from '@/utils/uiTheme';

type StudioModuleCardProps = {
  icon: LucideIcon;
  eyebrow: string;
  title: string;
  summary: string;
  statusLabel: string;
  statusTone?: 'neutral' | 'ready' | 'pending';
  href: string;
  actionLabel: string;
};

/**
 * 工作台折叠模块入口卡片。
 */
export function StudioModuleCard({
  icon: Icon,
  eyebrow,
  title,
  summary,
  statusLabel,
  statusTone = 'neutral',
  href,
  actionLabel
}: StudioModuleCardProps) {
  const statusClass =
    statusTone === 'ready'
      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
      : statusTone === 'pending'
        ? 'border-amber-200 bg-amber-50 text-amber-700'
        : 'border-slate-200 bg-slate-50 text-slate-600';

  return (
    <FastLink href={href} className={`${ui.card} interactive flex h-full flex-col p-5 hover:border-slate-300`}>
      <div className="flex items-start justify-between gap-3">
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5">
          <Icon className="h-5 w-5 text-emerald-600" />
        </div>
        <span className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${statusClass}`}>{statusLabel}</span>
      </div>

      <p className="mt-4 text-[11px] uppercase tracking-normal text-slate-500">{eyebrow}</p>
      <h3 className="mt-1 text-lg font-semibold text-slate-950">{title}</h3>
      <p className="mt-2 flex-1 text-sm leading-6 text-slate-600">{summary}</p>

      <span className={`${ui.btnPrimary} mt-4 w-full`}>
        {actionLabel}
        <ArrowUpRight className="h-4 w-4" />
      </span>
    </FastLink>
  );
}
