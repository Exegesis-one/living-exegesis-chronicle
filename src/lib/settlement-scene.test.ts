import { describe, it, expect } from 'vitest';
import { attireOf, materialOf } from './settlement-scene';
const base = { id: 'p', name: 'a', nameParents: [], siteId: 's', ancestorId: 'x', originEpisodeId: 'e', known: {}, stories: [], games: [] } as never;
describe('settlement scene', () => {
  it('hardship plus lattice gives a vest', () => { expect(attireOf({ ...(base as object), trials: 3, known: { 'tool:3': { form: [], receiptId: 'r' } } } as never).garment).toBe('interlaced-vest'); });
  it('a large store without trials gives a mantle', () => { expect(attireOf({ ...(base as object), store: 16 } as never).garment).toBe('patterned-mantle'); });
  it('knowing the probe means carrying it', () => { expect(attireOf({ ...(base as object), known: { 'tool:1': { form: [], receiptId: 'r' } } } as never).carried).toBe('probe'); });
  it('wet ground builds in reed', () => { expect(materialOf({ moist: 0.9, elev: 0 })).toBe('reed'); });
});
