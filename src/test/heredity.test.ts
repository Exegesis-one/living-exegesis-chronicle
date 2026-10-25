import { describe, expect, it } from 'vitest';
import { foundationalMemory } from '@/lib/memory';
import { inheritFigure, figureFor } from '@/lib/portrait';
import { inheritCapacities, capacitiesOf } from '@/lib/niche';
import type { CharacterCard } from '@/lib/amnesiac';

const person = (id: string): CharacterCard => ({ id, entries: [] });
const plain = 'He went and came again, and nothing was changed in that place.';

describe('heredity and distinct lives', () => {
  it('neighbours reading the same passage keep different core memories', () => {
    const texts = new Set(Array.from({ length: 20 }, (_, i) => foundationalMemory(plain, 0, `resident-${i}`).text));
    expect(texts.size).toBeGreaterThanOrEqual(18);
  });
  it('a memory is stable for the same person', () => {
    expect(foundationalMemory(plain, 0, 'r1').text).toBe(foundationalMemory(plain, 0, 'r1').text);
  });
  it('each heritable feature comes from mother, father or (rarely) the child', () => {
    const mother = person('m'), father = person('f');
    const { figure, features } = inheritFigure('child-1', mother, father);
    for (const [slot, from] of Object.entries(features)) {
      const k = slot as keyof typeof figure;
      if (from === 'mother') expect(figure[k]).toBe(figureFor(mother)[k]);
      if (from === 'father') expect(figure[k]).toBe(figureFor(father)[k]);
    }
    expect(Object.keys(features)).toHaveLength(8);
  });
  it('child capacities stay within one step of the parents’ mean in a fed house', () => {
    const mother = person('m2'), father = person('f2'), m = capacitiesOf(mother), f = capacitiesOf(father);
    const k = inheritCapacities('kid', mother, father, { hungry: false, poor: false });
    for (const key of Object.keys(k) as (keyof typeof k)[]) expect(Math.abs(k[key] - (m[key] + f[key]) / 2)).toBeLessThanOrEqual(1.5);
  });
  it('saved inherited capacities win over derived ones', () => {
    expect(capacitiesOf({ ...person('x'), capacities: { brawn: 2 } }).brawn).toBe(2);
  });
});
