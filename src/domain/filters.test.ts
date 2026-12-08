import { describe, expect, it } from 'vitest';
import { makeTask, makeTurnaround, NOW } from '../test/factories';
import { countByStatus, DEFAULT_FILTERS, filterAndSort } from './filters';
import { buildView } from './schedule';

const views = [
  makeTurnaround([makeTask('a', [], 10)], 60, { id: 'x1', flight: 'AU 1', gate: 'B2', destination: 'Lisbon' }),
  makeTurnaround([makeTask('a', [], 10)], 15, { id: 'x2', flight: 'AU 2', gate: 'A10', destination: 'Madrid' }),
  makeTurnaround([makeTask('a', [], 10)], 5, { id: 'x3', flight: 'AU 3', gate: 'A2', destination: 'Dubai' }),
].map((t) => buildView(t, NOW));

const ids = (list: typeof views) => list.map((v) => v.turnaround.id);

describe('filterAndSort', () => {
  it('searches flight, gate and destination, ignoring case', () => {
    expect(ids(filterAndSort(views, { ...DEFAULT_FILTERS, query: 'au 2' }))).toEqual(['x2']);
    expect(ids(filterAndSort(views, { ...DEFAULT_FILTERS, query: 'a10' }))).toEqual(['x2']);
    expect(ids(filterAndSort(views, { ...DEFAULT_FILTERS, query: 'DUBAI' }))).toEqual(['x3']);
  });

  it('filters by status', () => {
    expect(ids(filterAndSort(views, { ...DEFAULT_FILTERS, status: 'delayed' }))).toEqual(['x3']);
    expect(ids(filterAndSort(views, { ...DEFAULT_FILTERS, status: 'ready' }))).toEqual([]);
  });

  it('sorts by least buffer, departure and gate', () => {
    expect(ids(filterAndSort(views, { ...DEFAULT_FILTERS, sort: 'slack' }))).toEqual(['x3', 'x2', 'x1']);
    expect(ids(filterAndSort(views, { ...DEFAULT_FILTERS, sort: 'departure' }))).toEqual(['x3', 'x2', 'x1']);
    expect(ids(filterAndSort(views, { ...DEFAULT_FILTERS, sort: 'gate' }))).toEqual(['x3', 'x2', 'x1']);
  });

  it('does not mutate the input array', () => {
    const before = ids(views);
    filterAndSort(views, { ...DEFAULT_FILTERS, sort: 'gate' });
    expect(ids(views)).toEqual(before);
  });
});

describe('countByStatus', () => {
  it('counts each status plus the total', () => {
    expect(countByStatus(views)).toEqual({
      all: 3,
      delayed: 1,
      at_risk: 1,
      on_track: 1,
      ready: 0,
    });
  });
});
