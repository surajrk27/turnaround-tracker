import { MINUTE } from '../domain/schedule';
import type { Task, Turnaround } from '../types';

export const NOW = Date.UTC(2025, 0, 1, 12, 0, 0);
export const at = (n: number) => NOW + n * MINUTE;

export function makeTask(
  id: string,
  dependsOn: string[],
  durationMin: number,
  overrides: Partial<Task> = {},
): Task {
  return {
    id,
    name: id.toUpperCase(),
    crew: 'Crew',
    durationMin,
    dependsOn,
    status: 'pending',
    delayMin: 0,
    ...overrides,
  };
}

export function makeTurnaround(
  tasks: Task[],
  departInMin: number,
  overrides: Partial<Turnaround> = {},
): Turnaround {
  return {
    id: 't1',
    flight: 'AU 1',
    destination: 'Lisbon',
    gate: 'A1',
    aircraft: 'A320',
    onBlocks: NOW,
    scheduledDeparture: at(departInMin),
    tasks,
    events: [],
    ...overrides,
  };
}
