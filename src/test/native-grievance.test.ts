import { describe, expect, it } from 'bun:test';
import { buildEvolutionaryWorld } from '../lib/evolutionary-world';
import { emptyAmnesiac } from '../lib/amnesiac';
import { foundNativeCivilization, growNativeCivilization } from '../lib/native-civilization';
import { willOf } from '../lib/native-psyche';

const grow = (seed: number, ticks: number) => { let w = foundNativeCivilization(buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: seed }, true)); for (let d = 0; d < ticks; d += 512) w = growNativeCivilization(w, 512, false); return w; };

describe('grievances and deeds', () => {
  const w = grow(26, 3072), again = grow(26, 3072);
  const ev = (k: string) => (w.lifeEvents ?? []).filter(l => l.kind === k);
  it('are deterministic', () => { expect(JSON.stringify(again.lifeEvents)).toBe(JSON.stringify(w.lifeEvents)); });
  it('happen, each against a named other and anchored to a recorded cause', () => {
    expect(ev('grievance').length).toBeGreaterThan(3); expect(ev('deed').length).toBeGreaterThan(3);
    for (const g of ev('grievance')) { expect(g.other).toBeTruthy(); expect(g.other).not.toBe(g.personId); expect(g.ref).toBeTruthy(); }
  });
  it('are the only things behind a person\'s ressentiment and will (takings are off)', () => {
    for (const p of w.people.filter(q => q.diedAt === undefined)) {
      if ((p.resent ?? 0) > 0) expect(ev('grievance').some(g => g.personId === p.id)).toBe(true);
      if ((p.willShift ?? 0) !== 0) expect(ev('deed').some(g => g.personId === p.id)).toBe(true);
      for (const v of Object.values(p.grudge ?? {})) { expect(v).toBeGreaterThan(0); expect(v).toBeLessThanOrEqual(1); }
      expect(willOf(w, p)).toBeGreaterThanOrEqual(0); expect(willOf(w, p)).toBeLessThanOrEqual(1);
    }
  });
  it('leave the input world untouched', () => {
    const base = grow(26, 1024), snap = JSON.stringify(base.people.map(p => p.grudge ?? null)); growNativeCivilization(base, 512, false);
    expect(JSON.stringify(base.people.map(p => p.grudge ?? null))).toBe(snap);
  });
});
