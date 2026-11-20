import { describe, it, expect } from 'vitest';
import { attireOf, materialOf, dwellingsOf } from './settlement-scene';
import type { NativeCivilization } from './native-civilization';
const base = { id: 'p', name: 'a', nameParents: [], siteId: 's', ancestorId: 'x', originEpisodeId: 'e', known: {}, stories: [], games: [] } as never;
describe('settlement scene', () => {
  it('hardship plus lattice gives a vest', () => { expect(attireOf({ ...(base as object), trials: 3, known: { 'tool:3': { form: [], receiptId: 'r' } } } as never).garment).toBe('interlaced-vest'); });
  it('a large store without trials gives a mantle', () => { expect(attireOf({ ...(base as object), store: 16 } as never).garment).toBe('patterned-mantle'); });
  it('knowing the probe means carrying it', () => { expect(attireOf({ ...(base as object), known: { 'tool:1': { form: [], receiptId: 'r' } } } as never).carried).toBe('probe'); });
  it('wet ground builds in reed', () => { expect(materialOf({ moist: 0.9, elev: 0 })).toBe('reed'); });
  it('recorded worlds do not invent dwellings from population counts', () => {
    const world = { people: [{ ...(base as object), siteId: 's' }], shelters: { at: {} }, ticks: 100 } as unknown as NativeCivilization;
    expect(dwellingsOf(world, 's', { moist: 0.9, elev: 0 })).toEqual([]);
  });
  it('recorded workshops retain their materials and lack of roof', () => {
    const world = { ticks: 100, people: [{ ...(base as object), siteId: 's' }], shelters: { at: {
      workshop: { id: 'workshop', kind: 'workshop', since: 50, by: ['p'], materials: ['stone'], features: ['wall', 'work:hunt'] },
      future: { id: 'future', kind: 'hall', since: 101, by: ['p'], materials: ['wood'], features: ['roof'] }
    } } } as unknown as NativeCivilization;
    const shown = dwellingsOf(world, 's', { moist: 0.9, elev: 0 });
    expect(shown).toHaveLength(1);
    expect(shown[0]).toMatchObject({ id: 'workshop', material: 'stone', roof: 'none', workshop: true });
  });
});
