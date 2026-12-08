import type { TurnaroundStatus } from '../types';
import type { TurnaroundView } from './schedule';

export type StatusFilter = 'all' | TurnaroundStatus;
export type SortKey = 'departure' | 'slack' | 'gate';

export interface Filters {
  query: string;
  status: StatusFilter;
  sort: SortKey;
}

export const DEFAULT_FILTERS: Filters = { query: '', status: 'all', sort: 'slack' };

export function filterAndSort(views: TurnaroundView[], filters: Filters): TurnaroundView[] {
  const query = filters.query.trim().toLowerCase();

  const matches = views.filter(({ turnaround: t, schedule }) => {
    if (filters.status !== 'all' && schedule.status !== filters.status) return false;
    if (!query) return true;
    return [t.flight, t.gate, t.destination, t.aircraft].some((field) =>
      field.toLowerCase().includes(query),
    );
  });

  const compare: Record<SortKey, (a: TurnaroundView, b: TurnaroundView) => number> = {
    departure: (a, b) => a.turnaround.scheduledDeparture - b.turnaround.scheduledDeparture,
    slack: (a, b) => a.schedule.slackMin - b.schedule.slackMin,
    gate: (a, b) =>
      a.turnaround.gate.localeCompare(b.turnaround.gate, undefined, { numeric: true }),
  };

  return [...matches].sort(compare[filters.sort]);
}

export function countByStatus(views: TurnaroundView[]): Record<StatusFilter, number> {
  const counts: Record<StatusFilter, number> = {
    all: views.length,
    delayed: 0,
    at_risk: 0,
    on_track: 0,
    ready: 0,
  };
  for (const { schedule } of views) counts[schedule.status] += 1;
  return counts;
}
