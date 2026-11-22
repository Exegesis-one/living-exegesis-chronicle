import { describe, expect, it } from 'vitest';
import { emptyAmnesiac, growLivingAtlas, beginAmnesiac, type AmnesiacState, type CharacterCard } from '@/lib/amnesiac';
import { rng } from '@/lib/library';
import { ensureKnowledge, adoptedReplicators, ancestryOf, selectionPressure, techniqueOutcome, MAX_POSITIONS, type CulturalReplicator } from '@/lib/replicators';
import { mutateReplicator, mutationPressure, transmit, growTransmission, concresce } from '@/lib/transmission';
import { observanceAt, culturalAlignment, ritualDue } from '@/lib/cultural-effects';
import { growLivelihoods } from '@/lib/livelihood';
import { webOf } from '@/lib/belief-web';
import { culturalPressure } from '@/lib/culture';
import { objectionGrounds } from '@/lib/objections';
import { triadicTarget, activeInfluences, type ActiveInfluence } from '@/lib/triads';
import { identityClusters } from '@/lib/clustering';
import { compressBook, decodeBook, prepareBook } from '@/lib/book-save';
import { answerDialogue } from '@/lib/dialogue';
import { buildCompendiumEntry, epistemicTerms } from '@/lib/compendium';

const citation = { text: 'Sound stock makes sound work.', cite: 'folio 1 ¶1 s.1', note: 'Recorded work' };
const person = (id: string, trade = 'Smith'): CharacterCard => ({ id, communityId: 'g', entries: [{ section: 'Basics', field: 'Name', value: id, points: null, citation, chapter: 1 }, { section: 'Basics', field: 'Occupation', value: trade, points: null, citation, chapter: 1 }], capacities: { plasticity: 1 }, life: { drive: 'mastery', food: 4, morale: 3, coins: 2, stores: { stone: 6 }, log: [] } });
function fixture(): AmnesiacState {
  return { ...emptyAmnesiac(), characters: [person('A'), { ...person('B'), bonds: { A: 3, C: -3 } }, person('C', 'Heron shorer')], world: { ticks: 4, infill: [], communities: [{ id: 'g', name: 'Commons', siteId: 'site', residents: ['A', 'B', 'C'], customs: [{ text: 'Gather at the first harvest.', citation }], visits: 0 }], buildings: [{ id: 'hall', communityId: 'g', builderId: 'A', name: 'Hall', kind: 'hall', description: 'A shared hall.', citation, x: 0, y: 0, progress: 100, startedTick: 0, completedTick: 2, chapter: 1 }], events: [{ id: 'flood', kind: 'flood', year: 1, text: 'water covered the lower field', citation, motifs: ['water'], witnesses: ['A'], settlementId: 'g' }, { id: 'law', kind: 'ruling', year: 2, text: 'The two households share the boundary.', citation, motifs: ['power'], witnesses: ['B'], settlementId: 'g' }, { id: 'anonymous', kind: 'omen', year: 2, text: 'An unnamed bird arrived.', citation, motifs: ['faith'] }] } };
}
const influence: ActiveInfluence = { sourceId: 'A', strength: 0.7, channels: ['craft'], prestige: 0.8, envy: 0, notoriety: 0 };
function nodeOf(s: AmnesiacState, domain: CulturalReplicator['domain']) { const n = s.world?.knowledge?.nodes.find(n => n.domain === domain); if (!n) throw new Error(`Missing ${domain}`); return n; }
function character(s: AmnesiacState, id: string) { const c = s.characters.find(c => c.id === id); if (!c) throw new Error('Missing person'); return c; }

