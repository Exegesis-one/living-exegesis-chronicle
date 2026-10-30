import { describe, it, expect } from 'vitest';
import { emptyAmnesiac, beginAmnesiac, growLivingAtlas, characterName, type AmnesiacState, type CharacterCard } from '../lib/amnesiac';
import { rng } from '../lib/library';
import { deriveFoundingCustoms, stageFor, type FoundingAtoms } from '../lib/superstition';
import { extractGenerationSignals, EVENT_CHANNEL } from '../lib/signal-extraction';
import { runTransmissionTick } from '../lib/atomic-culture';
import { repairCharacterNames } from '../lib/unique-names';
import { decodeBook, encodeBook } from '../lib/book-save';
const cite = { text: 'Remember the water and the work.', cite: 'Ecclesiastes 1.1.1', note: 'Original' };
const atoms: FoundingAtoms = { seed: 42, siteId: 'marsh', terrain: 'marsh', resource: 'Reed', founderId: 'first', trade: 'tanner', scruple: 2, heritage: 'Ecclesiastes', citation: cite };
const person = (id: string): CharacterCard => ({ id, communityId: 'g', entries: [{ section: 'Basics', field: 'Name', value: 'Neighben Recallmore', points: null, citation: cite, chapter: 1 }, { section: 'Basics', field: 'Occupation', value: 'tanner', points: null, citation: cite, chapter: 1 }] });
const fixture = (): AmnesiacState => ({ ...emptyAmnesiac(), characters: [person('first'), person('second')], world: { ticks: 240, infill: [{ id: 'marsh', x: 0, y: 0, name: 'Reed Acre', terrain: 'marsh', description: 'marsh', anchors: [], rule: 'survey', flora: ['Reed — wet ground'] }], communities: [{ id: 'g', name: 'Reed Commons', siteId: 'marsh', residents: ['first', 'second'], foundedTick: 0, customs: [], visits: 0 }], events: [{ id: 'e', tick: 120, year: 10, kind: 'blight', text: 'grain failed', motifs: [], citation: cite, settlementId: 'g', witnesses: ['first'] }] } });
describe('grounded cultural foundations', () => {
  it('starts with at least three distinct customs from real atoms, keeping the original citation', () => {
    const customs = deriveFoundingCustoms(atoms); expect(customs.length).toBeGreaterThanOrEqual(3); expect(new Set(customs.map(c => c.practice)).size).toBe(customs.length);
    expect(customs.every(c => c.atoms.citation === cite && c.atoms.founderId === 'first')).toBe(true);
    expect(deriveFoundingCustoms({ ...atoms, seed: 43 })).not.toEqual(customs);
  });
  it('reserves theology for cascading depth 5+, folk religion for sustained depth 3+, calendars for oscillation', () => {
    expect(stageFor(5, 'cascading')).toBe('theology'); expect(stageFor(5, 'sustained')).toBe('folk religion'); expect(stageFor(3, 'sustained')).toBe('folk religion'); expect(stageFor(2, 'oscillating')).toBe('ritual calendar'); expect(stageFor(1.5, 'spike')).toBe('superstition');
  });
  it('samples generation 240 only once and JSON restores its history without turning interpretations into events', () => {
    const s = fixture(), result = runTransmissionTick(s), saved = JSON.parse(JSON.stringify(result));
    expect(result.world?.communities[0]?.atomic?.history?.samples[0]?.tick).toBe(240);
    expect(runTransmissionTick(saved)).toEqual(saved); expect(result.world?.events).toEqual(s.world?.events);
  });
  it('normalizes material events by population and excludes unscoped regional or foreign events', () => {
    const s = fixture(), g = s.world?.communities[0]; if (!g || !s.world) throw new Error('fixture');
    const small = extractGenerationSignals(s, g, 0, 240, 2).values.material_stress;
    expect(small).toBe(0.2); expect(extractGenerationSignals(s, g, 0, 240, 20).values.material_stress).toBe(0.02);
    s.world.events = (s.world.events ?? []).map(e => ({ ...e, settlementId: 'elsewhere', witnesses: [] }));
    expect(extractGenerationSignals(s, g, 0, 240).values.material_stress).toBe(0);
  });
  it('maps every specified pressure event to exactly one of the five channels', () => { expect(Object.values(EVENT_CHANNEL)).toHaveLength(15); expect(new Set(Object.values(EVENT_CHANNEL)).size).toBe(5); });
});
describe('name collision repair', () => {
  it('repairs 24 exact duplicates while preserving identity, citations, lineage and reload stability', () => {
    const s = { ...fixture(), characters: Array.from({ length: 24 }, (_, i) => person(`p${i}`)) };
    const result = repairCharacterNames(s); expect(new Set(result.characters.map(characterName)).size).toBe(24);
    expect(result.characters.map(c => c.id)).toEqual(s.characters.map(c => c.id));
    expect(result.characters.every(c => c.entries[0]?.citation === cite)).toBe(true);
    expect(result.characters.slice(1).every(c => c.kin?.lineage === 'Recallmore')).toBe(true);
    expect(repairCharacterNames(result)).toBe(result);
    expect(decodeBook(encodeBook(result)).characters.map(characterName)).toEqual(result.characters.map(characterName));
  });
  it('seeded world growth retains globally unique resident names and multiple founding customs', () => {
    let s = beginAmnesiac(rng(42), 0); for (let i = 0; i < 48; i++) s = growLivingAtlas(s);
    expect(new Set(s.characters.map(characterName)).size).toBe(s.characters.length);
    expect(s.world?.communities.length).toBeGreaterThan(0);
    expect(s.world?.communities.filter(g => g.residents.length).every(g => g.customs.filter(c => c.atomic).length >= 3)).toBe(true);
  }, 60000);
});