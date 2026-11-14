import { describe, expect, it } from 'vitest';
import { sapienceOfSite, siteContact } from '@/lib/native-sapience';
import type { NativeCivilization } from '@/lib/native-civilization';
const person = (id: string, siteId: string, extra = {}) => ({ id, name: id, nameParents: [], siteId, ancestorId: 'a', originEpisodeId: 'e', known: {}, stories: [], games: [], health: 1, store: 0, ...extra });
const world = (people: any[], episodes: any[] = []): NativeCivilization => ({ version: 1, descent: { radiation: { nodes: [], sapientId: 'x' } } as any, sites: [{ id: 'A' }, { id: 'B' }] as any, people, episodes, practices: [], records: [], ticks: 500, replayComplete: true, notebook: [] } as any);
describe('agent state read as a sapience vector', () => {
  it('is five bounded dimensions, absent for an empty site', () => {
    const w = world([person('a', 'A', { store: 3, craft: 0.5 })]);
    const v = sapienceOfSite(w, 'A')!; expect(v).toHaveLength(5); for (const x of v) { expect(x).toBeGreaterThan(0); expect(x).toBeLessThan(1); }
    expect(sapienceOfSite(w, 'B')).toBeUndefined();
  });
  it('craft and holdings raise manipulation and surplus; failed contacts lower communication', () => {
    const w2 = world([person('a', 'A', { store: 6, craft: 0.9 }), person('b', 'B', { store: 1, craft: 0 })]);
    expect(sapienceOfSite(w2, 'A')![0]).toBeGreaterThan(sapienceOfSite(w2, 'B')![0]); expect(sapienceOfSite(w2, 'A')![4]).toBeGreaterThan(sapienceOfSite(w2, 'B')![4]);
    const ep = (s: boolean) => ({ id: 'e', tick: 450, actor: 'a', listener: 'z', success: s });
    expect(sapienceOfSite(world([person('a', 'A')], [ep(true)]), 'A')![2]).toBeGreaterThan(sapienceOfSite(world([person('a', 'A')], [ep(false)]), 'A')![2]);
  });
  it('a better-provisioned, more skilled site is a patron to a poorer one in the frozen contact vocabulary', () => {
    const w = world([person('a', 'A', { store: 8, craft: 0.9 }), person('b', 'B', { store: 0, craft: 0 })]);
    expect(siteContact(w, 'B', 'A')!.reliefReceived).toBeGreaterThan(siteContact(w, 'A', 'B')!.reliefReceived);
  });
});
