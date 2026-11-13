import { describe, expect, it } from 'vitest';
import { nativeNarratives } from '@/lib/native-narrative';
import type { NativeCivilization } from '@/lib/native-civilization';

const person = (id: string, siteId: string, extra = {}) => ({ id, name: id, nameParents: [], siteId, ancestorId: 'a', originEpisodeId: 'e', known: {}, stories: [], games: [], ...extra });
const visit = (id: string, tick: number, actor: string, at: string) => ({ id, tick, actor, listener: 'x', referent: 'r', gameId: 'g', parentIds: [], form: [], received: [], success: true, effort: 1, response: 'coordinate' as const, outcome: 1, visitSiteId: at });
const world = (episodes: any[]): NativeCivilization => ({ version: 1, descent: {} as any, sites: [{ id: 'A', ecologyId: 'eco:A' }, { id: 'B', ecologyId: 'eco:B' }] as any,
  people: [person('a1', 'A', { diedAt: 1000, cause: 'wounds' }), person('a2', 'A'), person('b1', 'B'), person('b2', 'B')] as any, episodes, practices: [], records: [], ticks: 3000, replayComplete: true, notebook: [] });

describe('native narratives', () => {
  it('a death with strangers just before gives a warning that blames them, a rejoinder, then a defence', () => {
    const n = nativeNarratives(world([visit('v0', 850, 'b1', 'A'), visit('v1', 900, 'b1', 'A'), visit('v2', 1200, 'b2', 'A'), visit('v3', 1500, 'a2', 'B')]));
    expect(n.byStage).toEqual({ warnings: 1, tribeVillains: 1, rejoinders: 1, defences: 1 });
    expect(n.tales.find(t => t.kind === 'warning')?.value).toBe('keep-watch-together');
    expect(n.tales.find(t => t.kind === 'rejoinder')?.villain).toEqual({ kind: 'tribe', id: 'A' });
  });
  it('with no strangers the villain is the living ground, and there is no rejoinder', () => {
    const n = nativeNarratives(world([]));
    expect(n.tales[0]?.villain).toEqual({ kind: 'ground', id: 'eco:A' });
    expect(n.byStage.rejoinders).toBe(0);
  });
  it('strangers who are always about are not singled out', () => {
    const eps = Array.from({ length: 60 }, (_, i) => visit(`u${i}`, 20 + i * 16, 'b1', 'A'));
    expect(nativeNarratives(world(eps)).byStage.tribeVillains).toBe(0);
  });
  it('strangers long before the death are not suspected', () => {
    expect(nativeNarratives(world([visit('v1', 100, 'b1', 'A')])).byStage.tribeVillains).toBe(0);
  });
});
