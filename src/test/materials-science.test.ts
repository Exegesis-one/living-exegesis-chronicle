import { describe, expect, it } from 'vitest';
import { mechanicalBehaviorOf, onsetMannerOf } from '@/lib/materials-science';

describe('mechanicalBehaviorOf', () => {
  it('goods is not physical matter', () => expect(mechanicalBehaviorOf('goods')).toBeUndefined());
  it('fish and meat are viscous tissue, not fluid', () => {
    expect(mechanicalBehaviorOf('fish')).toBe('viscous');
    expect(mechanicalBehaviorOf('meat')).toBe('viscous');
  });
  it('herbs are fibrous, grain granular', () => {
    expect(mechanicalBehaviorOf('herbs')).toBe('fibrous');
    expect(mechanicalBehaviorOf('grain')).toBe('granular');
  });
  it('stone brittle, clay plastic', () => {
    expect(mechanicalBehaviorOf('stone')).toBe('brittle');
    expect(mechanicalBehaviorOf('clay')).toBe('plastic');
  });
});

describe('onsetMannerOf', () => {
  it('vowel-initial words have no manner', () => expect(onsetMannerOf('agni')).toBeUndefined());
  it('classifies consonant onsets', () => {
    expect(onsetMannerOf('kawa')).toBe('plosive');
    expect(onsetMannerOf('shila')).toBe('fricative');
    expect(onsetMannerOf('chie')).toBe('affricate');
    expect(onsetMannerOf('mizu')).toBe('nasal');
    expect(onsetMannerOf('luz')).toBe('liquid');
  });
});

import { MANNER_FOR_BEHAVIOR } from '@/lib/materials-science';
describe('regime to manner', () => {
  it('viscous joins fluid in the flow family rather than inventing a sixth manner', () => {
    expect(MANNER_FOR_BEHAVIOR.viscous).toBe('liquid');
    expect(new Set(Object.values(MANNER_FOR_BEHAVIOR)).size).toBe(5);
  });
});
