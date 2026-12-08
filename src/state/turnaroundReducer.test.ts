import { describe, expect, it } from 'vitest';
import { at, makeTask, makeTurnaround } from '../test/factories';
import { turnaroundReducer, type State } from './turnaroundReducer';

function setup(): State {
  return {
    status: 'ready',
    error: null,
    turnarounds: [
      makeTurnaround(
        [
          makeTask('a', [], 5, { status: 'done', actualStart: at(-10), actualEnd: at(-5) }),
          makeTask('b', ['a'], 10),
          makeTask('c', ['b'], 10),
        ],
        60,
      ),
    ],
  };
}

const task = (state: State, id: string) => state.turnarounds[0].tasks.find((t) => t.id === id)!;

describe('turnaroundReducer', () => {
  it('starts a task whose dependencies are done and logs it', () => {
    const next = turnaroundReducer(setup(), { type: 'task/start', turnaroundId: 't1', taskId: 'b', at: at(1) });

    expect(task(next, 'b')).toMatchObject({ status: 'in_progress', actualStart: at(1) });
    expect(next.turnarounds[0].events[0].message).toBe('B started');
  });

  it('ignores a start request when a dependency is unfinished', () => {
    const state = setup();
    const next = turnaroundReducer(state, { type: 'task/start', turnaroundId: 't1', taskId: 'c', at: at(1) });

    expect(next).toBe(state);
  });

  it('only completes a task that is running', () => {
    const state = setup();
    const ignored = turnaroundReducer(state, { type: 'task/complete', turnaroundId: 't1', taskId: 'b', at: at(2) });
    expect(ignored).toBe(state);

    const started = turnaroundReducer(state, { type: 'task/start', turnaroundId: 't1', taskId: 'b', at: at(1) });
    const done = turnaroundReducer(started, { type: 'task/complete', turnaroundId: 't1', taskId: 'b', at: at(11) });
    expect(task(done, 'b')).toMatchObject({ status: 'done', actualEnd: at(11) });
  });

  it('adds reported delay minutes and logs the reason', () => {
    const state = setup();
    const next = turnaroundReducer(state, {
      type: 'task/delay', turnaroundId: 't1', taskId: 'b', minutes: 15, reason: 'Weather', at: at(1),
    });

    expect(task(next, 'b').delayMin).toBe(15);
    expect(next.turnarounds[0].events[0].message).toBe('B delayed +15 min (Weather)');
  });

  it('rejects zero, negative or fractional delays', () => {
    const state = setup();
    for (const minutes of [0, -5, 2.5]) {
      const next = turnaroundReducer(state, {
        type: 'task/delay', turnaroundId: 't1', taskId: 'b', minutes, reason: 'Other', at: at(1),
      });
      expect(next).toBe(state);
    }
  });

  it('does not mutate the previous state', () => {
    const state = setup();
    turnaroundReducer(state, { type: 'task/start', turnaroundId: 't1', taskId: 'b', at: at(1) });

    expect(task(state, 'b').status).toBe('pending');
    expect(state.turnarounds[0].events).toHaveLength(0);
  });

  it('tracks loading and error transitions', () => {
    const failed = turnaroundReducer(setup(), { type: 'load/error', message: 'boom' });
    expect(failed).toMatchObject({ status: 'error', error: 'boom' });

    const retrying = turnaroundReducer(failed, { type: 'load/start' });
    expect(retrying).toMatchObject({ status: 'loading', error: null });
  });
});
