import { describe, expect, it } from 'vitest';
import { naturalHistory, ancestryOf, describe as specimenDescription, MUTATION_CHANCE } from '@/lib/species';
import { rankNiches, type NicheContext } from '@/lib/niche';
import { beginAmnesiac, growLivingAtlas, ATLAS_BUILDING_STEPS, type AmnesiacState } from '@/lib/amnesiac';
import { growEvolution } from '@/lib/evolution';
import { rng } from '@/lib/library';
import { historyOf } from '@/lib/living-natural-history';
import { inheritFigure } from '@/lib/portrait';

const sites = [{ name: 'Grey Fen', x: 0, y: 0, terrain: 'marsh' }, { name: 'Long Pasture', x: 50, y: 0, terrain: 'plain' }, { name: 'Oak Ridge', x: 20, y: 45, terrain: 'forest' }];
const context = (extra: Partial<NicheContext> = {}): NicheContext => ({ ground: 'ruin meadow', counts: {}, coins: 30, population: 12, resentment: 4, uses: [], ...extra });
const cap = { brawn: 1, dexterity: 1, cunning: 2, scruple: -2, plasticity: 2 };
const opens = (ctx: NicheContext, trade: string) => rankNiches(cap, ctx, 5).some(x => x.niche.trade === trade);

