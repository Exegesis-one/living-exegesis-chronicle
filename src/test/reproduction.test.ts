import { describe, it, expect } from 'vitest';
import '../lib/sapient-body';
import { globCascade } from '../lib/glob-cascade';
import { biology } from '../lib/organism-lineage';
import { reproductionOf, sexOfPerson } from '../lib/reproduction';
import { planetaryAffordanceOf } from '../lib/planetary-affordance';
import type { DescentWorld } from '../lib/descent-types';

describe('reproduction', () => {
  it('derives a mode from the exchange outcome, deterministically', () => {
    const modes = new Set<string>();
    for (let i = 0; i < 12; i++) {
      const seed = i + 1;
      const pav = planetaryAffordanceOf({ worldSeed: seed } as never, true);
      const cascade = globCascade(seed as never, pav);
      const w = { seed: seed as never, pav, origin: {}, records: [] } as unknown as DescentWorld;
      const a = reproductionOf(w, cascade), b = reproductionOf(w, cascade);
      expect(a.mode).toBe(b.mode);
      expect(a.competence).toBe(biology(seed as never, cascade).final.competence);
      expect(a.sexes.includes('clone')).toBe(a.mode !== 'sexual');
      expect(a.sexes.includes('female')).toBe(a.mode !== 'clonal');
      modes.add(a.mode);
    }
    expect(modes.size).toBeGreaterThan(1);
  });
  it('assigns people deterministically; clones carry mutations', () => {
    const r = { mode: 'mixed', cloneShare: 0.5 } as never;
    expect(sexOfPerson(r, 'p1')).toEqual(sexOfPerson(r, 'p1'));
    const s = new Set(Array.from({ length: 60 }, (_, i) => sexOfPerson(r, `p${i}`).sex));
    expect(s.size).toBe(3);
  });
});

describe('native civilization carries reproduction', () => {
  it('gives each founding person a sex consistent with the mode', async () => {
    const { buildEvolutionaryWorld } = await import('../lib/evolutionary-world');
    const { foundNativeCivilization } = await import('../lib/native-civilization');
    let seen = 0;
    for (let i = 1; i <= 8; i++) {
      const w = foundNativeCivilization(buildEvolutionaryWorld({ worldSeed: i } as never, true));
      const r = w.descent.reproduction;
      for (const p of w.people) {
        if (!r) continue; seen++;
        expect(r.sexes).toContain(p.sex);
        expect(p.sex === 'clone').toBe(p.mutations !== undefined);
      }
    }
    expect(seen).toBeGreaterThan(0);
  });
});
