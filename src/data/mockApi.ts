import type { Turnaround } from '../types';
import { createSeed } from './seed';

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function fetchTurnarounds(latencyMs = 900): Promise<Turnaround[]> {
  await sleep(latencyMs);

  const params = new URLSearchParams(window.location.search);
  if (params.has('fail')) throw new Error('Lost sync with the ops feed.');
  if (params.has('empty')) return [];

  return createSeed(Date.now());
}
