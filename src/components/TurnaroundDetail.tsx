import { useEffect, useRef } from 'react';
import type { TurnaroundView } from '../domain/schedule';
import { formatClock, formatMinutes } from '../lib/format';
import type { TurnaroundActions } from '../state/TurnaroundContext';
import { ActivityLog } from './ActivityLog';
import { DelayForm } from './DelayForm';
import { StatusBadge } from './StatusBadge';
import { TaskTable } from './TaskTable';
import { TaskTimeline } from './TaskTimeline';

interface TurnaroundDetailProps {
  view: TurnaroundView;
  now: number;
  actions: TurnaroundActions;
  onBack: () => void;
}

export function TurnaroundDetail({ view, now, actions, onBack }: TurnaroundDetailProps) {
  const { turnaround, schedule } = view;
  const headingRef = useRef<HTMLHeadingElement>(null);

  // On phones the detail replaces the list, so move focus to it.
  // On desktop both are visible; stealing focus would break list navigation.
  useEffect(() => {
    const isDesktop =
      typeof window.matchMedia === 'function' && window.matchMedia('(min-width: 1024px)').matches;
    if (!isDesktop) headingRef.current?.focus();
  }, [turnaround.id]);

  const criticalPath = turnaround.tasks
    .filter((t) => schedule.timings[t.id].critical)
    .sort((a, b) => schedule.timings[a.id].start - schedule.timings[b.id].start)
    .map((t) => t.name);

  const openTasks = turnaround.tasks.filter((t) => t.status !== 'done');

  return (
    <article className="space-y-6">
      <div>
        <button
          type="button"
          onClick={onBack}
          className="mb-3 min-h-9 rounded-md border border-slate-300 bg-white px-3 text-sm lg:hidden"
        >
          ← Back to gate board
        </button>

        <div className="flex flex-wrap items-center gap-3">
          <h2 ref={headingRef} tabIndex={-1} className="text-2xl font-bold outline-none">
            {turnaround.flight} to {turnaround.destination}
          </h2>
          <StatusBadge status={schedule.status} />
        </div>
        <p className="text-sm text-slate-600">
          Gate {turnaround.gate} · {turnaround.aircraft}
        </p>
      </div>

      <dl className="grid grid-cols-3 gap-3">
        <div className="rounded-lg border border-slate-200 bg-white p-3">
          <dt className="text-xs text-slate-500">Scheduled departure</dt>
          <dd className="text-lg font-semibold">{formatClock(turnaround.scheduledDeparture)}</dd>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-3">
          <dt className="text-xs text-slate-500">Projected ready</dt>
          <dd className="text-lg font-semibold">{formatClock(schedule.readyAt)}</dd>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-3">
          <dt className="text-xs text-slate-500">Buffer</dt>
          <dd className="text-lg font-semibold">{formatMinutes(schedule.slackMin)}</dd>
        </div>
      </dl>

      {criticalPath.length > 0 && (
        <p className="text-sm">
          <span className="font-semibold">Critical path: </span>
          {criticalPath.join(' → ')}
        </p>
      )}

      <section aria-labelledby="timeline-heading" className="space-y-2">
        <h3 id="timeline-heading" className="text-sm font-semibold">
          Timeline
        </h3>
        <TaskTimeline turnaround={turnaround} schedule={schedule} now={now} />
      </section>

      <section aria-labelledby="tasks-heading" className="space-y-2">
        <h3 id="tasks-heading" className="text-sm font-semibold">
          Tasks
        </h3>
        <TaskTable turnaround={turnaround} schedule={schedule} actions={actions} />
      </section>

      <section aria-labelledby="delay-heading" className="space-y-2">
        <h3 id="delay-heading" className="text-sm font-semibold">
          Report a delay
        </h3>
        <DelayForm
          tasks={openTasks}
          onSubmit={(taskId, minutes, reason) =>
            actions.reportDelay(turnaround.id, taskId, minutes, reason)
          }
        />
      </section>

      <section aria-labelledby="log-heading" className="space-y-2">
        <h3 id="log-heading" className="text-sm font-semibold">
          Activity
        </h3>
        <ActivityLog events={turnaround.events} />
      </section>
    </article>
  );
}
