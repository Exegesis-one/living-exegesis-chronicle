import { describe, expect, it } from 'vitest';
import { livingVernacular, namingWitnesses, vernacularDrift } from './vernacular';
import { kinAge } from './kinship';
import type { AmnesiacState, CharacterCard, Community } from './amnesiac';

// Born residents get bornYear after the naming by default, so they never witnessed it.
const person = (id: string, generation: number, extra: Partial<CharacterCard> = {}, bornYear: number | undefined = 50): CharacterCard =>
  ({ id, entries: [], kin: { lineage: 'X', generation, sex: 'f', ...(bornYear !== undefined ? { bornYear } : {}) }, ...extra } as unknown as CharacterCard);
const worldOf = (chars: CharacterCard[], ticks = 1200, namedTick = 0) => {
  const g = { id: 'community-0', name: 'Strathbrook-Meadow', residents: chars.map(c => c.id), customs: [], naming: { dialectIndex: 0, layers: [{ name: 'Strathbrook-Meadow', tick: namedTick, reason: '', evidence: [] }] } } as unknown as Community;
  return { s: { version: 1, chapter: 1, phase: 'development', rolls: 0, characters: chars, places: [], cards: [], journal: [], current: null, world: { ticks, infill: [], communities: [g] } } as unknown as AmnesiacState, g };
};
const world = (gens: number[]) => worldOf(gens.map((g, i) => person(`r${i}`, g)));

describe('living vernacular', () => {
  it('keeps the inscribed sound while every living resident is a founder', () => {
    const { s, g } = world([0, 0, 0]);
    expect(vernacularDrift(s, g).drift).toBe(0);
    expect(livingVernacular(s, g)?.spoken).toBe('Strathbrook-Meadow');
  });
  it('drift grows continuously with lineage depth', () => {
    expect(vernacularDrift(...Object.values(world([1, 1])) as [AmnesiacState, Community]).drift)
      .toBeLessThan(vernacularDrift(...Object.values(world([3, 3])) as [AmnesiacState, Community]).drift);
  });
  it('offers a schema-grounded folk reading once no witness of the naming remains', () => {
    const { s, g } = world([3, 3, 4]);
    const v = livingVernacular(s, g)!;
    expect(v.witnesses).toBe(0);
    expect(v.folk).toBeDefined();
    expect(['the land answers what is given or withheld', 'every act is owed against a debt', 'uncleanness passes by touch and threshold', 'what the ancestors did binds their heirs']).toContain(v.folk!.mechanism);
  });
  it('a young resident born before the naming blocks folk reading', () => {
    const { s, g } = worldOf([person('r0', 3, {}, 0), person('r1', 3), person('r2', 4)], 120);
    expect(livingVernacular(s, g)!.witnesses).toBe(1);
    expect(livingVernacular(s, g)!.folk).toBeUndefined();
  });
  it('a witness aged 55 or over no longer blocks folk reading', () => {
    const { s, g } = worldOf([person('r0', 3, {}, 0), person('r1', 3), person('r2', 4)], 12 * 60);
    expect(namingWitnesses(s, g)).toHaveLength(0);
    expect(livingVernacular(s, g)!.folk).toBeDefined();
  });
  it('a later immigrant (generation 0) is not a naming witness', () => {
    const { s, g } = worldOf([person('resident-453', 0, {}, undefined), person('r1', 3), person('r2', 4)], 480, 258);
    expect(namingWitnesses(s, g)).toHaveLength(0);
  });
  it('arrivals present at the naming count, and the latest inscription is the anchor', () => {
    const early = person('resident-260', 0, { arrivalTick: 260 }, undefined);
    const { s, g } = worldOf([early], 300, 258);
    if (kinAge(early, s) < 55) expect(namingWitnesses(s, g)).toHaveLength(1);
    expect(namingWitnesses(worldOf([early], 300, 400).s, worldOf([early], 300, 400).g)).toHaveLength(kinAge(early, s) < 55 ? 1 : 0);
  });
});

describe('kinAge for arrivals', () => {
  it('ages with elapsed chronicle years since arrival; unknown arrivals stay fixed', () => {
    const c = person('resident-0', 0, {}, undefined);
    const at = (ticks: number) => ({ world: { ticks } } as unknown as AmnesiacState);
    expect(kinAge(c, at(240)) - kinAge(c, at(0))).toBe(20);
    const legacy = person('c3', 0, {}, undefined);
    expect(kinAge(legacy, at(240))).toBe(kinAge(legacy, at(0)));
  });
});
