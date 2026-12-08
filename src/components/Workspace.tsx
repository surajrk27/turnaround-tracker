import { useMemo, useState, type ReactNode } from 'react';
import { countByStatus, DEFAULT_FILTERS, filterAndSort, type Filters } from '../domain/filters';
import { formatClock } from '../lib/format';
import { useTurnarounds } from '../state/TurnaroundContext';
import { FilterBar } from './FilterBar';
import { EmptyState, ErrorState, LoadingState } from './States';
import { TurnaroundCard } from './TurnaroundCard';
import { TurnaroundDetail } from './TurnaroundDetail';

export function Workspace() {
  const { status, error, views, now, reload, actions } = useTurnarounds();
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const visible = useMemo(() => filterAndSort(views, filters), [views, filters]);
  const counts = useMemo(() => countByStatus(views), [views]);
  const selected = views.find((v) => v.turnaround.id === selectedId) ?? null;

  function handleBack() {
    const id = selectedId;
    setSelectedId(null);
    // Return focus to the card the user came from once the list is visible again.
    if (id) requestAnimationFrame(() => document.getElementById(`card-${id}`)?.focus());
  }

  let body: ReactNode;

  if (status === 'loading') {
    body = <LoadingState />;
  } else if (status === 'error') {
    body = <ErrorState message={error ?? 'Something went wrong.'} onRetry={reload} />;
  } else if (views.length === 0) {
    body = (
      <EmptyState
        title="No aircraft on the ground"
        description="Nothing is parked at a gate right now. New turnarounds appear here when an aircraft goes on blocks."
      />
    );
  } else {
    body = (
      <div className="grid gap-6 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
        <section aria-label="Gate board" className={`space-y-4 ${selected ? 'hidden lg:block' : ''}`}>
          <FilterBar filters={filters} counts={counts} onChange={setFilters} />
          <p className="text-sm text-slate-600" aria-live="polite">
            Showing {visible.length} of {views.length} turnarounds
          </p>

          {visible.length === 0 ? (
            <EmptyState
              title="No matching turnarounds"
              description="Try a different search or status filter."
              action={
                <button
                  type="button"
                  onClick={() => setFilters(DEFAULT_FILTERS)}
                  className="min-h-9 rounded-md border border-slate-300 bg-white px-3 text-sm font-medium"
                >
                  Clear filters
                </button>
              }
            />
          ) : (
            <ul className="space-y-2">
              {visible.map((view) => (
                <li key={view.turnaround.id}>
                  <TurnaroundCard
                    view={view}
                    selected={view.turnaround.id === selectedId}
                    onSelect={() => setSelectedId(view.turnaround.id)}
                  />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-label="Turnaround detail" className={selected ? '' : 'hidden lg:block'}>
          {selected ? (
            <TurnaroundDetail
              key={selected.turnaround.id}
              view={selected}
              now={now}
              actions={actions}
              onBack={handleBack}
            />
          ) : (
            <EmptyState
              title="Select a turnaround"
              description="Pick a flight to see its task timeline and critical path."
            />
          )}
        </section>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-10 focus:rounded focus:bg-white focus:px-3 focus:py-2"
      >
        Skip to content
      </a>

      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-end justify-between gap-2 px-4 py-4">
          <div>
            <h1 className="text-xl font-bold">Turnaround Tracker</h1>
            <p className="text-sm text-slate-600">
              Ramp coordination: which flights are about to miss their slot, and why.
            </p>
          </div>
          {status === 'ready' && (
            <p className="text-sm text-slate-600">
              Updated <time dateTime={new Date(now).toISOString()}>{formatClock(now)}</time>
            </p>
          )}
        </div>
      </header>

      <main id="main" tabIndex={-1} className="mx-auto max-w-7xl px-4 py-6">
        {body}
      </main>
    </div>
  );
}
