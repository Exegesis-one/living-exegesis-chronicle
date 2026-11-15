import { describe, expect, it } from 'vitest';
import { ensureGenome, founderGenerations, lineageGenome, LOCI } from '@/lib/native-temperament';
import type { NativeCivilization } from '@/lib/native-civilization';

const world = (generation: number, fidelity = 0.97): NativeCivilization => ({ version: 1, descent: { seed: 5, origin: { ancestor: { core: { fidelity, redundancy: 0 } } }, radiation: { nodes: [{ id: 'x', generation, traits: {} }], sapientId: 'x' } } as any, sites: [], people: [], episodes: [], practices: [], records: [], ticks: 0, replayComplete: true, notebook: [] } as any);
const founders = (w: NativeCivilization, n = 40) => Array.from({ length: n }, (_, i) => ensureGenome(w, { id: `p${i}` } as any).genes);
const spread = (gs: number[][]) => { let s = 0; for (let l = 0; l < LOCI.length; l++) { const m = gs.reduce((a, g) => a + (g[l] ?? 0), 0) / gs.length; s += Math.sqrt(gs.reduce((a, g) => a + ((g[l] ?? 0) - m) ** 2, 0) / gs.length); } return s / LOCI.length; };

describe('founder standing variation', () => {
  it('founders differ from one another, and deterministically', () => {
    const w = world(120), a = founders(w), b = founders(world(120));
    expect(spread(a)).toBeGreaterThan(0.03); expect(b).toEqual(a);
  });
  it('a deeper lineage holds more variation than a shallow one', () => {
    expect(founderGenerations(world(150))).toBe(150);
    expect(spread(founders(world(150)))).toBeGreaterThan(spread(founders(world(10))));
    expect(lineageGenome(world(10)).length).toBe(LOCI.length);
  });
});
