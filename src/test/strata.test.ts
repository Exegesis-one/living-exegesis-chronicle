import { describe, it, expect } from 'vitest';
import { epochsOf, withEpoch, reclaimedUse, isReclaimed, rememberedEpoch } from '@/lib/strata';
import type { SettlementBuilding } from '@/lib/amnesiac';

const b = (o: Partial<SettlementBuilding>): SettlementBuilding => ({ id: 'x', communityId: 'g', builderId: 'p', name: 'Alden Mill', kind: 'workshop', description: '', citation: { cite: 'c' } as never, x: 0, y: 0, progress: 3, startedTick: 0, completedTick: 1, chapter: 1, use: 'mill', ...o });

describe('building strata', () => {
  it('a legacy building derives its single founding layer', () => expect(epochsOf(b({})).map(e => e.use)).toEqual(['mill']));
  it('a legacy repurposed building keeps both recorded uses', () => expect(epochsOf(b({ use: 'inn', formerUse: 'mill' })).map(e => e.use)).toEqual(['mill', 'inn']));
  it('transitions append, never replace, earlier layers', () => {
    const one = b({ epochs: withEpoch(b({}), { use: 'race ground', name: 'Alden Mill', builderId: 'q', year: 40, tick: 9, mode: 'reclaimed' }) });
    const two = withEpoch(one, { use: 'fairground', name: 'Alden Mill', builderId: 'r', year: 90, tick: 20, mode: 'repurposed' });
    expect(two.map(e => e.use)).toEqual(['mill', 'race ground', 'fairground']);
  });
  it('a mill shell is reclaimed as a race ground, a kiln as a shrine', () => {
    expect(reclaimedUse({ use: 'mill', kind: 'workshop' }).use).toBe('race ground');
    expect(reclaimedUse({ use: 'lime kiln', kind: 'workshop' }).use).toBe('shrine');
  });
  it('reclamation is deterministic and needs people', () => {
    expect(isReclaimed({ id: 'a' }, 2)).toBe(false);
    expect(isReclaimed({ id: 'a' }, 9)).toBe(isReclaimed({ id: 'a' }, 9));
  });
  it('elders know the oldest layer they saw, children the current one', () => {
    const stack = b({ epochs: [{ use: 'chapel', name: 'N', builderId: 'p', year: 0, tick: 0, mode: 'built' }, { use: 'brewery', name: 'N', builderId: 'q', year: 60, tick: 5, mode: 'reclaimed' }] });
    expect(rememberedEpoch(stack, 10).use).toBe('chapel');
    expect(rememberedEpoch(stack, 70).use).toBe('brewery');
  });
});
