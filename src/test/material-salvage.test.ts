import { describe, it, expect } from 'vitest';
import { spoliaDonor, spoliaMaterial } from '@/lib/evolution';
import type { SettlementBuilding } from '@/lib/amnesiac';

const b = (o: Partial<SettlementBuilding>): SettlementBuilding => ({ id: 'x', communityId: 'g', builderId: 'p', name: 'X', kind: 'workshop', description: '', citation: { cite: 'c' } as never, x: 0, y: 0, progress: 3, startedTick: 0, completedTick: 1, chapter: 1, ...o });

describe('material salvage', () => {
  it('a mill leaves millstones', () => expect(spoliaMaterial(b({ use: 'mill' }))).toBe('millstones'));
  it('the nearest salvaged ruin in the same community is the donor', () => {
    const all = [b({ id: 'far', state: 'salvaged', x: 9 }), b({ id: 'near', state: 'salvaged', x: 1 }), b({ id: 'other', communityId: 'h', state: 'salvaged' }), b({ id: 'ruin', state: 'ruined' })];
    expect(spoliaDonor(all, 'g', { x: 0, y: 0 })?.id).toBe('near');
  });
  it('a donor gives its material only once', () => {
    const all = [b({ id: 'near', state: 'salvaged', x: 1 }), b({ id: 'ale', salvagedFrom: { donorId: 'near', donorName: 'Mill', material: 'millstones' } })];
    expect(spoliaDonor(all, 'g', { x: 0, y: 0 })).toBeUndefined();
  });
});
