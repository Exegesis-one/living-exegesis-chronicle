import { describe, expect, it } from 'vitest';
import { tellTale } from './procedural-lore';
import { traditionOf } from './cellular-patterns';

const c: any = { id: 'r1', entries: [{ field: 'Name', value: 'Ama' }], life: { drive: 'restitution', food: 1, morale: 1, stores: {}, log: [{ tick: 4, kind: 'social', text: 'The ford flooded and the mill stone was lost' }] } };
const s: any = { characters: [c], places: [], world: { events: [] } };
describe('procedural lore', () => {
  it('is deterministic per resident and index', () => { expect(tellTale(s, c, 3)).toEqual(tellTale(s, c, 3)); });
  it('always names its real seed', () => { expect(tellTale(s, c, 0)!.seed).toContain('mill stone'); });
  it('tells nothing without lived seeds', () => { expect(tellTale({ ...s }, { ...c, life: undefined }, 0)).toBeNull(); });
  it('worlds vary in tradition', () => { expect(new Set(Array.from({ length: 40 }, (_, i) => traditionOf(i).tradition)).size).toBeGreaterThan(2); });
});
