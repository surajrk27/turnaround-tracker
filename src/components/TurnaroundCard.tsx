import type { TurnaroundView } from '../domain/schedule';
import { formatClock, formatMinutes } from '../lib/format';
import { StatusBadge } from './StatusBadge';

interface TurnaroundCardProps {
  view: TurnaroundView;
  selected: boolean;
  onSelect: () => void;
}

export function TurnaroundCard({ view, selected, onSelect }: TurnaroundCardProps) {
  const { turnaround: t, schedule } = view;
  const total = t.tasks.length;

  return (
    <button
      type="button"
      id={`card-${t.id}`}
      onClick={onSelect}
      aria-current={selected ? 'true' : undefined}
      className={`w-full rounded-lg border p-4 text-left transition-colors ${
        selected
          ? 'border-slate-900 bg-white ring-1 ring-slate-900'
          : 'border-slate-200 bg-white hover:border-slate-400'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-base font-semibold">{t.flight}</p>
          <p className="text-sm text-slate-600">
            Gate {t.gate} · {t.aircraft} · to {t.destination}
          </p>
        </div>
        <StatusBadge status={schedule.status} />
      </div>

      <dl className="mt-3 flex items-center justify-between text-sm">
        <div>
          <dt className="text-xs text-slate-500">Departs</dt>
          <dd className="font-medium">{formatClock(t.scheduledDeparture)}</dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">Buffer</dt>
          <dd className="font-medium">{formatMinutes(schedule.slackMin)}</dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">Tasks</dt>
          <dd className="font-medium">
            {schedule.doneCount}/{total}
          </dd>
        </div>
      </dl>

      <div
        className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-200"
        role="progressbar"
        aria-label={`${t.flight} task progress`}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={schedule.doneCount}
      >
        <div
          className="h-full bg-slate-700"
          style={{ width: `${(schedule.doneCount / total) * 100}%` }}
        />
      </div>
    </button>
  );
}
