export type TaskStatus = 'pending' | 'in_progress' | 'done';

export type TurnaroundStatus = 'on_track' | 'at_risk' | 'delayed' | 'ready';

export interface Task {
  id: string;
  name: string;
  crew: string;
  durationMin: number;
  dependsOn: string[];
  status: TaskStatus;
  delayMin: number;
  actualStart?: number;
  actualEnd?: number;
}

export interface LogEvent {
  at: number;
  message: string;
}

export interface Turnaround {
  id: string;
  flight: string;
  destination: string;
  gate: string;
  aircraft: string;
  onBlocks: number;
  scheduledDeparture: number;
  tasks: Task[];
  events: LogEvent[];
}
