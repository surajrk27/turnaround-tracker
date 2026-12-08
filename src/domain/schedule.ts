import type { Task, Turnaround, TurnaroundStatus } from '../types';

export const MINUTE = 60_000;
export const AT_RISK_BUFFER_MIN = 10;

export interface TaskTiming {
  start: number;
  end: number;
  slackMs: number;
  critical: boolean;
}

export interface Schedule {
  timings: Record<string, TaskTiming>;
  readyAt: number;
  slackMin: number;
  status: TurnaroundStatus;
  doneCount: number;
}

export interface TurnaroundView {
  turnaround: Turnaround;
  schedule: Schedule;
}

export function sortTasks(tasks: Task[]): Task[] {
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const marks = new Map<string, 'visiting' | 'done'>();
  const sorted: Task[] = [];

  const visit = (task: Task) => {
    const mark = marks.get(task.id);
    if (mark === 'done') return;
    if (mark === 'visiting') throw new Error(`Dependency cycle at task "${task.id}"`);

    marks.set(task.id, 'visiting');
    for (const depId of task.dependsOn) {
      const dep = byId.get(depId);
      if (!dep) throw new Error(`Task "${task.id}" depends on unknown task "${depId}"`);
      visit(dep);
    }
    marks.set(task.id, 'done');
    sorted.push(task);
  };

  tasks.forEach(visit);
  return sorted;
}

export function canStartTask(turnaround: Turnaround, task: Task): boolean {
  if (task.status !== 'pending') return false;
  return task.dependsOn.every(
    (id) => turnaround.tasks.find((t) => t.id === id)?.status === 'done',
  );
}

export function computeSchedule(turnaround: Turnaround, now: number): Schedule {
  const { tasks, onBlocks, scheduledDeparture } = turnaround;
  const order = sortTasks(tasks);
  const span: Record<string, { start: number; end: number }> = {};

  for (const task of order) {
    const duration = (task.durationMin + task.delayMin) * MINUTE;

    if (task.status === 'done') {
      const start = task.actualStart ?? onBlocks;
      span[task.id] = { start, end: task.actualEnd ?? start };
    } else if (task.status === 'in_progress') {
      const start = task.actualStart ?? now;
      span[task.id] = { start, end: Math.max(start + duration, now) };
    } else {
      const depEnds = task.dependsOn.map((id) => span[id].end);
      const start = Math.max(onBlocks, now, ...depEnds);
      span[task.id] = { start, end: start + duration };
    }
  }

  const successors = new Map<string, string[]>();
  for (const task of tasks) {
    for (const depId of task.dependsOn) {
      successors.set(depId, [...(successors.get(depId) ?? []), task.id]);
    }
  }

  const latestStart: Record<string, number> = {};
  const slackMs: Record<string, number> = {};
  for (const task of [...order].reverse()) {
    const { start, end } = span[task.id];
    const next = successors.get(task.id) ?? [];
    const latestFinish = next.length
      ? Math.min(...next.map((id) => latestStart[id]))
      : scheduledDeparture;
    latestStart[task.id] = latestFinish - (end - start);
    slackMs[task.id] = latestFinish - end;
  }

  const open = tasks.filter((t) => t.status !== 'done');
  const minOpenSlack = open.length ? Math.min(...open.map((t) => slackMs[t.id])) : 0;

  const timings: Record<string, TaskTiming> = {};
  for (const task of tasks) {
    timings[task.id] = {
      ...span[task.id],
      slackMs: slackMs[task.id],
      critical: task.status !== 'done' && slackMs[task.id] === minOpenSlack,
    };
  }

  const readyAt = Math.max(...Object.values(span).map((s) => s.end));
  const bufferMs = scheduledDeparture - readyAt;
  const doneCount = tasks.filter((t) => t.status === 'done').length;

  let status: TurnaroundStatus;
  if (bufferMs < 0) status = 'delayed';
  else if (doneCount === tasks.length) status = 'ready';
  else if (bufferMs < AT_RISK_BUFFER_MIN * MINUTE) status = 'at_risk';
  else status = 'on_track';

  return { timings, readyAt, slackMin: Math.floor(bufferMs / MINUTE), status, doneCount };
}

export function buildView(turnaround: Turnaround, now: number): TurnaroundView {
  return { turnaround, schedule: computeSchedule(turnaround, now) };
}
