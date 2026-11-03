import { describe, expect, it } from 'vitest';
import { livingVernacular, vernacularDrift } from './vernacular';
import type { AmnesiacState, CharacterCard, Community } from './amnesiac';

const person = (id: string, generation: number): CharacterCard => ({ id, entries: [], kin: { lineage: 'X', generation, sex: 'f' } } as unknown as CharacterCard);
const world = (gens: number[]) => {
  const chars = gens.map((g, i) => person(`r${i}`, g));
  const g = { id: 'community-0', name: 'Strathbrook-Meadow', residents: chars.map(c => c.id), customs: [], naming: { dialectIndex: 0, layers: [{ name: 'Strathbrook-Meadow', tick: 0, reason: '', evidence: [] }] } } as unknown as Community;
  return { s: { version: 1, chapter: 1, phase: 'development', rolls: 0, characters: chars, places: [], cards: [], journal: [], current: null, world: { ticks: 0, infill: [], communities: [g] } } as unknown as AmnesiacState, g };
};

describe('living vernacular', () => {
  it('keeps the inscribed sound while every living resident is a founder', () => {
    const { s, g } = world([0, 0, 0]);
    expect(vernacularDrift(s, g).drift).toBe(0);
    expect(livingVernacular(s, g)?.spoken).toBe('Strathbrook-Meadow');
  });
  it('drifts partway with one founder among many descendants, without a folk reading', () => {
    const { s, g } = world([0, 2, 2, 2, 2, 2, 2, 2, 2, 2]);
    const v = livingVernacular(s, g)!;
    expect(v.drift).toBeGreaterThan(0);
    expect(v.spoken).not.toBe('Strathbrook-Meadow');
    expect(v.folk).toBeUndefined();
  });
  it('drift grows continuously with lineage depth', () => {
    expect(vernacularDrift(...Object.values(world([1, 1])) as [AmnesiacState, Community]).drift)
      .toBeLessThan(vernacularDrift(...Object.values(world([3, 3])) as [AmnesiacState, Community]).drift);
  });
  it('offers a schema-grounded folk reading only once no founder lives', () => {
    const { s, g } = world([3, 3, 4]);
    const v = livingVernacular(s, g)!;
    expect(v.folk).toBeDefined();
    expect(['the land answers what is given or withheld', 'every act is owed against a debt', 'uncleanness passes by touch and threshold', 'what the ancestors did binds their heirs']).toContain(v.folk!.mechanism);
  });
});
