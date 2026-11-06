import { describe, expect, it } from 'vitest';
import { vernacularOf } from '@/lib/translation-dossier';

describe('vernacular extraction', () => {
  it('takes the local sound-word from a generated name', () => { expect(vernacularOf('JarGlazed Glazed jar')).toBe('JarGlazed'); });
  it('ignores plain English names', () => { expect(vernacularOf('glazed jar')).toBeUndefined(); expect(vernacularOf('Mill')).toBeUndefined(); });
});
