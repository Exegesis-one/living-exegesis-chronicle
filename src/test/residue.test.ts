import { describe, it, expect } from 'vitest';
import { residueOf, partitionsOf, EPITHET_THRESHOLD } from '@/lib/residue';
import type { AmnesiacState, SettlementBuilding } from '@/lib/amnesiac';

const b = (id: string, communityId: string, kind: SettlementBuilding['kind'], completedTick: number, x: number, extra: Partial<SettlementBuilding> = {}) =>
  ({ id, communityId, builderId: 'r', name: id, kind, description: '', citation: { text: '', cite: '', note: '' }, x, y: 0, progress: 1, startedTick: 0, completedTick, chapter: 1, ...extra }) as SettlementBuilding;
const world = (buildings: SettlementBuilding[], events: any[] = [], chars: any[] = []) => ({
  characters: chars,
  world: { ticks: 400, infill: [], communities: ['a', 'b', 'c', 'd'].map(id => ({ id, name: `${id.toUpperCase()}ham`, siteId: id, residents: [], customs: [], visits: 0 })), buildings, events },
}) as unknown as AmnesiacState;

describe('material residue', () => {
  it('heavy workshops taint a site, and its fine work must salvage pre-taint ruins elsewhere', () => {
    const s = world([
      ...Array.from({ length: 8 }, (_, i) => b(`w${i}`, 'a', 'workshop', 10, 0)),
      b('oldhall', 'b', 'hall', 5, 50, { state: 'ruined', since: 300 }),
      b('hut', 'c', 'shelter', 5, 100), b('hut2', 'd', 'shelter', 5, 150),
    ]);
    const a = residueOf(s).find(r => r.communityId === 'a')!;
    expect(a.trapped).toBe(true);
    expect(a.salvage?.ruin.id).toBe('oldhall');
    expect(a.salvage?.contested).toBe(true);
    expect(residueOf(s).find(r => r.communityId === 'c')!.trapped).toBe(false);
  });
});

describe('semantic partition', () => {
  const chars = [{ id: 'resident-1', communityId: 'a' }, { id: 'resident-2', communityId: 'b' }];
  const crime = (i: number) => ({ id: `pressure-deceit-resident-1-${i}`, kind: 'crime', text: 'shaved the weights', witnesses: ['resident-2'], tick: i, year: 1, motifs: [], citation: {} });
  it(`coins an epithet only after ${EPITHET_THRESHOLD} grievances`, () => {
    expect(partitionsOf(world([], [crime(1), crime(2)], chars))).toHaveLength(0);
    const p = partitionsOf(world([], [crime(1), crime(2), crime(3)], chars));
    expect(p[0]?.epithet).toBe('Aham weight-shavers');
    expect(p[0]?.aggrieved).toBe('b');
  });
});
