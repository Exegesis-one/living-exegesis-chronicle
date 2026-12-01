import { describe, expect, it } from 'vitest';
import { buildingGrammar, builderTechniques } from '@/lib/building-grammar';
import { buildingPlan } from '@/lib/isometric-architecture';
import { nextFeature, recordConstruction, cloneShelters, type Shelter } from '@/lib/native-shelter';
import type { Tech } from '@/lib/native-technique';
import type { NativeCivilization, NativePerson } from '@/lib/native-civilization';
import { enableSystems } from '@/lib/native-systems';
import { TECH } from '@/lib/native-technique';

const shelter = (over: Partial<Shelter> = {}): Shelter => ({ id: 'house', kind: 'built', tx: 2, ty: 3, quality: .5, room: 4, opening: 1, features: ['wall', 'roof'], materials: ['stone', 'thatch'], by: ['maker'], since: 100, ...over });
const tech = (over: Partial<Tech> = {}): Tech => ({ id: 'early-post', domain: 'dwell', material: 'wood', method: 'post', form: { thick: .8, pitch: .8, raise: .8 }, fit: .8, name: 'raised timber', by: 'maker', tick: 50, gen: 2, ...over });
const grammar = (s: Shelter, t: Tech, problems: Record<string, number> = {}) => buildingGrammar(s, s.features, { techniques: [t], problems });

describe('world-grounded structural combinations', () => {
  it('combines timber brackets, sweeping rain eaves and raised flood piers from recorded practice', () => {
    const s = shelter({ kind: 'hall', materials: ['wood', 'fibre'] });
    expect(grammar(s, tech(), { wet: .8, flood: .7 })).toMatchObject({ covering: 'fibre', roof: 'swept', frame: 'bracketed', foundation: 'piers', tiers: 2 });
  });
  it('does not substitute imaginary timber when the only recorded materials are stone and thatch', () => {
    expect(grammar(shelter(), tech(), { wet: 1, flood: 1 })).toMatchObject({ wall: 'stone', roof: 'gable', frame: 'plain', foundation: 'low' });
  });
  it('does not backdate later technology into an older house', () => {
    const s = shelter({ materials: ['wood', 'fibre'] });
    const g = grammar(s, tech({ tick: 101 }), { wet: .8, flood: .7 });
    expect(g.roof).toBe('gable'); expect(g.sources).not.toContain('early-post');
  });
  it('combines battered mineral walls and a dome without invented advanced materials', () => {
    const s = shelter({ materials: ['stone'] });
    expect(grammar(s, tech({ material: 'stone', method: 'stack', form: { thick: .9, pitch: .2 } }), { cold: .8 })).toMatchObject({ mass: 'battered', roof: 'dome', frame: 'plain', covering: 'stone' });
  });
  it('allows rounded packed clay and flat dry roofs without inventing a pressure hull', () => {
    const s = shelter({ materials: ['clay'] });
    expect(grammar(s, tech({ material: 'clay', method: 'pack', form: { thick: .8, pitch: .1 } }), { wet: .1 })).toMatchObject({ mass: 'rounded', roof: 'flat', covering: 'clay' });
  });
  it('keeps unknown imported materials out of structural defaults', () => {
    const s = shelter({ materials: ['polymer', 'glass', 'metal'] });
    const g = buildingGrammar(s, s.features);
    expect(g.wall).toBeUndefined(); expect(g.covering).toBeUndefined();
    expect(buildingPlan(s, s.features)).toMatchObject({ roof: false, timber: false, masonry: false });
  });
  it('does not turn a hearth into a stone chimney without recorded stone', () => {
    const s = shelter({ materials: ['wood', 'fibre'] });
    expect(buildingPlan(s, ['wall', 'roof', 'hearth']).chimney).toBe(false);
  });
  it('retains exact biological-use source tokens and never mutates the record', () => {
    const s = shelter({ materials: ['wood', 'fibre', 'pole:lineage-7'] }), before = JSON.stringify(s);
    expect(grammar(s, tech()).sources).toContain('pole:lineage-7');
    expect(JSON.stringify(s)).toBe(before);
  });
  it('only reads techniques held by actual named builders or the recorded owner', () => {
    const w = { people: [{ id: 'maker', tech: [tech()] }, { id: 'stranger', tech: [tech({ id: 'unrelated' })] }] } as unknown as NativeCivilization;
    expect(builderTechniques(w, shelter()).map(t => t.id)).toEqual(['early-post']);
  });
  it('freezes actual practice at construction work and survives cloning without later skill drift', () => {
    const s = shelter({ materials: ['wood', 'fibre'] }), t = tech({ tick: 120 });
    const maker = { id: 'maker', tech: [t] } as unknown as NativePerson;
    recordConstruction(s, [maker], 140);
    const copy = cloneShelters({ tick: 140, at: { house: s } })?.at['house'];
    if (!copy) throw new Error('Construction snapshot missing');
    t.method = 'pile'; t.form['pitch'] = 0;
    expect(copy.construction?.at).toBe(140);
    expect(copy.construction?.technique.method).toBe('post');
    expect(buildingGrammar(copy, copy.features, { techniques: [t], problems: { wet: .8, flood: .8 } }).roof).toBe('swept');
    expect(JSON.parse(JSON.stringify(copy)).construction.technique.id).toBe('early-post');
  });
  it('never captures a construction technique made from an absent substance', () => {
    const s = shelter(); recordConstruction(s, [{ tech: [tech({ material: 'metal' })] } as unknown as NativePerson], 140);
    expect(s.construction).toBeUndefined();
  });
  it('does not display later recorded construction in an earlier historical view', () => {
    const s = shelter({ materials: ['wood', 'fibre'], construction: { at: 140, technique: tech({ tick: 120 }) } });
    expect(buildingGrammar(s, s.features, { techniques: [], problems: { wet: .8 }, atTick: 139 }).roof).toBe('gable');
    expect(buildingGrammar(s, s.features, { techniques: [], problems: { wet: .8 }, atTick: 140 }).roof).toBe('swept');
  });
  it('enables dwelling evolution for active worlds without switching on unrelated technique domains', () => {
    const before = { on: TECH.on, dwell: TECH.dwell };
    try { TECH.on = false; TECH.dwell = false; enableSystems(); expect(TECH.dwell).toBe(true); expect(TECH.on).toBe(false); }
    finally { TECH.on = before.on; TECH.dwell = before.dwell; }
  });
});

