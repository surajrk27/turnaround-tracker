import { describe, expect, it } from 'vitest';
import { at, makeTask, makeTurnaround, NOW } from '../test/factories';
import { canStartTask, computeSchedule, sortTasks } from './schedule';

describe('computeSchedule', () => {
  it('chains dependent tasks and reports the buffer', () => {
    const t = makeTurnaround([makeTask('a', [], 10), makeTask('b', ['a'], 20)], 60);
    const s = computeSchedule(t, NOW);

    expect(s.timings.a).toMatchObject({ start: at(0), end: at(10) });
    expect(s.timings.b).toMatchObject({ start: at(10), end: at(30) });
    expect(s.readyAt).toBe(at(30));
    expect(s.slackMin).toBe(30);
    expect(s.status).toBe('on_track');
  });

  it('flags "at risk" when the buffer is under ten minutes', () => {
    const t = makeTurnaround([makeTask('a', [], 10), makeTask('b', ['a'], 20)], 35);
    const s = computeSchedule(t, NOW);

    expect(s.slackMin).toBe(5);
    expect(s.status).toBe('at_risk');
  });

  it('flags "delayed" when a reported delay pushes past departure', () => {
    const t = makeTurnaround(
      [makeTask('a', [], 10), makeTask('b', ['a'], 20, { delayMin: 40 })],
      60,
    );
    const s = computeSchedule(t, NOW);

    expect(s.readyAt).toBe(at(70));
    expect(s.slackMin).toBe(-10);
    expect(s.status).toBe('delayed');
  });

  it('marks only the longest chain as critical in a diamond', () => {
    // a -> b (10) -> d
    // a -> c (20) -> d   <- longer branch
    const t = makeTurnaround(
      [
        makeTask('a', [], 5),
        makeTask('b', ['a'], 10),
        makeTask('c', ['a'], 20),
        makeTask('d', ['b', 'c'], 5),
      ],
      60,
    );
    const { timings } = computeSchedule(t, NOW);

    expect(timings.a.critical).toBe(true);
    expect(timings.c.critical).toBe(true);
    expect(timings.d.critical).toBe(true);
    expect(timings.b.critical).toBe(false);
    expect(timings.b.slackMs).toBeGreaterThan(timings.c.slackMs);
  });

  it('never projects an overrunning task into the past', () => {
    const t = makeTurnaround(
      [
        makeTask('a', [], 10, { status: 'in_progress', actualStart: at(-20) }),
        makeTask('b', ['a'], 20),
      ],
      60,
      { onBlocks: at(-30) },
    );
    const s = computeSchedule(t, NOW);

    expect(s.timings.a.end).toBe(NOW);
    expect(s.timings.b.start).toBe(NOW);
    expect(s.readyAt).toBe(at(20));
  });

  it('keeps a completed turnaround delayed if it finished after departure', () => {
    const t = makeTurnaround(
      [makeTask('a', [], 10, { status: 'done', actualStart: at(0), actualEnd: at(40) })],
      30,
    );
    const schedule = computeSchedule(t, NOW);

    expect(schedule.doneCount).toBe(1);
    expect(schedule.slackMin).toBe(-10);
    expect(schedule.status).toBe('delayed');
  });

  it('reports "ready" once every task is done', () => {
    const t = makeTurnaround(
      [makeTask('a', [], 10, { status: 'done', actualStart: at(-30), actualEnd: at(-20) })],
      30,
      { onBlocks: at(-30) },
    );
    const s = computeSchedule(t, NOW);

    expect(s.status).toBe('ready');
    expect(s.doneCount).toBe(1);
  });
});

describe('sortTasks', () => {
  it('puts dependencies before the tasks that need them', () => {
    const order = sortTasks([makeTask('b', ['a'], 5), makeTask('a', [], 5)]).map((t) => t.id);
    expect(order).toEqual(['a', 'b']);
  });

  it('throws on a dependency cycle', () => {
    expect(() => sortTasks([makeTask('a', ['b'], 5), makeTask('b', ['a'], 5)])).toThrow(/cycle/i);
  });

  it('throws on an unknown dependency', () => {
    expect(() => sortTasks([makeTask('a', ['ghost'], 5)])).toThrow(/unknown/i);
  });
});

describe('canStartTask', () => {
  it('only allows pending tasks whose dependencies are done', () => {
    const t = makeTurnaround(
      [
        makeTask('a', [], 5, { status: 'done', actualStart: at(-10), actualEnd: at(-5) }),
        makeTask('b', ['a'], 5),
        makeTask('c', ['b'], 5),
      ],
      60,
    );

    expect(canStartTask(t, t.tasks[1])).toBe(true);
    expect(canStartTask(t, t.tasks[2])).toBe(false);
    expect(canStartTask(t, t.tasks[0])).toBe(false);
  });
});
