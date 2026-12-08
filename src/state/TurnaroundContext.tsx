import { createContext, useContext, useEffect, useReducer, type ReactNode } from 'react';
import { fetchTurnarounds } from '../data/mockApi';
import { buildView, sortTasks, type TurnaroundView } from '../domain/schedule';
import { useNow } from '../hooks/useNow';
import type { Turnaround } from '../types';
import { initialState, turnaroundReducer, type State } from './turnaroundReducer';

export interface TurnaroundActions {
  startTask(turnaroundId: string, taskId: string): void;
  completeTask(turnaroundId: string, taskId: string): void;
  reportDelay(turnaroundId: string, taskId: string, minutes: number, reason: string): void;
}

interface ContextValue {
  status: State['status'];
  error: string | null;
  views: TurnaroundView[];
  now: number;
  reload: () => void;
  actions: TurnaroundActions;
}

const TurnaroundContext = createContext<ContextValue | null>(null);

interface ProviderProps {
  children: ReactNode;
  fetcher?: () => Promise<Turnaround[]>;
  clock?: () => number;
}

export function TurnaroundProvider({
  children,
  fetcher = fetchTurnarounds,
  clock = Date.now,
}: ProviderProps) {
  const [state, dispatch] = useReducer(turnaroundReducer, initialState);
  const now = useNow(clock);

  async function load() {
    dispatch({ type: 'load/start' });

    try {
      const turnarounds = await fetcher();
      turnarounds.forEach((turnaround) => sortTasks(turnaround.tasks));
      dispatch({ type: 'load/success', payload: turnarounds });
    } catch (err) {
      dispatch({
        type: 'load/error',
        message: err instanceof Error ? err.message : 'Something went wrong.',
      });
    }
  }

  useEffect(() => {
    void load();
  }, []);

  const actions: TurnaroundActions = {
    startTask: (turnaroundId, taskId) =>
      dispatch({ type: 'task/start', turnaroundId, taskId, at: clock() }),
    completeTask: (turnaroundId, taskId) =>
      dispatch({ type: 'task/complete', turnaroundId, taskId, at: clock() }),
    reportDelay: (turnaroundId, taskId, minutes, reason) =>
      dispatch({ type: 'task/delay', turnaroundId, taskId, minutes, reason, at: clock() }),
  };

  const views = state.turnarounds.map((turnaround) => buildView(turnaround, now));
  const value: ContextValue = {
    status: state.status,
    error: state.error,
    views,
    now,
    reload: load,
    actions,
  };

  return <TurnaroundContext.Provider value={value}>{children}</TurnaroundContext.Provider>;
}

export function useTurnarounds(): ContextValue {
  const context = useContext(TurnaroundContext);
  if (!context) {
    throw new Error('useTurnarounds must be used inside <TurnaroundProvider>');
  }
  return context;
}
