import type { TurnaroundStatus } from '../types';

const STYLES: Record<TurnaroundStatus, { label: string; symbol: string; className: string }> = {
  delayed: { label: 'Delayed', symbol: '▲', className: 'bg-rose-100 text-rose-800 ring-rose-300' },
  at_risk: { label: 'At risk', symbol: '◆', className: 'bg-amber-100 text-amber-900 ring-amber-300' },
  on_track: { label: 'On track', symbol: '●', className: 'bg-emerald-100 text-emerald-800 ring-emerald-300' },
  ready: { label: 'Ready', symbol: '✓', className: 'bg-sky-100 text-sky-800 ring-sky-300' },
};

export function StatusBadge({ status }: { status: TurnaroundStatus }) {
  const { label, symbol, className } = STYLES[status];
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${className}`}
    >
      <span aria-hidden="true">{symbol}</span>
      {label}
    </span>
  );
}
