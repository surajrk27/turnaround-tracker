import { canStartTask, type Schedule } from '../domain/schedule';
import { formatClock } from '../lib/format';
import type { TurnaroundActions } from '../state/TurnaroundContext';
import type { TaskStatus, Turnaround } from '../types';

interface TaskTableProps {
  turnaround: Turnaround;
  schedule: Schedule;
  actions: TurnaroundActions;
}

const STATUS_LABEL: Record<TaskStatus, string> = {
  pending: 'Waiting',
  in_progress: 'In progress',
  done: 'Done',
};

const BUTTON =
  'min-h-9 rounded-md bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700';

export function TaskTable({ turnaround, schedule, actions }: TaskTableProps) {
  const nameOf = (id: string) => turnaround.tasks.find((t) => t.id === id)?.name ?? id;

  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
      <table className="w-full min-w-[560px] text-left text-sm">
        <caption className="sr-only">
          Tasks for {turnaround.flight} with projected times and actions
        </caption>
        <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <th scope="col" className="px-3 py-2 font-medium">Task</th>
            <th scope="col" className="px-3 py-2 font-medium">Crew</th>
            <th scope="col" className="px-3 py-2 font-medium">Projected</th>
            <th scope="col" className="px-3 py-2 font-medium">Status</th>
            <th scope="col" className="px-3 py-2 font-medium">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {turnaround.tasks.map((task) => {
            const timing = schedule.timings[task.id];
            const waitingOn = task.dependsOn
              .filter((id) => turnaround.tasks.find((t) => t.id === id)?.status !== 'done')
              .map(nameOf)
              .join(', ');

            return (
              <tr key={task.id}>
                <th scope="row" className="px-3 py-2 font-medium">
                  {task.name}
                  {timing.critical && (
                    <span className="ml-2 rounded bg-rose-100 px-1.5 py-0.5 text-xs font-semibold text-rose-800">
                      Critical
                    </span>
                  )}
                </th>
                <td className="px-3 py-2 text-slate-600">{task.crew}</td>
                <td className="px-3 py-2 tabular-nums text-slate-600">
                  {formatClock(timing.start)}–{formatClock(timing.end)}
                </td>
                <td className="px-3 py-2">
                  {STATUS_LABEL[task.status]}
                  {task.delayMin > 0 && (
                    <span className="ml-1 text-xs text-amber-800">(+{task.delayMin} min delay)</span>
                  )}
                </td>
                <td className="px-3 py-2">
                  {task.status === 'in_progress' && (
                    <button
                      type="button"
                      className={BUTTON}
                      aria-label={`Complete ${task.name}`}
                      onClick={() => actions.completeTask(turnaround.id, task.id)}
                    >
                      Complete
                    </button>
                  )}
                  {task.status === 'pending' &&
                    (canStartTask(turnaround, task) ? (
                      <button
                        type="button"
                        className={BUTTON}
                        aria-label={`Start ${task.name}`}
                        onClick={() => actions.startTask(turnaround.id, task.id)}
                      >
                        Start
                      </button>
                    ) : (
                      <span className="text-xs text-slate-500">Waiting on {waitingOn}</span>
                    ))}
                  {task.status === 'done' && <span className="text-xs text-slate-400">—</span>}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
