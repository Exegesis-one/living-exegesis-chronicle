import '../lib/sapient-body';
import { describe, expect, it } from 'vitest';
import { buildEvolutionaryWorld } from '../lib/evolutionary-world';
import { globCascade } from '../lib/glob-cascade';
import { planetaryAffordanceOf } from '../lib/planetary-affordance';
import { groundVaried, readMilestones } from '../lib/milestones';

describe('milestone telos', () => {
  it('pulls worlds toward varied ground, different kinds of makers and eaters, and sapience, and reports honestly what it missed', () => {
    const met: Record<string, number> = {}, N = 16;
    for (let s = 1; s <= N; s++) {
      const st = { worldSeed: s } as never, pav = planetaryAffordanceOf(st, true), w = buildEvolutionaryWorld(st, true), c = globCascade(s, pav);
      expect(groundVaried(c) || c.rejected.length > 0).toBe(true); // flat ground is only left where every posit was tried
      for (const m of readMilestones(w, c)) met[m.id] = (met[m.id] ?? 0) + (m.met ? 1 : 0);
      expect(w.records.some(r => r.id === 'telos:milestones')).toBe(true);
    }
    expect(met['landscape']).toBeGreaterThanOrEqual(N - 1);
    expect(met['kingdoms']).toBeGreaterThanOrEqual(N - 2);
    expect(met['sapience']).toBe(N);
  });
});
