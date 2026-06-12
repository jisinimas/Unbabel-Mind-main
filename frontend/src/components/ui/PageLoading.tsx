import { ui } from '@/utils/uiTheme';

type PageLoadingProps = {
  label?: string;
};

/**
 * 全页轻量加载态，与浅色背景一致。
 */
export function PageLoading({ label = 'Loading…' }: PageLoadingProps) {
  return (
    <div className={`${ui.page} flex items-center justify-center`}>
      <p className="text-sm text-slate-500">{label}</p>
    </div>
  );
}
