import { describe, it, expect } from 'vitest';
import { beginAmnesiac } from '@/lib/amnesiac';
import { rng } from '@/lib/library';
import { kinOf, desirability, familyLine } from '@/lib/kinship';
import { standings } from '@/lib/asymmetry';
import { heritageOf, precedentFor, HERITAGES } from '@/lib/corpus-reasoning';
import { ledgerOf } from '@/lib/events';
import { objectionGrounds } from '@/lib/objections';

const world = beginAmnesiac(rng(12345));

describe('kinship and asymmetry', () => {
  it('traces every resident to a family line', () => {
    const residents = world.characters.filter(c => c.communityId);
    expect(residents.length).toBeGreaterThan(0);
    expect(residents.every(c => !!kinOf(c).lineage)).toBe(true);
    expect(residents.some(c => c.kin?.parents?.length)).toBe(true);
  });
  it('records marriages and births, children carrying a parent lineage', () => {
    const kinds = new Set(ledgerOf(world).map(e => e.kind));
    expect(kinds.has('marriage')).toBe(true);
    const born = world.characters.filter(c => c.kin?.parents?.length && c.kin.bornYear !== undefined && c.id.startsWith('born-'));
    for (const child of born) {
      const father = world.characters.find(c => child.kin!.parents!.includes(c.id) && kinOf(c).sex === 'm');
      if (father) expect(child.kin!.lineage).toBe(kinOf(father).lineage);
    }
  });
  it('spouses are mutual', () => {
    for (const c of world.characters) if (c.kin?.spouseId) expect(world.characters.find(x => x.id === c.kin!.spouseId)?.kin?.spouseId).toBe(c.id);
  });
  it('communities diverge in wealth', () => {
    const w = standings(world).map(x => x.wealth);
    expect(Math.max(...w)).toBeGreaterThan(Math.min(...w));
  });
  it('a family answer names the line', () => {
    const c = world.characters.find(x => x.communityId)!;
    expect(familyLine(world, c)).toContain(kinOf(c).lineage);
    expect(desirability(world, c)).toBeGreaterThanOrEqual(0);
  });
});

describe('corpus reasoning', () => {
  it('covers six books and cites a real sentence of the heritage book', () => {
    expect(HERITAGES.map(h => h.book).sort()).toEqual([0, 1, 2, 3, 4, 5]);
    const c = world.characters.find(x => x.communityId)!;
    const p = precedentFor(c, 'who owns the grain store');
    expect(p.heritage).toBe(heritageOf(c).id);
    expect(p.citation?.cite).toBeTruthy();
    expect(objectionGrounds(world, c, 'Who owns the grain store?').some(g => g.key.startsWith('precedent:'))).toBe(true);
  });
});
