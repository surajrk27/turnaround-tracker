import { computeSchedule, MINUTE } from '../domain/schedule';
import type { Task, Turnaround } from '../types';

type Template = Pick<Task, 'id' | 'name' | 'crew' | 'durationMin' | 'dependsOn'>;

const TEMPLATE: Template[] = [
  { id: 'chocks', name: 'Chocks & bridge', crew: 'Ramp A', durationMin: 3, dependsOn: [] },
  { id: 'deplane', name: 'Deplaning', crew: 'Gate staff', durationMin: 10, dependsOn: ['chocks'] },
  { id: 'unload', name: 'Baggage unload', crew: 'Baggage 1', durationMin: 15, dependsOn: ['chocks'] },
  { id: 'fuel', name: 'Refueling', crew: 'Fuel truck 2', durationMin: 20, dependsOn: ['chocks'] },
  { id: 'clean', name: 'Cabin cleaning', crew: 'Cleaning', durationMin: 12, dependsOn: ['deplane'] },
  { id: 'catering', name: 'Catering', crew: 'Catering 4', durationMin: 15, dependsOn: ['deplane'] },
  { id: 'load', name: 'Baggage load', crew: 'Baggage 1', durationMin: 15, dependsOn: ['unload'] },
  { id: 'board', name: 'Boarding', crew: 'Gate staff', durationMin: 20, dependsOn: ['clean', 'catering'] },
  { id: 'checks', name: 'Final checks', crew: 'Ramp A', durationMin: 5, dependsOn: ['board', 'load', 'fuel'] },
];

interface Spec {
  id: string;
  flight: string;
  destination: string;
  gate: string;
  aircraft: string;
  blocksAgoMin: number;
  departInMin: number;
  done: string[];
  inProgress: string[];
  delays?: Record<string, number>;
}

const SPECS: Spec[] = [
  { id: 't1', flight: 'AU 214', destination: 'Lisbon', gate: 'A1', aircraft: 'A320', blocksAgoMin: 30, departInMin: 35, done: ['chocks', 'deplane', 'unload', 'fuel', 'clean', 'catering'], inProgress: ['load', 'board'] },
  { id: 't2', flight: 'AU 530', destination: 'Madrid', gate: 'A2', aircraft: 'B737-800', blocksAgoMin: 20, departInMin: 35, done: ['chocks', 'deplane', 'unload'], inProgress: ['fuel', 'clean', 'catering', 'load'] },
  { id: 't3', flight: 'AU 77', destination: 'Dubai', gate: 'B1', aircraft: 'A321', blocksAgoMin: 35, departInMin: 20, done: ['chocks', 'deplane', 'unload', 'fuel', 'clean', 'load'], inProgress: ['catering'], delays: { catering: 12 } },
  { id: 't4', flight: 'AU 901', destination: 'Singapore', gate: 'B2', aircraft: 'B787-9', blocksAgoMin: 5, departInMin: 70, done: ['chocks'], inProgress: ['deplane', 'unload', 'fuel'] },
  { id: 't5', flight: 'AU 12', destination: 'Oslo', gate: 'C1', aircraft: 'E190', blocksAgoMin: 50, departInMin: 10, done: ['chocks', 'deplane', 'unload', 'fuel', 'clean', 'catering', 'load', 'board'], inProgress: ['checks'] },
  { id: 't6', flight: 'AU 346', destination: 'Rome', gate: 'C2', aircraft: 'A320', blocksAgoMin: 55, departInMin: 7, done: TEMPLATE.map((t) => t.id), inProgress: [] },
  { id: 't7', flight: 'AU 68', destination: 'Cairo', gate: 'D1', aircraft: 'B737-800', blocksAgoMin: 12, departInMin: 58, done: ['chocks'], inProgress: ['deplane', 'unload', 'fuel'], delays: { unload: 25 } },
  { id: 't8', flight: 'AU 905', destination: 'Nairobi', gate: 'D2', aircraft: 'A321', blocksAgoMin: 25, departInMin: 27, done: ['chocks', 'deplane', 'unload', 'fuel', 'clean'], inProgress: ['catering', 'load'] },
];

function build(spec: Spec, now: number): Turnaround {
  const onBlocks = now - spec.blocksAgoMin * MINUTE;

  const base: Turnaround = {
    id: spec.id,
    flight: spec.flight,
    destination: spec.destination,
    gate: spec.gate,
    aircraft: spec.aircraft,
    onBlocks,
    scheduledDeparture: now + spec.departInMin * MINUTE,
    events: [],
    tasks: TEMPLATE.map((tpl) => ({
      ...tpl,
      status: 'pending',
      delayMin: spec.delays?.[tpl.id] ?? 0,
    })),
  };

  const plan = computeSchedule(base, onBlocks);

  return {
    ...base,
    tasks: base.tasks.map((task) => {
      const { start, end } = plan.timings[task.id];
      if (spec.done.includes(task.id)) {
        return { ...task, status: 'done', actualStart: start, actualEnd: end };
      }
      if (spec.inProgress.includes(task.id)) {
        return { ...task, status: 'in_progress', actualStart: start };
      }
      return task;
    }),
  };
}

export function createSeed(now: number): Turnaround[] {
  return SPECS.map((spec) => build(spec, now));
}
