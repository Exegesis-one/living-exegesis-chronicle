import { describe, expect, it } from 'vitest';
import { contest, hungerDrive, shareFactor, standingOf, nativePower } from '@/lib/native-power';
import { nativeNarratives } from '@/lib/native-narrative';
import type { NativeCivilization } from '@/lib/native-civilization';

const person = (id: string, siteId: string, extra = {}) => ({ id, name: id, nameParents: [], siteId, ancestorId: 'a', originEpisodeId: 'e', known: {}, stories: [], games: [], health: 1, store: 0, ...extra });
const world = (people: any[], extra: any = {}): NativeCivilization => ({ version: 1, descent: {} as any, sites: [{ id: 'A', ecologyId: 'eco:A' }, { id: 'B', ecologyId: 'eco:B' }] as any,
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

import { learnCraft, meetTrial, craftOf, craftYield, craftShelter, inheritCraft, craftBySite } from '@/lib/native-power';
describe('craft from hardship', () => {
  it('success under trial teaches more than success at ease', () => {
    const tried = [person('a', 'A'), person('b', 'A')] as any[], easy = [person('c', 'B'), person('d', 'B')] as any[];
    for (const p of tried) meetTrial(p, 20);
    for (let i = 0; i < 50; i++) { learnCraft(tried[0], tried[1], true); learnCraft(easy[0], easy[1], true); }
    expect(craftOf(tried[0])).toBeGreaterThan(craftOf(easy[0])); expect(craftOf(easy[0])).toBe(0);
  });
  it('failure teaches nothing; the less skilled learn from the more skilled', () => {
    const a = person('a', 'A', { craft: 0.6 }) as any, b = person('b', 'A') as any;
    learnCraft(a, b, false); expect(craftOf(a)).toBe(0.6); expect(craftOf(b)).toBeGreaterThan(0);
  });
  it('craft raises yield, lowers hazard, and passes in part to children', () => {
    const a = person('a', 'A', { craft: 0.8 }) as any, b = person('b', 'A', { craft: 0.4 }) as any;
    expect(craftYield(a)).toBeGreaterThan(1); expect(craftShelter(a)).toBeLessThan(1); expect(inheritCraft([a, b])).toBeCloseTo(0.3, 6); expect(inheritCraft([])).toBe(0);
    expect(craftBySite(world([a, b]))['A']!.craft).toBeCloseTo(0.6, 6);
  });
});

import { healthCeiling, inheritScars } from '@/lib/native-power';
describe('hardship can also wear a group down', () => {
  it('serious wounds scar: they cap health and pass in part to children; harsh days alone do not scar', () => {
    const p = person('a', 'A') as any; meetTrial(p, 0.02); expect(healthCeiling(p)).toBe(1);
    meetTrial(p, 0.4); expect(healthCeiling(p)).toBeLessThan(1); expect(inheritScars([p, person('b', 'A') as any])).toBeCloseTo(0.3 * p.scars / 2, 9);
  });
  it('unrelenting trial overwhelms learning', () => {
    const calm = [person('a', 'A', { trials: 6 }), person('b', 'A', { trials: 6 })] as any[], crushed = [person('c', 'A', { trials: 30 }), person('d', 'A', { trials: 30 })] as any[];
    for (let i = 0; i < 40; i++) { learnCraft(calm[0], calm[1], true); learnCraft(crushed[0], crushed[1], true); }
    expect(craftOf(calm[0])).toBeGreaterThan(0); expect(craftOf(crushed[0])).toBe(0);
  });
});
