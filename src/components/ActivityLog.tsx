import { formatClock } from '../lib/format';
import type { LogEvent } from '../types';

export function ActivityLog({ events }: { events: LogEvent[] }) {
  if (events.length === 0) {
    return <p className="text-sm text-slate-600">No activity yet. Actions you take will be logged here.</p>;
  }

  return (
    <ol className="space-y-1 text-sm">
      {events.map((event, i) => (
        <li key={`${event.at}-${i}`} className="flex gap-3">
          <time className="tabular-nums text-slate-500" dateTime={new Date(event.at).toISOString()}>
            {formatClock(event.at)}
          </time>
          <span>{event.message}</span>
        </li>
      ))}
    </ol>
  );
}
