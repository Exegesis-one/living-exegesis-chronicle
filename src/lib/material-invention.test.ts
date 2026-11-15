import { describe, it, expect } from 'vitest';
import { inventionsOf } from './material-invention';
import { residentRuntime } from './grn';
const base: any = { places: [{ id: 'p1', name: 'Ford', terrain: 'river', citation: { cite: 'x' } }], characters: [], worldSeed: 42 };
const mk = (log: any[]): any => ({ id: 'r1', communityId: 'p1', entries: [], life: { drive: 'provision', food: 3, morale: 3, stores: {}, log } });
describe('material invention', () => {
  it('invents nothing without a crisis', () => { expect(inventionsOf(base, mk([{ tick: 1, kind: 'social', text: 'shared a meal' }]))).toEqual([]); });
  it('every invention cites the real crisis it answered', () => {
    const c = mk([{ tick: 3, kind: 'environment', text: 'was badly cut on the rocks and bled' }, { tick: 5, kind: 'environment', text: 'nearly froze in the storm' }]);
    for (const i of inventionsOf(base, c)) expect(c.life.log).toContain(i.crisis);
  });
  it('is deterministic', () => { const c = mk([{ tick: 3, kind: 'environment', text: 'cold wind and frost' }]); expect(inventionsOf(base, c)).toEqual(inventionsOf(base, c)); });
  it('gives each resident a gene-network runtime', () => { const rt = residentRuntime(base, mk([])).rt; expect(rt.rollouts).toBeGreaterThanOrEqual(4); expect(rt.beta).toBeGreaterThan(0); });
});