describe('structurally typed cultural information', () => {
  it('adapts all six domains without assigning anonymous history fabricated witnesses', () => {
    const s = ensureKnowledge(fixture());
    expect(new Set(s.world?.knowledge?.nodes.map(n => n.domain)).size).toBe(7);
    expect(s.world?.knowledge?.nodes.some(n => n.origin.kind === 'event' && n.origin.eventId === 'anonymous')).toBe(false);
    expect(ensureKnowledge(s).world?.knowledge?.nodes).toEqual(s.world?.knowledge?.nodes);
  });
  it('drifts phonemes but retains the lexical referent', () => {
    const s = ensureKnowledge(fixture()), n = nodeOf(s, 'lexicon'), m = mutateReplicator(n, character(s, 'B'), 8, s);
    if (n.domain !== 'lexicon' || m.domain !== 'lexicon') throw new Error('Wrong domain');
    expect(m.payload.referent).toBe(n.payload.referent);
    expect(m.payload.phonemes).not.toEqual(n.payload.phonemes);
    expect(m.payload.drift).toBe(1);
  });
  it('shortcut drift removes a check but never the work step', () => {
    const s = ensureKnowledge(fixture()), m = mutateReplicator(nodeOf(s, 'technique'), character(s, 'B'), 8, s);
    if (m.domain !== 'technique') throw new Error('Wrong domain');
    expect(m.payload.steps).toHaveLength(3); expect(m.payload.steps).toContain('work');
    expect(techniqueOutcome(m, 0)).toEqual({ cost: 2, goods: 0 });
    expect(techniqueOutcome(m, 4)).toEqual({ cost: 2, goods: 1 });
  });
  it('precedent scope creeps without rewriting the originating ruling', () => {
    const s = ensureKnowledge(fixture()), n = nodeOf(s, 'precedent'), m = mutateReplicator(n, character(s, 'C'), 8, s);
    if (m.domain !== 'precedent') throw new Error('Wrong domain');
    expect(m.payload).toEqual({ eventId: 'law', scope: 'households', force: 'obligation' });
    expect(s.world?.events?.find(e => e.id === 'law')?.text).toBe('The two households share the boundary.');
  });
  it('mythicization keeps a real event and imports only an actual witness', () => {
    const s = ensureKnowledge(fixture()), n = nodeOf(s, 'etiology');
    for (let tick = 1; tick <= 20; tick++) { const m = mutateReplicator(n, character(s, 'B'), tick, s); if (m.domain !== 'etiology') throw new Error('Wrong domain'); expect(m.payload.eventId).toBe('flood'); if (m.payload.anchorPersonId) expect(m.payload.anchorPersonId).toBe('A'); expect(m.origin).toEqual(n.origin); }
  });
  it('ritual drift changes participation/frequency, not the underlying custom', () => {
    const s = ensureKnowledge(fixture()), m = mutateReplicator(nodeOf(s, 'ritual'), character(s, 'B'), 8, s);
    if (m.domain !== 'ritual') throw new Error('Wrong domain');
    expect(m.payload.frequency).toBe('season'); expect(m.payload.customIndex).toBe(0);
  });
  it('architecture drift adapts a recorded design without moving its building', () => {
    const s = ensureKnowledge(fixture()), m = mutateReplicator(nodeOf(s, 'architecture'), character(s, 'B'), 8, s);
    if (m.domain !== 'architecture') throw new Error('Wrong domain');
    expect(m.payload.buildingId).toBe('hall'); expect(m.payload.adaptation).not.toBe('original'); expect(s.world?.buildings?.[0]?.x).toBe(0);
  });
  it('salience accelerates mutation independently of fidelity', () => {
    const s = ensureKnowledge(fixture()), n = nodeOf(s, 'etiology'), c = character(s, 'B');
    expect(mutationPressure({ ...n, salience: 0.95 }, c)).toBeGreaterThan(mutationPressure({ ...n, salience: 0.1 }, c));
    expect(mutationPressure({ ...n, fidelity: 1 }, c)).toBe(0);
  });
  it('economic and survival success increase selection fitness', () => {
    const s = ensureKnowledge(fixture()), n = nodeOf(s, 'technique');
    const poor = { ...s, characters: s.characters.map(c => c.id === n.contributorId ? { ...c, life: { ...c.life, drive: 'mastery' as const, food: 0, morale: 0, stores: {}, coins: 0, log: [] } } : c) };
    expect(selectionPressure(s, character(s, 'B'), n).fitness).toBeGreaterThan(selectionPressure(poor, character(poor, 'B'), n).fitness);
  });
  it('trust copies and opposition rejects without transferring goods', () => {
    const s = ensureKnowledge(fixture()), n = { ...nodeOf(s, 'technique'), fidelity: 1 };
    const source = character(s, 'A'), listener = character(s, 'C');
    const copied = transmit(s, source, listener, n, influence, 8);
    expect(character(copied, 'C').cultural?.positions[n.id]?.adoption).toBeGreaterThan(0.1);
    expect(character(copied, 'C').life?.stores).toEqual(listener.life?.stores);
    const rejected = transmit(s, source, listener, n, { ...influence, strength: -0.9 }, 8);
    expect(character(rejected, 'C').cultural?.positions[n.id]?.adoption ?? 0).toBeLessThan(listener.cultural?.positions[n.id]?.adoption ?? 0);
    expect(character(rejected, 'C').cultural?.positions[n.id]?.rejection).toBeGreaterThan(0.2);
  });
  it('triadic signs propagate friend-of-enemy and enemy-of-enemy pressures', () => {
    expect(triadicTarget(4, -4, 0)).toBe(-1); expect(triadicTarget(-4, -4, 0)).toBe(1); expect(triadicTarget(0, -4, 2)).toBe(2);
  });
  it('material clusters arise without using theological belief membership', () => {
    const s = ensureKnowledge(fixture()); const clusters = identityClusters(s, 'g');
    expect(clusters.find(g => g.memberIds.includes('A'))?.memberIds).toContain('B');
    expect(clusters.find(g => g.memberIds.includes('A'))?.memberIds).not.toContain('C');
    expect(activeInfluences(s, character(s, 'B')).some(e => e.sourceId === 'C' && e.strength < 0)).toBe(true);
  });
  it('extinction removes circulation, retaining ancestry and archived records', () => {
    const s = ensureKnowledge(fixture()); const dead = { ...s, characters: s.characters.map(c => ({ ...c, diedAt: 4 })) };
    const next = growTransmission(dead); expect(next.world?.knowledge?.nodes.every(n => n.extinctAt === 4)).toBe(true);
    expect(next.world?.events).toEqual(s.world?.events);
  });
  it('ticks are deterministic, idempotent and preserve the active reading', () => {
    const s = ensureKnowledge(fixture()); const next = growTransmission(s);
    expect(next).toEqual(growTransmission(s)); expect(growTransmission(next)).toBe(next); expect(next.current).toBe(s.current);
    expect(next.characters.every(c => Object.keys(c.cultural?.positions ?? {}).length <= MAX_POSITIONS)).toBe(true);
  });
  it('legacy preparation and compressed reload preserve graph positions and old archives', () => {
    const legacy = fixture(), s = prepareBook(legacy), loaded = decodeBook(compressBook(s));
    expect(loaded.world?.knowledge).toEqual(s.world?.knowledge); expect(loaded.characters).toEqual(s.characters);
    expect(loaded.world?.events).toEqual(legacy.world?.events);
  });
  it('explicit cultural inquiry follows stored transmission without hijacking an offer', () => {
    const s = ensureKnowledge(fixture()), c = character(s, 'A'); const reply = answerDialogue(s, c, 'What practices do you keep?', '');
    expect(reply.intent).toBe('cultural'); expect(reply.memory.thread?.kind).toBe('cultural');
    const follow = answerDialogue(s, c, 'Where did you learn it?', '', reply.memory);
    expect(follow.intent).toBe('cultural');
    expect(answerDialogue(s, c, 'I offer you food for your traditions', '').intent).not.toBe('cultural');
    const n = adoptedReplicators(s, c)[0]; if (!n) throw new Error('No adopted node');
    expect(buildCompendiumEntry(s, c, n.id, 'practice').layers.some(l => l.basisId === n.id)).toBe(true);
    expect(ancestryOf(s, n).at(-1)?.id).toBe(n.id);
  });
});