describe('deep ecological constitution', () => {
  it('opens with exactly 2,000 biological years and elevated mutation incidence', () => {
    const h = naturalHistory(sites, 0, 7);
    expect(h.years).toBe(2000);
    expect(MUTATION_CHANCE).toBeGreaterThan(0.03 * 3);
    expect(h.lineages.some(l => l.parents.length > 0 && l.extinct === undefined)).toBe(true);
    expect(h.events.some(e => e.kind === 'hybrid')).toBe(true);
  });
  it('every parent is retrievable back to founding stock, with bounded citations', () => {
    const h = naturalHistory(sites, 12000, 7);
    const ids = new Set(h.lineages.map(l => l.id));
    expect(h.lineages.every(l => l.parents.every(p => ids.has(p)))).toBe(true);
    const child = h.lineages.find(l => l.extinct === undefined && l.parents.length);
    expect(child).toBeDefined();
    if (!child) throw new Error('Missing descendant');
    expect(ancestryOf(h, child.id).some(l => l.generation === 0)).toBe(true);
    expect(Math.max(...h.lineages.map(l => l.cite.length))).toBeLessThan(500);
  });
  it('prehistoric organisms are not bred by human settlements', () => {
    expect(naturalHistory(sites, 0, 7, [0, 1]).events.some(e => e.kind === 'breed')).toBe(false);
  });
  it('regional competition preserves both flora and fauna rather than a single dominant clade', () => {
    const h = naturalHistory(sites, 12000, 7);
    const alive = h.lineages.filter(l => l.extinct === undefined);
    for (const site of [0, 1, 2]) {
      expect(alive.some(l => l.siteIndex === site && l.kind === 'flora')).toBe(true);
      expect(alive.some(l => l.siteIndex === site && l.kind === 'fauna')).toBe(true);
    }
  });
  it('descriptions state an ancestral analogue, measured size and actual economic use', () => {
    const l = naturalHistory(sites, 0, 7).lineages.find(l => l.extinct === undefined);
    if (!l) throw new Error('No living species');
    expect(specimenDescription(l)).toContain(l.analogue);
    expect(specimenDescription(l)).toContain(`${Math.round(l.sizeCm ?? 0)} cm`);
    expect(specimenDescription(l)).toContain('Valued for');
  });
  it('adding survey infill cannot rewrite biological origins', () => {
    const s = beginAmnesiac(rng(1234)), h = historyOf(s);
    if (!s.world) throw new Error('Missing world');
    const extra = s.world.infill[0];
    if (!extra) throw new Error('Missing site');
    const altered = { ...s, world: { ...s.world, infill: [...s.world.infill, { ...extra, id: 'new-survey', x: extra.x + 1 }] } };
    expect(historyOf(altered).lineages).toEqual(h.lineages);
  });
  it('racing requires evolved speed, breeders, established kennels and coin', () => {
    expect(opens(context(), 'Dog breeder')).toBe(false);
    const resources = [{ id: 'fast', name: 'Cuen Cuford', value: 'racing', kind: 'fauna' }];
    expect(opens(context({ resources }), 'Dog breeder')).toBe(true);
    expect(opens(context({ resources, counts: { 'dog breeder': 1 } }), 'Dog race keeper')).toBe(false);
    expect(opens(context({ resources, counts: { 'dog breeder': 1 }, uses: ['coursing kennels'] }), 'Dog race keeper')).toBe(true);
    expect(opens(context({ resources, counts: { 'dog breeder': 1 }, uses: ['coursing kennels'], coins: 0 }), 'Dog race keeper')).toBe(false);
  });
  it('narcotics dens cannot emerge without a narcotic plant and growers', () => {
    expect(opens(context({ counts: { 'dreamweed grower': 1 } }), 'Narcotics seller')).toBe(false);
    expect(opens(context({ counts: { 'dreamweed grower': 1 }, resources: [{ id: 'sap', name: 'Dream reed', value: 'narcotic', kind: 'flora' }] }), 'Narcotics seller')).toBe(true);
  });
  it('casinos require an established venue, population and circulating wealth', () => {
    expect(opens(context(), 'Casino keeper')).toBe(false);
    expect(opens(context({ uses: ['dog racing track'] }), 'Casino keeper')).toBe(true);
    expect(opens(context({ uses: ['dog racing track'], coins: 0 }), 'Casino keeper')).toBe(false);
  });
  it('investigators follow recorded crime and existing constables', () => {
    expect(opens(context({ crimes: 1, counts: { constable: 1 } }), 'Watch investigator')).toBe(false);
    expect(opens(context({ crimes: 2, counts: { constable: 1 } }), 'Watch investigator')).toBe(true);
  });
  it('academic and religious occupations have distinct causal prerequisites', () => {
    expect(opens(context(), 'Genealogist')).toBe(false);
    expect(opens(context({ generations: 2 }), 'Genealogist')).toBe(true);
    expect(opens(context(), 'Proto scientist')).toBe(false);
    expect(opens(context({ techs: 1, resources: [1, 2, 3].map(id => ({ id: String(id), name: 'local', value: 'fibre', kind: 'flora' })) }), 'Proto scientist')).toBe(true);
    expect(opens(context(), 'Philosopher')).toBe(false);
    expect(opens(context({ uses: ['reading hall'] }), 'Philosopher')).toBe(true);
    expect(opens(context(), 'Cult leader')).toBe(false);
    expect(opens(context({ myths: 2, counts: { mystic: 1 } }), 'Cult leader')).toBe(true);
    expect(opens(context({ myths: 1, culture: { piety: 2 } }), 'Mystic')).toBe(true);
    expect(opens(context(), 'Archaeologist')).toBe(true);
  });
  it('new bodily variants occur more often while most slots retain parental origins', () => {
    const origins = Array.from({ length: 100 }, (_, i) => Object.values(inheritFigure(`child-${i}`, { id: 'm', entries: [] }, { id: 'f', entries: [] }).features)).flat();
    const own = origins.filter(v => v === 'own').length / origins.length;
    expect(own).toBeGreaterThan(0.2);
    expect(own).toBeLessThan(0.4);
  });
  it('a new occupational niche raises its real building and dependent on active ticks', () => {
    const s = beginAmnesiac(rng(2468));
    const g = s.world?.communities[0], c = s.characters.find(c => c.id === g?.residents[0]);
    const template = s.world?.buildings?.find(b => b.communityId === g?.id);
    if (!g || !c || !template || !s.world) throw new Error('Missing opening settlement');
    const citation = c.entries[0]?.citation;
    if (!citation) throw new Error('Missing citation');
    const keeper = { ...c, entries: [...c.entries, { section: 'Basics' as const, field: 'Occupation', value: 'Dog race keeper', points: null, citation, chapter: 1 }] };
    const buildings = ['shelter', 'coursing kennels', 'common hall'].map((use, i) => ({ ...template, id: `old-${i}`, builderId: c.id, use, x: template.x + i * 2, completedTick: 1, progress: ATLAS_BUILDING_STEPS }));
    const input: AmnesiacState = { ...s, characters: [keeper], world: { ...s.world, ticks: 4, communities: [{ ...g, residents: [c.id] }], buildings } };
    let next = growEvolution(input);
    expect(next.world?.buildings?.some(b => b.use === 'dog racing track')).toBe(true);
    const before = next.world?.ticks;
    // Reading/derivation never advances the world.
    historyOf(next);
    expect(next.world?.ticks).toBe(before);
    for (let i = 0; i < 30; i++) next = growLivingAtlas(next);
    const track = next.world?.buildings?.find(b => b.use === 'dog racing track');
    expect(track?.completedTick).toBeDefined();
    expect(next.world?.buildings?.some(b => b.use === 'race infirmary' && b.parentId === track?.id)).toBe(true);
  });
});