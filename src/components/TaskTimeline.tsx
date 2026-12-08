import type { Schedule } from '../domain/schedule';
import { MINUTE } from '../domain/schedule';
import { formatClock } from '../lib/format';
import type { TaskStatus, Turnaround } from '../types';

interface TaskTimelineProps {
  turnaround: Turnaround;
  schedule: Schedule;
  now: number;
}

const BAR_STYLES: Record<TaskStatus, string> = {
  done: 'bg-emerald-500',
  in_progress: 'bg-sky-500',
  pending: 'bg-slate-400',
};

export function TaskTimeline({ turnaround, schedule, now }: TaskTimelineProps) {
  const windowStart = turnaround.onBlocks;
  const windowEnd = Math.max(turnaround.scheduledDeparture, schedule.readyAt) + 5 * MINUTE;
  const span = windowEnd - windowStart;

  const pct = (ms: number) => Math.min(100, Math.max(0, ((ms - windowStart) / span) * 100));

  return (
    <div aria-hidden="true">
      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white p-3">
        <div className="min-w-[640px]">
          <div className="mb-1 grid grid-cols-[9rem_1fr] gap-3 text-xs text-slate-500">
            <span />
            <div className="flex justify-between">
              <span>{formatClock(windowStart)}</span>
              <span>{formatClock(windowEnd)}</span>
            </div>
          </div>

          {turnaround.tasks.map((task) => {
            const timing = schedule.timings[task.id];
            const left = pct(timing.start);
            const width = Math.max(pct(timing.end) - left, 1);

            return (
              <div key={task.id} className="grid grid-cols-[9rem_1fr] items-center gap-3">
                <span className="truncate text-xs">{task.name}</span>
                <div className="relative h-7 border-b border-slate-100">
                  <div
                    className={`absolute top-1.5 h-4 rounded ${BAR_STYLES[task.status]} ${
                      timing.critical ? 'outline-2 outline-offset-1 outline-rose-600' : ''
                    }`}
                    style={{ left: `${left}%`, width: `${width}%` }}
                  />
                  <span
                    className="absolute inset-y-0 w-px bg-slate-900"
                    style={{ left: `${pct(now)}%` }}
                  />
                  <span
                    className="absolute inset-y-0 w-0.5 bg-rose-600"
                    style={{ left: `${pct(turnaround.scheduledDeparture)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
        <span>Black line: now</span>
        <span>Red line: scheduled departure</span>
        <span>Red outline: critical path</span>
        <span>Green done · Blue running · Grey waiting</span>
      </p>
    </div>
  );
}
