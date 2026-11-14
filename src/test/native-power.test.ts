import { describe, expect, it } from 'vitest';
import { contest, hungerDrive, shareFactor, standingOf, nativePower } from '@/lib/native-power';
import { nativeNarratives } from '@/lib/native-narrative';
import type { NativeCivilization } from '@/lib/native-civilization';

const person = (id: string, siteId: string, extra = {}) => ({ id, name: id, nameParents: [], siteId, ancestorId: 'a', originEpisodeId: 'e', known: {}, stories: [], games: [], health: 1, store: 0, ...extra });
const world = (people: any[], extra: any = {}): NativeCivilization => ({ version: 1, descent: { radiation: { nodes: [], sapientId: 'x' } } as any, sites: [{ id: 'A', ecologyId: 'eco:A' }, { id: 'B', ecologyId: 'eco:B' }] as any,
  people, episodes: [], practices: [], records: [], ticks: 500, replayComplete: true, notebook: [], ...extra });

describe('native power', () => {
  it('standing rises with store, health and warmth', () => {
    const w = world([person('x', 'A', { store: 4 }), person('y', 'A', { store: 0, health: 0.4 })], { affinity: { 'y>x': 2 } });
    expect(standingOf(w, w.people[0]!)).toBeGreaterThan(standingOf(w, w.people[1]!));
  });
  it('shares lean to the strong only when crowded', () => {
    const w = world([person('x', 'A', { store: 4 }), person('y', 'A', { store: 0 })]);
    expect(shareFactor(w, w.people[0]!, 1)).toBe(1);
    expect(shareFactor(w, w.people[0]!, 2)).toBeGreaterThan(1);
    expect(shareFactor(w, w.people[1]!, 2)).toBeLessThan(1);
  });
  it('only the hungry leave, and only for a site with more room per head', () => {
    const w = world([person('x', 'A', { store: 0 }), person('y', 'A', { store: 3 }), person('z', 'A', { store: 1 }), person('m', 'B'), person('n', 'B'), person('o', 'B')]);
    const room = (id: string) => (id === 'B' ? 6 : 3);
    expect(hungerDrive(w, w.people[0]!, room).to).toBe('B');
    expect(hungerDrive(w, w.people[1]!, room).chance).toBe(0);
    expect(hungerDrive(w, w.people[0]!, () => 3).to).toBeUndefined();
  });
  it('a poorer visitor takes from a richer host and it is recorded; a richer visitor takes nothing', () => {
    const w = world([person('v', 'B', { store: 0 }), person('h', 'A', { store: 3 }), person('r', 'B', { store: 5 })]);
    const t = contest(w, w.people[0]!, w.people[1]!, 'A', 1);
    expect(t?.amount).toBeGreaterThan(0); expect(w.people[1]!.store).toBeLessThan(3); expect(w.people[0]!.store).toBeCloseTo(t!.amount, 6);
    expect(w.takings).toHaveLength(1);
    expect(contest(w, w.people[2]!, w.people[1]!, 'A', 1)).toBeUndefined();
    expect(nativePower(w).bySitePair['B>A']).toBe(1);
  });
  it('a hunger death after strangers took from the dead one blames them for it, and the answer upholds sharing', () => {
    const w = world([person('d', 'A', { diedAt: 300, cause: 'hunger' }), person('a2', 'A'), person('b1', 'B'), person('b2', 'B')],
      { takings: [{ id: 't', tick: 250, takerId: 'b1', hostId: 'd', fromSite: 'B', atSite: 'A', amount: 0.5 }],
        episodes: [{ id: 'v', tick: 400, actor: 'b1', listener: 'x', referent: 'r', gameId: 'g', parentIds: [], form: [], received: [], success: true, effort: 1, response: 'coordinate', outcome: 1, visitSiteId: 'A' }] });
    const n = nativeNarratives(w), warn = n.tales.find(t => t.kind === 'warning')!;
    expect(warn.villain).toEqual({ kind: 'tribe', id: 'B' }); expect(warn.evidence).toBe('taking'); expect(warn.value).toBe('guard-the-store');
    expect(n.tales.find(t => t.kind === 'rejoinder')?.value).toBe('share-what-is-gathered');
  });
});

import { learnCraft, meetTrial, craftOf, craftYield, craftShelter, craftBySite } from '@/lib/native-power';
describe('craft from copying with error', () => {
  const mem = (m: number) => () => m;
  const young = (id: string, craft = 0) => person(id, 'A', { craft, bornAt: 900 }) as any, grown = (id: string, craft = 0) => person(id, 'A', { craft }) as any;
  it('only the young learn, and only from a contact that worked', () => {
    const m = grown('m', 0.6), g = grown('g', 0.1), y = young('y');
    learnCraft(m, g, true, 0.9, mem(0), 1000); expect(craftOf(g)).toBe(0.1);
    learnCraft(m, y, false, 0.9, mem(0), 1000); expect(craftOf(y)).toBe(0);
    learnCraft(m, y, true, 0.9, mem(0), 1000); expect(craftOf(y)).toBeGreaterThan(0.5);
    const old = person('o', 'A', { craft: 0, bornAt: 0 }) as any; learnCraft(m, old, true, 0.9, mem(0), 1000); expect(craftOf(old)).toBe(0);
  });
  it('a copy is usually worse than its model; better memory softens it', () => {
    const run = (m: number) => { const y = young('y'); learnCraft(grown('m', 0.6), y, true, 0.3, mem(m), 1000); return craftOf(y); };
    expect(run(0)).toBeLessThan(0.6); expect(run(1)).toBeGreaterThan(run(0));
  });
  it('a larger group keeps a higher skill than a small one over generations, with no rule for size', () => {
    const run = (n: number) => { let k = 11; const u = () => { k = (k * 48271) % 2147483647; return k / 2147483647; };
      const g = Array.from({ length: n }, (_, i) => person('p' + i, 'A', { craft: 0.5 })) as any[]; let now = 1000;
      for (let t = 0; t < 12000; t++) { now++; const i = Math.floor(u() * n), j = Math.floor(u() * n);
        if (t % 15 === 0) { const d = Math.floor(u() * n); g[d] = person('n' + t, 'A', { craft: 0, bornAt: now }); }
        if (i !== j) learnCraft(g[i], g[j], true, u(), mem(0.5), now); }
      return g.reduce((s, p) => s + craftOf(p), 0) / n; };
    expect(run(40)).toBeGreaterThan(run(2) + 0.2);
  });
  it('craft raises yield and lowers hazard', () => {
    const a = person('a', 'A', { craft: 0.8 }) as any; expect(craftYield(a)).toBeGreaterThan(1); expect(craftShelter(a)).toBeLessThan(1);
    expect(craftBySite(world([a, person('b', 'A', { craft: 0.4 }) as any]))['A']!.craft).toBeCloseTo(0.6, 6);
  });
});

import { healthCeiling, inheritScars } from '@/lib/native-power';
describe('hardship can also wear a group down', () => {
  it('serious wounds scar: they cap health and pass in part to children; harsh days alone do not scar', () => {
    const p = person('a', 'A') as any; meetTrial(p, 0.02); expect(healthCeiling(p)).toBe(1);
    meetTrial(p, 0.4); expect(healthCeiling(p)).toBeLessThan(1); expect(inheritScars([p, person('b', 'A') as any])).toBeCloseTo(0.3 * p.scars / 2, 9);
  });
});
