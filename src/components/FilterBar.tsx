import { useId } from 'react';
import type { Filters, SortKey, StatusFilter } from '../domain/filters';

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'delayed', label: 'Delayed' },
  { value: 'at_risk', label: 'At risk' },
  { value: 'on_track', label: 'On track' },
  { value: 'ready', label: 'Ready' },
];

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'slack', label: 'Sort: Least buffer first' },
  { value: 'departure', label: 'Sort: Departure time' },
  { value: 'gate', label: 'Sort: Gate' },
];

interface FilterBarProps {
  filters: Filters;
  counts: Record<StatusFilter, number>;
  onChange: (filters: Filters) => void;
}

export function FilterBar({ filters, counts, onChange }: FilterBarProps) {
  const searchId = useId();
  const sortId = useId();

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row lg:flex-col xl:flex-row">
        <div className="flex-1">
          <label htmlFor={searchId} className="sr-only">
            Search flights
          </label>
          <input
            id={searchId}
            type="search"
            value={filters.query}
            onChange={(e) => onChange({ ...filters, query: e.target.value })}
            placeholder="Search flight, gate, destination…"
            className="min-h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm"
          />
        </div>
        <div>
          <label htmlFor={sortId} className="sr-only">
            Sort turnarounds
          </label>
          <select
            id={sortId}
            value={filters.sort}
            onChange={(e) => onChange({ ...filters, sort: e.target.value as SortKey })}
            className="min-h-10 w-full rounded-md border border-slate-300 bg-white px-2 text-sm"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div role="group" aria-label="Filter by status" className="flex flex-wrap gap-2">
        {STATUS_OPTIONS.map((o) => {
          const active = filters.status === o.value;
          return (
            <button
              key={o.value}
              type="button"
              aria-pressed={active}
              onClick={() => onChange({ ...filters, status: o.value })}
              className={`min-h-9 rounded-full border px-3 text-sm font-medium ${
                active
                  ? 'border-slate-900 bg-slate-900 text-white'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              {o.label} <span className="opacity-70">{counts[o.value]}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
