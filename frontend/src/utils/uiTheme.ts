/**
 * 全局浅色 UI 语义化样式，减少页面间重复 class 并保持交互一致。
 */
export const ui = {
  page: 'app-page min-h-screen text-slate-900',
  pageInner: 'mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-8',
  pageInnerWide: 'mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8',
  stack: 'space-y-5 sm:space-y-6',

  card: 'surface-card',
  panel: 'surface-panel',
  muted: 'surface-muted',

  headingEyebrow: 'text-[11px] font-medium uppercase tracking-wide text-slate-500',
  headingTitle: 'text-2xl font-semibold text-slate-950 sm:text-3xl',
  bodyText: 'text-sm leading-7 text-slate-600',

  iconBtn:
    'interactive inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-950',
  btnPrimary:
    'interactive inline-flex items-center justify-center gap-2 rounded-lg bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50',
  btnSecondary:
    'interactive inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50',
  btnGhost:
    'interactive inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-950',

  statChip: 'rounded-lg border border-slate-200 bg-white px-3 py-2',
  statLabel: 'text-[11px] font-medium uppercase tracking-wide text-slate-500',
  statValue: 'text-lg font-semibold text-slate-950',

  input:
    'w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-slate-400 focus:border-sky-400 focus:ring-2 focus:ring-sky-500/20',
  textarea:
    'w-full rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm leading-7 text-slate-900 outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-slate-400 focus:border-sky-400 focus:ring-2 focus:ring-sky-500/20',

  highlight: 'rounded-sm bg-sky-100 px-0.5 text-sky-950',
  progressTrack: 'h-1.5 overflow-hidden rounded-full bg-slate-100',
  progressFill: 'h-full rounded-full bg-gradient-to-r from-sky-500 to-emerald-500 transition-[width] duration-200 ease-out'
} as const;
