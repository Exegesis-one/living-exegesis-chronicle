import { describe, expect, it } from 'vitest';
import type { NativePerson } from '@/lib/native-civilization';
import { rememberedAdjustment } from '@/lib/native-technique';

const person = (dayRing: NonNullable<NativePerson['dayRing']>): NativePerson => ({
  id: 'thinker', name: 'thinker', nameParents: [], siteId: 'site', ancestorId: 'root',
  originEpisodeId: 'origin', known: {}, stories: [], games: [], dayRing,
});

describe('remembered technique experiments', () => {
  it('reverses a failed adjustment only when the same local problem returns', () => {
    const p = person([{ t: 80, kind: 'refine-fail', with: 'thinker', src: 'dwell:raise:up', obj: 'flood' }]);

    expect(rememberedAdjustment(p, 'dwell', 'flood', 1, 1, 0)).toEqual({ field: 'raise', direction: -1 });
    expect(rememberedAdjustment(p, 'dwell', 'wet', 1, 1, 0)).toBeUndefined();
    expect(rememberedAdjustment(p, 'dwell', 'flood', 1, 1, 1)).toBeUndefined();
  });

  it('continues a successful adjustment in its recorded direction', () => {
    const p = person([{ t: 80, kind: 'refine', with: 'thinker', src: 'dwell:thick:down', obj: 'cold' }]);

    expect(rememberedAdjustment(p, 'dwell', 'cold', 1, 1, 0)).toEqual({ field: 'thick', direction: -1 });
  });
});
