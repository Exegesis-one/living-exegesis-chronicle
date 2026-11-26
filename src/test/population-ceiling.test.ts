import { describe, expect, it } from 'vitest';
import { POPCAP, capacityOf, popCeiling } from '../lib/native-kinship';
import type { NativeCivilization } from '../lib/native-civilization';

const world = (n: number) => ({
  descent: { seed: 7, radiation: { nodes: [{ id: 'eco', population: 10 }] } },
  sites: Array.from({ length: n }, (_, i) => ({ id: `s${i}`, ecologyId: 'eco', x: 0, y: 355 })),
  people: [], ticks: 0,
}) as unknown as NativeCivilization;

describe('population ceiling follows what the land feeds', () => {
  it('never falls below the floor of 48', () => { expect(popCeiling(world(1), 0)).toBe(48); });
  it('rises with the sum of site capacities', () => {
    const w = world(14), fed = w.sites.reduce((t, s) => t + capacityOf(w, s.id, 0), 0);
    expect(popCeiling(w, 0)).toBe(Math.max(48, Math.min(160, fed)));
  });
  it('never exceeds the cost guard of 160', () => { expect(POPCAP.hard).toBe(160); expect(popCeiling(world(200), 0)).toBe(160); });
});
