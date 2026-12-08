import { useId, useState, type FormEvent } from 'react';
import type { Task } from '../types';

const REASONS = ['Crew shortage', 'Equipment fault', 'Late supplies', 'Weather', 'Other'];
const MAX_DELAY_MIN = 120;

interface DelayFormProps {
  tasks: Task[];
  onSubmit: (taskId: string, minutes: number, reason: string) => void;
}

const FIELD = 'min-h-10 w-full rounded-md border border-slate-300 bg-white px-2 text-sm';

export function DelayForm({ tasks, onSubmit }: DelayFormProps) {
  const [taskId, setTaskId] = useState('');
  const [minutes, setMinutes] = useState('');
  const [reason, setReason] = useState(REASONS[0]);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState('');
  const uid = useId();

  if (tasks.length === 0) {
    return <p className="text-sm text-slate-600">All tasks are complete, so there is nothing left to delay.</p>;
  }

  const activeId = tasks.some((t) => t.id === taskId) ? taskId : tasks[0].id;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = Number(minutes);

    if (!Number.isInteger(value) || value < 1 || value > MAX_DELAY_MIN) {
      setError(`Enter a delay between 1 and ${MAX_DELAY_MIN} minutes.`);
      setConfirmation('');
      return;
    }

    onSubmit(activeId, value, reason);
    setError(null);
    setMinutes('');
    setConfirmation(`Recorded +${value} min.`);
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <div>
        <label htmlFor={`${uid}-task`} className="mb-1 block text-xs font-medium text-slate-600">
          Task
        </label>
        <select
          id={`${uid}-task`}
          value={activeId}
          onChange={(e) => setTaskId(e.target.value)}
          className={FIELD}
        >
          {tasks.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor={`${uid}-minutes`} className="mb-1 block text-xs font-medium text-slate-600">
          Delay (minutes)
        </label>
        <input
          id={`${uid}-minutes`}
          type="number"
          inputMode="numeric"
          value={minutes}
          onChange={(e) => setMinutes(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${uid}-error` : undefined}
          className={FIELD}
        />
      </div>

      <div>
        <label htmlFor={`${uid}-reason`} className="mb-1 block text-xs font-medium text-slate-600">
          Reason
        </label>
        <select
          id={`${uid}-reason`}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className={FIELD}
        >
          {REASONS.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
      </div>

      <div className="flex items-end">
        <button
          type="submit"
          className="min-h-10 w-full rounded-md bg-amber-600 px-4 text-sm font-semibold text-white hover:bg-amber-700"
        >
          Record delay
        </button>
      </div>

      <div className="sm:col-span-2 lg:col-span-4">
        {error && (
          <p id={`${uid}-error`} role="alert" className="text-sm text-rose-700">
            {error}
          </p>
        )}
        <p role="status" className="text-sm text-emerald-700">
          {confirmation}
        </p>
      </div>
    </form>
  );
}
