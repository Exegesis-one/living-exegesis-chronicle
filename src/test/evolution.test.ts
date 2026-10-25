import { describe, it, expect } from 'vitest';
import { beginAmnesiac, type CharacterCard } from '@/lib/amnesiac';
import { rng } from '@/lib/library';
import { chooseNiche, rankNiches, type Capacities, type NicheContext } from '@/lib/niche';
import { cultureDistance, evolveCulture } from '@/lib/culture';

const cap = (o: Partial<Capacities> = {}): Capacities => ({ brawn: 0, dexterity: 0, cunning: 0, scruple: 0, plasticity: 0, ...o });
const ctx = (o: Partial<NicheContext> = {}): NicheContext => ({ ground: 'coast inlet trout shallow hares in the long grass', counts: {}, coins: 0, population: 4, resentment: 0, uses: [], ...o });

describe('niches, crowding and dispositions', () => {
  it('a crowded fishery sends a newcomer to the untouched hare ground', () => {
    const t = chooseNiche(cap({ dexterity: 1 }), ctx({ counts: { fisher: 10 } }), 7).trade;
    expect(t).not.toBe('Fisher');
  });
  it('illicit trades are closed to the scrupulous', () => {
    const open = ctx({ coins: 40, population: 12, resentment: 5 });
    expect(rankNiches(cap({ scruple: 1, cunning: 2 }), open, 1).some(x => x.niche.illicit)).toBe(false);
    expect(rankNiches(cap({ scruple: -2, cunning: 2 }), open, 1).some(x => x.niche.illicit)).toBe(true);
  });
  it('a gambling den needs coin in circulation', () => {
    expect(rankNiches(cap({ scruple: -2, cunning: 2 }), ctx({ coins: 0, population: 12 }), 1).some(x => x.niche.trade === 'Hazard keeper')).toBe(false);
  });
});

describe('a generated world', () => {
  const world = beginAmnesiac(rng(4242));
  const residents = world.characters.filter((c: CharacterCard) => c.communityId);
  const trade = (c: CharacterCard) => [...c.entries].reverse().find(e => e.field === 'Occupation')?.value;
  it('residents spread over many trades', () => {
    const counts = new Map<string, number>();
    for (const c of residents) counts.set(trade(c)!, (counts.get(trade(c)!) ?? 0) + 1);
    expect(counts.size).toBeGreaterThanOrEqual(8);
    expect(Math.max(...counts.values()) / residents.length).toBeLessThan(0.35);
  });
  it('communities on similar ground still hold different cultures', () => {
    const g = world.world!.communities;
    const a = g[0]!, b = g[1]!;
    expect(cultureDistance(evolveCulture(world, a), evolveCulture(world, { ...b, siteId: a.siteId }))).toBeGreaterThan(0.5);
  });
});
