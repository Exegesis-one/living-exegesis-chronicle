import { describe, expect, it } from 'vitest';
import { emptyAmnesiac, type AmnesiacState, type CharacterCard } from '@/lib/amnesiac';
import { type CounterformReplicator } from '@/lib/replicators';
import { griefSpeech, counterformInquiry, heldGriefForms } from '@/lib/counterform-speech';
import { answerDialogue } from '@/lib/dialogue';
import { culturalInquiry } from '@/lib/cultural-inquiry';
import { dialogueSpans } from '@/lib/dialogue-gloss';
import { buildCompendiumEntry } from '@/lib/compendium';
import { cluesNow } from '@/lib/clues';

const citation = { text: 'The water came up.', cite: 'folio 1 ¶1 s.1', note: '' };
const form: CounterformReplicator = { id: 'grief', familyId: 'grief', domain: 'counterform', origin: { kind: 'event', eventId: 'flood' }, originPersonId: 'elder', contributorId: 'elder', communityId: 'home', parentIds: [], tick: 240, generation: 0, fidelity: 0.95, prestige: 0.05, salience: 0.8, payload: { species: 'grief', mode: 'exact inhabitation', medium: 'water', incidentEventId: 'flood', subject: 'the flood of year 20', tensionRelease: 0.4, prestigeDrag: 0 } };
function person(id: string, bornYear: number, fromId?: string): CharacterCard {
  return { id, communityId: 'home', kin: { lineage: 'Family', generation: 1, sex: 'f', bornYear }, entries: [{ section: 'Basics', field: 'Name', value: id, points: null, citation, chapter: 1 }, { section: 'Basics', field: 'Occupation', value: 'Forager', points: null, citation, chapter: 1 }], cultural: { positions: { grief: { adoption: 0.8, rejection: 0, attention: 0.8, tick: 600, ...(fromId ? { fromId } : {}) } } } };
}
function fixture(): AmnesiacState {
  return { ...emptyAmnesiac(), characters: [person('elder', 1), person('adult', 30, 'elder'), person('young', 65, 'adult'), person('outsider', 1)], world: { ticks: 900, infill: [{ id: 'site', name: 'Water Reach', x: 20, y: 20, terrain: 'plain', description: 'water', anchors: [], rule: 'infill' }], buildings: [], communities: [{ id: 'home', name: 'Water Reach', siteId: 'site', residents: ['elder', 'adult', 'young', 'outsider'], customs: [], visits: 0 }], events: [{ id: 'flood', kind: 'flood', text: 'the water took the lower fields for three days', year: 20, tick: 228, witnesses: ['elder'], settlementId: 'home', motifs: [], citation }], knowledge: { version: 1, nodes: [form], lastTick: 900, scannedEvents: 1 } } };
}
function char(s: AmnesiacState, id: string) { const c = s.characters.find(c => c.id === id); if (!c) throw new Error(id); return c; }

describe('grief speech knowledge boundaries', () => {
  it('elder memory requires a recorded witness, not elder age', () => {
    const s = fixture();
    expect(griefSpeech(s, char(s, 'elder'), form).knowledge).toBe('remembered');
    expect(griefSpeech(s, char(s, 'elder'), form).eventId).toBe('flood');
    expect(griefSpeech(s, char(s, 'outsider'), form).knowledge).toBe('form');
    expect(griefSpeech(s, char(s, 'outsider'), form).eventId).toBeUndefined();
  });
  it('adults get only an attributed fragment through a timed direct witness receipt', () => {
    const s = fixture(), adult = char(s, 'adult');
    expect(griefSpeech(s, adult, form).knowledge).toBe('reported');
    expect(griefSpeech(s, adult, form).sourceId).toBe('elder');
    expect(griefSpeech(s, { ...adult, cultural: { positions: { grief: { adoption: 0.8, attention: 0.8, rejection: 0, tick: 120, fromId: 'elder' } } } }, form).knowledge).toBe('form');
    const deadBeforeReceipt = { ...s, characters: s.characters.map(c => c.id === 'elder' ? { ...c, diedAt: 500 } : c) };
    expect(griefSpeech(deadBeforeReceipt, adult, form).knowledge).toBe('form');
  });
  it('young inherited holders keep the form without receiving the ledger origin', () => {
    const s = fixture(), speech = griefSpeech(s, char(s, 'young'), form, true);
    expect(speech.voice).toBe('young'); expect(speech.knowledge).toBe('form'); expect(speech.eventId).toBeUndefined();
  });
  it('a child named in a witness list cannot remember an incident before birth', () => {
    const s = fixture(), young = char(s, 'young');
    const world = s.world; if (!world) throw new Error('world');
    const changed = { ...s, world: { ...world, events: (world.events ?? []).map(e => ({ ...e, witnesses: ['young'] })) } };
    expect(griefSpeech(changed, young, form).knowledge).toBe('form');
  });
  it('missing records stay unknown even for the author', () => {
    const s = fixture(), world = s.world; if (!world) throw new Error('world');
    expect(griefSpeech({ ...s, world: { ...world, events: [] } }, char(s, 'elder'), form).knowledge).toBe('form');
  });
  it('only adopted local grief forms speak, and unrelated acts do not press them', () => {
    const s = fixture(), adult = char(s, 'adult');
    expect(heldGriefForms(s, { ...adult, communityId: 'elsewhere' })).toHaveLength(0);
    expect(heldGriefForms(s, { ...adult, cultural: { positions: {} } })).toHaveLength(0);
    expect(counterformInquiry(s, adult, 'Why is iron heavy?', 'grief')).toBeUndefined();
    expect(counterformInquiry(s, adult, 'I will sell you water', 'grief')).toBeUndefined();
  });
  it('visit and generic cultural follow-ups preserve the same bounded knowledge', () => {
    const s = fixture(), young = char(s, 'young');
    const first = answerDialogue(s, young, 'What sayings do people keep here?', '');
    expect(first.memory.thread).toEqual({ kind: 'cultural', id: 'grief' });
    const next = answerDialogue(s, young, 'Why?', '', first.memory);
    expect(next.memory.fact?.source).toBe('interpretation');
    expect(culturalInquiry(s, young, 'What was the origin?', 'grief')?.id).toBe('grief');
    const elder = answerDialogue(s, char(s, 'elder'), 'What sayings do people keep here?', '');
    expect(elder.memory.fact?.source).toBe('remembered');
  });
  it('spoken phrase links to the same node and recorded archaeological event', () => {
    const s = fixture(), young = char(s, 'young');
    const speech = griefSpeech(s, young, form);
    const spans = dialogueSpans(s, young, speech.body);
    const link = spans.find(span => span.entityId === 'grief');
    expect(link).toBeDefined();
    const entry = buildCompendiumEntry(s, young, link?.entityId ?? '', link?.text ?? '');
    expect(entry.layers.some(l => l.basisId === 'grief:Recorded wound')).toBe(true);
    expect(entry.layers.some(l => l.basisId === 'speech:grief:young')).toBe(true);
    expect(entry.subjectKey).toBe('grief');
    expect(s.world?.events).toHaveLength(1);
  });
  it('held grief gives a visible encounter lead rather than requiring a guessed question', () => {
    const s = fixture();
    expect(cluesNow(s, char(s, 'young')).some(c => c.id === 'saying:grief')).toBe(true);
  });
});