describe('pervasive cultural horizons and consequences', () => {
  for (const keepSource of [true, false]) it(`retains an adopted oral form after its receipt is lost (source=${keepSource})`, () => {
    const s = ensureKnowledge(fixture()), n = { ...nodeOf(s, 'etiology'), fidelity: 1 };
    if (n.domain !== 'etiology' || !n.payload.oral) throw new Error('Requires a real oral event form');
    const received = transmit(s, character(s, 'A'), character(s, 'B'), n, influence, 8);
    const holder = character(received, 'B'), position = holder.cultural?.positions[n.id];
    if (!position || !holder.oralReceipts?.some(r => r.nodeId === n.id && r.accepted)) throw new Error('Requires actual accepted transmission');
    const sparse = { ...holder, oralReceipts: [], cultural: { ...holder.cultural, positions: { ...holder.cultural?.positions, [n.id]: { attention: position.attention, adoption: position.adoption, rejection: position.rejection, tick: position.tick, ...(keepSource ? { fromId: 'A' } : {}) } } } };
    const world = { ...received, characters: received.characters.map(c => c.id === sparse.id ? sparse : c) };
    const before = JSON.stringify(world);
    expect(epistemicTerms(world, sparse).find(t => t.entityId === n.id)?.contact?.kind).toBe(keepSource ? 'inherited' : 'fossil');
    expect(JSON.stringify(world)).toBe(before);
    expect(world.world?.events).toBe(s.world?.events);
  });
  it('receives a broad six-domain horizon once, with actual holder attribution and unchanged witnesses', () => {
    const legacy = fixture(), s = ensureKnowledge(legacy), c = character(s, 'A');
    expect(new Set(adoptedReplicators(s, c).map(n => n.domain)).size).toBeGreaterThanOrEqual(6);
    expect(c.cultural?.positions[nodeOf(s, 'precedent').id]?.fromId).toBe('B');
    expect(s.world?.events).toEqual(legacy.world?.events);
    const emptied = { ...s, characters: s.characters.map(p => p.id === 'A' ? { ...p, cultural: { ...p.cultural, positions: {} } } : p) };
    expect(character(ensureKnowledge(emptied), 'A').cultural?.positions).toEqual({});
  });
  it('braids two held typed parents only under strain and preserves both ancestry paths through reload', () => {
    const base = ensureKnowledge(fixture()), c = { ...character(base, 'A'), life: { ...character(base, 'A').life, drive: 'mastery' as const, food: 1, morale: 1, stores: {}, log: [] } };
    const a = nodeOf(base, 'ritual'), b = nodeOf(base, 'etiology');
    const n = concresce(base, c, a, b, 8); if (!n || !base.world?.knowledge) throw new Error('No braid');
    expect(n.parentIds).toEqual([a.id, b.id].sort()); expect(n.payload.binding).toEqual({ domain: 'etiology', nodeId: b.id });
    expect(concresce(base, c, a, b, 8)).toEqual(n);
    expect(concresce(base, { ...c, life: { ...c.life, food: 4, morale: 4 } }, a, b, 8)).toBeUndefined();
    const s = { ...base, world: { ...base.world, knowledge: { ...base.world.knowledge, nodes: [...base.world.knowledge.nodes, n] } } };
    const loaded = decodeBook(compressBook(s));
    expect(ancestryOf(loaded, n).map(p => p.id)).toEqual(expect.arrayContaining([a.id, b.id, n.id]));
    expect(concresce(s, c, a, b, 12)).toBeUndefined(); expect(s.world.events).toEqual(base.world.events);
  });
  it('ritual frequency changes real work time and morale without creating goods or ledger history', () => {
    const base = ensureKnowledge(fixture()), r = nodeOf(base, 'ritual'); if (r.domain !== 'ritual' || !base.world?.knowledge) throw new Error('No ritual');
    const daily = { ...r, payload: { ...r.payload, frequency: 'daily' as const } };
    const s = { ...base, world: { ...base.world, ticks: 8, knowledge: { ...base.world.knowledge, nodes: base.world.knowledge.nodes.map(n => n.id === r.id ? daily : n) } } };
    expect(ritualDue(daily, 8)).toBe(true); expect(ritualDue(r, 8)).toBe(false);
    expect(observanceAt(s, character(s, 'A'), 8)?.workCost).toBe(1);
    const quiet = { ...s, world: { ...s.world, knowledge: { ...s.world.knowledge, nodes: s.world.knowledge.nodes.map(n => n.id === r.id ? r : n) } } };
    const next = growLivelihoods(s), other = growLivelihoods(quiet);
    expect(character(next, 'A').life).not.toEqual(character(other, 'A').life);
    expect(next.world?.events).toEqual(s.world.events);
  });
  it('divergent versions generate social friction rather than automatic shared identity', () => {
    const s = ensureKnowledge(fixture()), n = nodeOf(s, 'etiology'), m = mutateReplicator(n, character(s, 'B'), 8, s); if (!s.world?.knowledge) throw new Error('No graph');
    const a = { ...character(s, 'A'), cultural: { positions: { [n.id]: { adoption: 1, attention: 1, rejection: 0, tick: 8 } } } };
    const b = { ...character(s, 'B'), cultural: { positions: { [m.id]: { adoption: 1, attention: 1, rejection: 0, tick: 8 } } } };
    const world = { ...s, world: { ...s.world, knowledge: { ...s.world.knowledge, nodes: [...s.world.knowledge.nodes, m] } } };
    expect(culturalAlignment(world, a, b)).toBeLessThan(0);
    expect(culturalAlignment(world, a, { ...b, cultural: a.cultural })).toBeGreaterThan(0);
  });
  it('held methods shape everyday work answers and all adopted forms enter the reason web', () => {
    const base = ensureKnowledge(fixture()), n = nodeOf(base, 'technique'), c = character(base, 'A'), m = mutateReplicator(n, c, 8, base); if (!base.world?.knowledge) throw new Error('No graph');
    const changed = { ...c, cultural: { positions: { [m.id]: { adoption: 0.9, attention: 0.9, rejection: 0, fromId: 'B', tick: 8 } } } };
    const s = { ...base, characters: base.characters.map(p => p.id === c.id ? changed : p), world: { ...base.world, knowledge: { ...base.world.knowledge, nodes: [...base.world.knowledge.nodes, m] } } };
    const answer = answerDialogue(s, changed, 'How do you work?', '');
    expect(answer.memory.attention?.trail[0]?.claim).not.toEqual(answerDialogue(base, c, 'How do you work?', '').memory.attention?.trail[0]?.claim);
    expect(webOf(s, changed).nodes.find(n => n.id === m.id)?.ground.kind).toBe('heritage');
    expect(answerDialogue(s, changed, 'I offer you food for your techniques', '').intent).not.toBe('cultural');
  });
  it('an adopted precedent influences relevant council grounds but not unrelated claims or authority', () => {
    const s = ensureKnowledge(fixture()), c = character(s, 'A');
    expect(objectionGrounds(s, c, 'Who should share the boundary?').some(g => g.key.startsWith('replicator:') && !g.eventId)).toBe(true);
    expect(objectionGrounds(s, c, 'Who should own the fishing boat?').some(g => g.key.startsWith('replicator:'))).toBe(false);
  });
  it('adoption pressures materially shift culture while the same ground and people stay fixed', () => {
    const s = ensureKnowledge(fixture()), g = s.world?.communities[0]; if (!g) throw new Error('No town');
    const stripped = { ...s, characters: s.characters.map(c => { const { cultural: _cultural, ...rest } = c; return rest; }) };
    expect(culturalPressure(s, g)).not.toEqual(culturalPressure(stripped, g));
  });
});

describe('new-book cultural ecology', () => {
  it('prehistory produces actual transmissions and active ticks continue the same graph', () => {
    const s = beginAmnesiac(rng(7));
    expect(s.world?.knowledge?.nodes.some(n => n.generation > 0)).toBe(true);
    const next = growLivingAtlas(s); expect(next.world?.knowledge?.nodes.length).toBeGreaterThanOrEqual(s.world?.knowledge?.nodes.length ?? 0);
    expect(next.current).toBe(s.current);
  });
});