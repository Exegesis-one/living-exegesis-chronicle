import { describe, expect, it } from 'vitest';
import { suggestEntry } from '@/lib/amnesiac';
import { landscapeFeatures } from '@/lib/atlas';

describe('passage-grounded geographical suggestions', () => {
  it('keeps coastal readings coastal and forest readings wooded across alternative drafts', () => {
    for (let variant = 0; variant < 16; variant++) {
      const coast = suggestEntry('The sea washes the shore.', 'place', {}, variant);
      const forest = suggestEntry('Trees fill the forest.', 'place', {}, variant);
      expect(landscapeFeatures(coast.note)).toContain('coast');
      expect(landscapeFeatures(forest.note)).toContain('forest');
      expect(coast).toEqual(suggestEntry('The sea washes the shore.', 'place', {}, variant));
    }
  });
  it('building readings produce buildings rather than unrelated geographical features', () => {
    for (let variant = 0; variant < 16; variant++) {
      const building = suggestEntry('The sea washes the shore.', 'place', { kind: 'building' }, variant);
      expect(landscapeFeatures(building.note)).toContain('building');
    }
  });
});