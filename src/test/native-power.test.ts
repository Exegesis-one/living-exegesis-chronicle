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
