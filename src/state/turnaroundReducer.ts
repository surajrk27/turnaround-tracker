import { canStartTask } from '../domain/schedule';
import type { Task, Turnaround } from '../types';

export interface State {
  status: 'loading' | 'ready' | 'error';
  turnarounds: Turnaround[];
  error: string | null;
}

export type Action =
  | { type: 'load/start' }
  | { type: 'load/success'; payload: Turnaround[] }
  | { type: 'load/error'; message: string }
  | { type: 'task/start'; turnaroundId: string; taskId: string; at: number }
  | { type: 'task/complete'; turnaroundId: string; taskId: string; at: number }
  | {
      type: 'task/delay';
      turnaroundId: string;
      taskId: string;
      minutes: number;
      reason: string;
      at: number;
    };

export const initialState: State = { status: 'loading', turnarounds: [], error: null };

function updateTurnaround(
  state: State,
  id: string,
  update: (t: Turnaround) => Turnaround,
): State {
  let changed = false;
  const turnarounds = state.turnarounds.map((t) => {
    if (t.id !== id) return t;
    const next = update(t);
    if (next !== t) changed = true;
    return next;
  });
  return changed ? { ...state, turnarounds } : state;
}

function withTask(
  turnaround: Turnaround,
  taskId: string,
  at: number,
  change: (task: Task) => { task: Task; message: string } | null,
): Turnaround {
  const current = turnaround.tasks.find((t) => t.id === taskId);
  if (!current) return turnaround;

  const result = change(current);
  if (!result) return turnaround;

  return {
    ...turnaround,
    tasks: turnaround.tasks.map((t) => (t.id === taskId ? result.task : t)),
    events: [{ at, message: result.message }, ...turnaround.events],
  };
}

export function turnaroundReducer(state: State, action: Action): State {
  switch (action.type) {
    case 'load/start':
      return { ...state, status: 'loading', error: null };

    case 'load/success':
      return { status: 'ready', turnarounds: action.payload, error: null };

    case 'load/error':
      return { ...state, status: 'error', error: action.message };

    case 'task/start':
      return updateTurnaround(state, action.turnaroundId, (t) =>
        withTask(t, action.taskId, action.at, (task) =>
          canStartTask(t, task)
            ? {
                task: { ...task, status: 'in_progress', actualStart: action.at },
                message: `${task.name} started`,
              }
            : null,
        ),
      );

    case 'task/complete':
      return updateTurnaround(state, action.turnaroundId, (t) =>
        withTask(t, action.taskId, action.at, (task) =>
          task.status === 'in_progress'
            ? {
                task: { ...task, status: 'done', actualEnd: action.at },
                message: `${task.name} completed`,
              }
            : null,
        ),
      );

    case 'task/delay':
      return updateTurnaround(state, action.turnaroundId, (t) =>
        withTask(t, action.taskId, action.at, (task) =>
          task.status !== 'done' && Number.isInteger(action.minutes) && action.minutes > 0
            ? {
                task: { ...task, delayMin: task.delayMin + action.minutes },
                message: `${task.name} delayed +${action.minutes} min (${action.reason})`,
              }
            : null,
        ),
      );

    default:
      return state;
  }
}