describe('construction cannot invent a supplied material', () => {
  const world = { descent: { tools: [{ process: 'separating interlaced', values: { yield: .4 } }] }, people: [] } as unknown as NativeCivilization;
  it('records fibre rather than nonexistent thatch when fibre is the available roof covering', () => {
    const s = shelter({ features: ['windbreak', 'bedding', 'wall'] });
    expect(nextFeature(world, s, ['fibre', 'wood'])).toEqual({ feature: 'roof', uses: ['fibre', 'wood'] });
  });
  it('cannot make a stone hearth when there is no stone at hand', () => {
    const s = shelter({ features: ['windbreak', 'bedding', 'wall', 'roof'] });
    expect(nextFeature(world, s, ['wood', 'fibre'])).toBeUndefined();
  });
});
describe('Johnstown-style house details come from the record', () => {
  const hearth = (method: string, over: Partial<Tech> = {}): Tech => tech({ id: `hearth-${method}`, domain: 'hearth', material: 'stone', method, name: `${method} hearth`, tick: 40, ...over });
  const home = shelter({ features: ['wall', 'roof', 'hearth'] });
  const plan = (techniques: Tech[], extra: Partial<Parameters<typeof buildingPlan>[2]> = {}) => buildingPlan(home, home.features, { problems: {}, techniques, ...extra });
  it('builds a chimney only for a recorded flue', () => {
    expect(plan([hearth('flue')])).toMatchObject({ chimney: true, grammar: { hearth: 'flue' } });
    for (const m of ['open', 'pit', 'ring', 'bank']) expect(plan([hearth(m)])).toMatchObject({ chimney: false, grammar: { hearth: m } });
  });
  it('does not invent a flue when no way of keeping fire was recorded, even in a stone house', () => {
    expect(plan([])).toMatchObject({ chimney: false, grammar: { hearth: undefined } });
  });
  it('does not use a hearth practice learned after the house was built', () => {
    expect(plan([hearth('flue', { tick: 150 })]).grammar.hearth).toBeUndefined();
  });
  it('grades materials and show from the household standing', () => {
    expect(plan([], { wealth: .1 }).grammar).toMatchObject({ grade: -1, ornament: 0 });
    expect(plan([], { wealth: .5 }).grammar).toMatchObject({ grade: 0, ornament: 0 });
    expect(plan([], { wealth: .8 }).grammar).toMatchObject({ grade: 1, ornament: 1 });
    expect(plan([], { wealth: .95 }).grammar.ornament).toBe(2);
    expect(plan([]).grammar.grade).toBe(0);
  });
  it('names the lineage from the practice the builders actually descend from', () => {
    const a = plan([tech({ material: 'stone' })], { roots: { 'early-post': 'root-a' } }).grammar.lineage;
    const b = plan([tech({ material: 'stone' })], { roots: { 'early-post': 'root-b' } }).grammar.lineage;
    expect(a).toBe('root-a'); expect(b).toBe('root-b');
    expect(plan([]).grammar.lineage).toBe('');
  });
});
