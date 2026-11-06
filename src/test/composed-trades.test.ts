import { describe, it, expect } from 'vitest';
import { composeTrade, composeTrades, parseComposedTrade } from '@/lib/composed-trades';
import { rankNiches, nicheOf, type Capacities, type NicheContext } from '@/lib/niche';
import { beginAmnesiac, type CharacterCard } from '@/lib/amnesiac';
import { rng } from '@/lib/library';

const cap = (o: Partial<Capacities> = {}): Capacities => ({ brawn: 0, dexterity: 0, cunning: 0, scruple: 0, plasticity: 0, ...o });
const ctx = (o: Partial<NicheContext> = {}): NicheContext => ({ ground: 'open plain', counts: {}, coins: 0, population: 4, resentment: 0, uses: [], ...o });

describe('compositional trades', () => {
  it('no lineage in reach means no composed trade', () => {
    expect(composeTrades([])).toEqual([]);
    expect(rankNiches(cap(), ctx(), 1).some(x => x.niche.composed)).toBe(false);
  });
  it('a trade names the local lineage and an operation its matter affords', () => {
    const t = composeTrade({ id: 'flora-1-thornwort', name: 'thornwort', value: 'food', kind: 'flora', regime: 'granular' })!;
    // The agent noun is drawn from the real corpus itself (src/lib/corpus/books.json), not a hand-typed
    // list, so this is the deterministic word granular affords for this seed, not "thresher"/"grinder".
    expect(t.trade).toBe('Thornwort superiorer');
    expect(t.gathers).toEqual(['grain']);
    expect(t.citation.text.length).toBeGreaterThan(0); // a real, openable source line backs the name
  });
  it('matter without a mechanical regime, and socially gated uses, compose nothing', () => {
    expect(composeTrade({ id: 'a', name: 'x', value: 'food', kind: 'flora' })).toBeUndefined();
    expect(composeTrade({ id: 'b', name: 'y', value: 'racing', kind: 'fauna', regime: 'fibrous' })).toBeUndefined();
  });
  it('a composed trade closes once its lineage leaves reach', () => {
    const r = { id: 'fauna-2-mirefin', name: 'mirefin', value: 'food', kind: 'fauna', regime: 'viscous' as const };
    expect(rankNiches(cap(), ctx({ resources: [r] }), 1).some(x => x.niche.composed)).toBe(true);
    const name = composeTrade(r)!.trade;
    expect(rankNiches(cap(), ctx({ resources: [] }), 1).some(x => x.niche.trade === name)).toBe(false);
  });
  it('saved composed trades recover their work from the name alone', () => {
    // Fluid and viscous share one manner (materials-science.ts) and therefore one word pool, so a
    // recovered regime may land as either — composed-trades.ts documents this as harmless since both
    // share one COMPOSED_FIT (niche.ts) and one AFFORDANCE table, which is what the building assertion
    // below actually guards.
    expect(['fluid', 'viscous']).toContain(parseComposedTrade('Mirefin whisperingser')?.regime);
    expect(nicheOf('Mirefin whisperingser')?.building).toBe('mirefin rendering hearth');
    expect(parseComposedTrade('Fisher')).toBeUndefined();
  });
  it('real worlds take up trades composed from their own lineages', () => {
    const w = beginAmnesiac(rng(4242));
    const trades = w.characters.filter((c: CharacterCard) => c.communityId).map(c => [...c.entries].reverse().find(e => e.field === 'Occupation')?.value ?? '');
    expect(trades.some(t => parseComposedTrade(t))).toBe(true);
  });
});
