import { describe, expect, it } from 'vitest';
import { emptyAmnesiac, type AmnesiacState, type CharacterCard } from '@/lib/amnesiac';
import { composeOral, driftOral, realizeOral } from '@/lib/oral-atoms';
import { ensureKnowledge, type EtiologyReplicator } from '@/lib/replicators';
import { transmit, growTransmission } from '@/lib/transmission';
import { oralTraditions, traditionsHeard } from '@/lib/oral-traditions';
import { incidentsOf } from '@/lib/upbringing';
import { refugeForms, refugeInquiry } from '@/lib/refugia-speech';
import { epistemicTerms, buildCompendiumEntry } from '@/lib/compendium';
import { bodilyReply } from '@/lib/bodily-beliefs';
import { perceptionOf } from '@/lib/perception';
import { encodeBook, decodeBook } from '@/lib/book-save';
const cit = { cite: 'Ecclesiastes 1.1.1', text: 'Water and work.', note: '' };
const person = (id: string, bornYear: number): CharacterCard => ({ id, communityId: 'g1', entries: [{ section: 'Basics', field: 'Name', value: id, points: null, citation: cit, chapter: 1 }], kin: { lineage: id, generation: 1, sex: 'f', bornYear }, cultural: { positions: {}, horizonVersion: 1 } });
export function oralFixture(): AmnesiacState {
  return { ...emptyAmnesiac(), characters: [person('keeper', -30), person('child', 0), person('unmet', -25)], world: { ticks: 120,
    events: [{ id: 'flood1', year: 3, kind: 'flood', text: 'Water covered the lower fields.', witnesses: ['keeper'], settlementId: 'g1', motifs: [], citation: cit }],
    communities: [{ id: 'g1', name: 'Marshend', siteId: 's1', residents: ['keeper', 'child', 'unmet'], customs: [], visits: 0 }],
    infill: [{ id: 's1', name: 'Marshend', terrain: 'marsh', description: 'Marsh ground.', x: 40, y: 40, anchors: [], rule: '' }], buildings: [] } } as AmnesiacState;
}
function node(s: AmnesiacState): EtiologyReplicator { const n = s.world?.knowledge?.nodes.find(n => n.domain === 'etiology'); if (!n || n.domain !== 'etiology') throw Error('Missing account'); return n; }
function told(input = oralFixture(), strength = 1): AmnesiacState {
  const s = ensureKnowledge(input), a = s.characters.find(c => c.id === 'keeper'), b = s.characters.find(c => c.id === 'child');
  if (!a || !b) throw Error('Missing people');
  return transmit(s, a, b, { ...node(s), fidelity: 1 }, { sourceId: a.id, strength, prestige: 0, envy: 0, notoriety: 0, channels: ['kin'] }, 120);
}
describe('atomic oral culture', () => {
  it('composes relations and operations separately from modality and response', () => {
    const s = oralFixture(), e = s.world?.events?.[0], g = s.world?.communities[0]; if (!e || !g) throw Error('fixture');
    const a = composeOral(e, g); expect(a?.clusterId).toBe('threshold-sanctuary'); expect(a?.atoms[0]?.operation).toBe('differentiate'); expect(a?.modality).toBe('forbidden'); expect(a?.response.map(r => r.field)).toEqual(['attention', 'expectations', 'aesthetic']);
    if (!a) throw Error('geometry');
    expect(realizeOral({ ...a, modality: 'possible' })).not.toEqual(realizeOral(a));
    expect(realizeOral({ ...a, atoms: a.atoms.map(x => ({ ...x, operation: 'bind' })) })).not.toEqual(realizeOral(a));
  });
  it('historical pointers and geometry survive faster explanation decay', () => {
    const s = ensureKnowledge(oralFixture()), a = node(s).payload.oral; if (!a) throw Error('geometry');
    let b = a; for (let i = 0; i < 3; i++) b = driftOral(b, `p${i}`, 'flood1');
    expect(b.explanation).toBe(0); expect(b.detail).toBeCloseTo(0.55); expect(b.relations).toEqual(a.relations); expect(b.atoms).toEqual(a.atoms); expect(b.links[0]).toEqual({ parentNodeId: 'p2', operator: 'descends_from', sourceId: 'flood1' });
  });
  it('never assumes a child heard a form because it was eligible or local', () => {
    const s = ensureKnowledge(oralFixture()), child = s.characters[1]; if (!child) throw Error('child');
    expect(traditionsHeard(s, child, 0)).toEqual([]); expect(incidentsOf(s, child)).toEqual([]); expect(refugeForms(s, child)).toEqual([]);
  });
  it('actual telling saves giver, words, year, age and operation-shaped habit', () => {
    const s = told(), c = s.characters[1]; if (!c) throw Error('child');
    expect(c.oralReceipts?.[0]).toMatchObject({ fromId: 'keeper', eventId: 'flood1', tick: 120, year: 11, age: 11, accepted: true });
    expect(c.oralReceipts?.[0]?.habit).toContain('threshold'); expect(incidentsOf(s, c)[0]?.source?.id).toBe(c.oralReceipts?.[0]?.id);
    expect(refugeInquiry(s, c, 'Who taught you?', node(s).id)?.body).toContain('keeper');
  });
  it('opposition records rejection without making a childhood habit', () => { const s = told(oralFixture(), -1), c = s.characters[1]; if (!c) throw Error('child'); expect(c.oralReceipts?.[0]?.accepted).toBe(false); expect(incidentsOf(s, c)).toEqual([]); });
  it('adults and unknown birth dates never acquire asserted childhood incidents', () => {
    for (const born of [-30, undefined]) { const f = oralFixture(); f.characters = f.characters.map(c => c.id === 'child' ? { ...c, kin: { lineage: 'c', generation: 1, sex: 'f', ...(born === undefined ? {} : { bornYear: born }) } } : c); const s = told(f), c = s.characters[1]; if (!c) throw Error('child'); expect(incidentsOf(s, c)).toEqual([]); }
  });
  it('dead teachers, self-telling and unborn listeners cannot transfer culture', () => {
    const s = ensureKnowledge(oralFixture()), a = s.characters[0], b = s.characters[1]; if (!a || !b) throw Error('people');
    const pairs: [CharacterCard, CharacterCard][] = [[{ ...a, diedAt: 100 }, b], [a, a], [a, { ...b, kin: { lineage: 'c', generation: 1, sex: 'f', bornYear: 15 } }]];
    for (const [from, to] of pairs) expect(transmit(s, from, to, node(s), { sourceId: from.id, strength: 1, prestige: 0, envy: 0, notoriety: 0, channels: ['kin'] }, 120)).toBe(s);
  });
  it('fading or extinct present holders do not erase a childhood telling', () => { const s = told(), c = s.characters[1]; if (!c || !s.world) throw Error('child'); const gone = { ...s, world: { ticks: s.world.ticks, communities: s.world.communities, infill: s.world.infill }, characters: s.characters.map(p => ({ ...p, cultural: { positions: {} } })) }; expect(traditionsHeard(gone, c, 0)).toHaveLength(1); expect(incidentsOf(gone, c)).toHaveLength(1); });
  it('never infers a lived crisis merely from matching settlement and age', () => { const s = oralFixture(), c = s.characters[1]; if (!c || !s.world?.events?.[0]) throw Error('child'); const event = s.world.events[0]; s.world.events = [{ ...event, year: 8 }]; expect(incidentsOf(s, c)).toEqual([]); s.world.events = [{ ...event, year: 8, witnesses: ['child'] }]; expect(incidentsOf(s, c)).toHaveLength(1); });
  it('oral articles retain the telling without granting the child origin knowledge', () => { const s = told(), c = s.characters[1]; if (!c) throw Error('child'); const entry = buildCompendiumEntry(s, c, node(s).id, 'Kept words'); expect(entry.layers.some(l => l.text.includes('Water covered'))).toBe(false); expect(entry.layers[0]?.provenance).toContain('year 11'); expect(epistemicTerms(s, c).some(t => t.entityId === 'unmet')).toBe(false); });
  it('quirks change ordinary inquiry and perception without changing the ledger', () => { const before = oralFixture(), s = told(before), c = s.characters[1]; if (!c) throw Error('child'); expect(bodilyReply(s, c, 'What are your habits?')?.body).toContain('keeper'); expect(perceptionOf(s, c, 'threshold').aversion).toBe(0.8); expect(s.world?.events).toEqual(before.world?.events); });
  it('saved/reloaded books retain receipts and never retell on the same cadence', () => { const s = told(), loaded = decodeBook(encodeBook(s)), c = loaded.characters.find(c => c.id === 'child'); if (!c) throw Error('child'); expect(c.oralReceipts).toEqual(s.characters[1]?.oralReceipts); expect(incidentsOf(loaded, c)).toEqual(incidentsOf(s, s.characters[1] ?? c)); const once = growTransmission(loaded); expect(growTransmission(once)).toBe(once); });
  it('traditions are actual variants, not one forced saying per cluster', () => { const s = told(); expect(oralTraditions(s, 'g1').map(t => t.eventId)).toContain('flood1'); });
});
