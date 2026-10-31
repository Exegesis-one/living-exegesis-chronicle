import { describe, expect, it } from 'vitest';
import { emptyAmnesiac, type AmnesiacState, type CharacterCard } from '@/lib/amnesiac';
import { ensureKnowledge, adoptedReplicators, type CulturalReplicator } from '@/lib/replicators';
import { refugeForms, refugeInPassing, refugeInquiry, refugeQuestion } from '@/lib/refugia-speech';
import { answerDialogue } from '@/lib/dialogue';
import { cluesNow } from '@/lib/clues';
import { storiesOf } from '@/lib/repertoire';
import { dialogueSpans } from '@/lib/dialogue-gloss';
import { askOwnQuestion } from '@/lib/dispute';
import { compressBook, decodeBook } from '@/lib/book-save';
import { ledgerOf } from '@/lib/events';
import { culturalInquiry } from '@/lib/cultural-inquiry';

const citation = { cite: 'Ecclesiastes 1 ¶1 s.1', text: 'One generation passeth away.', note: '' };
function fixture() {
  const person = (id: string): CharacterCard => ({ id, communityId: 'g', entries: [{ section: 'Basics', field: 'Name', value: id, points: null, citation, chapter: 1 }, { section: 'Basics', field: 'Occupation', value: 'Smith', points: null, citation, chapter: 1 }] });
  const s = ensureKnowledge({ ...emptyAmnesiac(), characters: [person('A'), person('B')], world: { ticks: 24, infill: [], communities: [{ id: 'g', name: 'Ground', siteId: 'site', residents: ['A', 'B'], customs: [{ text: 'Keep an empty place beside the fire.', citation }], visits: 0 }], events: [] } });
  const world = s.world, graph = world?.knowledge, keeper = s.characters[1];
  if (!world || !graph || !keeper) throw new Error('fixture');
  const ritual = graph.nodes.find(n => n.domain === 'ritual');
  if (!ritual || ritual.domain !== 'ritual') throw new Error('ritual');
  const household: CulturalReplicator = { ...ritual, id: 'household', parentIds: [ritual.id], generation: 1, payload: { ...ritual.payload, participation: 'household' } };
  const sound: CulturalReplicator = { id: 'song', domain: 'counterform', familyId: 'song', origin: { kind: 'event', eventId: 'lost' }, originPersonId: 'A', contributorId: 'A', communityId: 'g', parentIds: [], tick: 12, generation: 0, fidelity: 0.8, prestige: 0.05, salience: 0.8,
    payload: { species: 'grief', mode: 'exact inhabitation', medium: 'sound', subject: 'an old loss', incidentEventId: 'lost', tensionRelease: 0.4, prestigeDrag: 0 } };
  const state: AmnesiacState = { ...s, world: { ...world, knowledge: { ...graph, nodes: [...graph.nodes, household, sound] } }, characters: s.characters.map(c => c.id !== keeper.id ? c : { ...c, cultural: { positions: { ...c.cultural?.positions, household: { adoption: 0.7, attention: 0.5, rejection: 0, tick: 24, fromId: 'A' }, song: { adoption: 0.7, attention: 0.5, rejection: 0, tick: 24, fromId: 'A' } } } }) };
  const c = state.characters[1]; if (!c) throw new Error('keeper');
  return { s: state, c };
}
describe('refugia encountered before explained', () => {
  it('surfaces three actual refuge media without creating a suppression record', () => {
    const { s, c } = fixture(); const before = structuredClone(s);
    expect(new Set(refugeForms(s, c).map(f => f.medium))).toEqual(new Set(['sound', 'household', 'workshop']));
    expect(refugeInPassing(s, c)?.id).toBe('song');
    expect(s).toEqual(before); expect(ledgerOf(s)).toHaveLength(0);
  });
  it('does not surface rejected, dead, extinct or foreign-trade holdings', () => {
    const { s, c } = fixture();
    expect(refugeForms(s, { ...c, cultural: { positions: {} } })).toHaveLength(0);
    expect(refugeForms(s, { ...c, diedAt: 24 })).toHaveLength(0);
    expect(refugeForms(s, { ...c, entries: c.entries.map(e => e.field === 'Occupation' ? { ...e, value: 'Weaver' } : e) }).some(f => f.medium === 'workshop')).toBe(false);
    const world = s.world, graph = world?.knowledge; if (!world || !graph) throw new Error('graph');
    expect(refugeForms({ ...s, world: { ...world, knowledge: { ...graph, nodes: graph.nodes.map(n => ({ ...n, extinctAt: 24 })) } } }, c)).toHaveLength(0);
  });
  it('ordinary repertoire and visible clue use the held fragment ID', () => {
    const { s, c } = fixture();
    expect(storiesOf(s, c).some(t => t.culturalNodeId === 'song')).toBe(true);
    expect(cluesNow(s, c).find(cl => cl.id === 'refuge:song')?.stem).toBe(refugeQuestion(refugeInPassing(s, c) ?? { id: '', medium: 'sound', phrase: '', body: '' }).replace(/\?$/, ''));
  });
  it('an initial song encounter keeps its cause out of the answer', () => {
    const { s, c } = fixture(); const answer = refugeInquiry(s, c, 'What songs do you keep?');
    expect(answer?.id).toBe('song'); expect(answer?.body).not.toContain('lost');
    expect(answerDialogue(s, c, 'What songs do you keep?', '').memory.thread?.id).toBe('song');
  });
  it('asks the exact household fragment rather than the highest-salience sound', () => {
    const { s, c } = fixture(); const f = refugeForms(s, c).find(f => f.id === 'household'); if (!f) throw new Error('form');
    expect(answerDialogue(s, c, refugeQuestion(f), '').memory.thread?.id).toBe('household');
    expect(refugeInquiry(s, c, 'Who passed it to you?', f.id)?.body).toContain('A passed me this version');
    expect(culturalInquiry(s, c, 'What kind of reason is this?', f.id)?.id).toBe(f.id);
  });
  it('a missing active holding cannot silently substitute another fragment', () => {
    const { s, c } = fixture();
    expect(culturalInquiry(s, c, 'What kind of reason is this?', 'missing')?.id).toBe('unknown');
  });
  it('preserves honest missing reasons for a sound descendant', () => {
    const { s, c } = fixture(); const first = answerDialogue(s, c, 'What songs do you keep?', '');
    const next = answerDialogue(s, c, 'Why?', '', first.memory);
    expect(next.memory.thread?.id).toBe('song'); expect(next.memory.fact?.source).toBe('interpretation');
    expect(next.memory.reply).toContain('do not know');
  });
  it('invalid future or post-death receipts never become attributed teaching', () => {
    const { s, c } = fixture(); const p = c.cultural?.positions['household']; if (!p) throw new Error('receipt');
    const future = { ...c, cultural: { positions: { ...c.cultural?.positions, household: { ...p, tick: 100 } } } };
    expect(refugeInquiry(s, future, 'Who passed it to you?', 'household')?.body).not.toContain('A passed me');
    const dead = { ...s, characters: s.characters.map(p => p.id === 'A' ? { ...p, diedAt: 20 } : p) };
    expect(refugeInquiry(dead, c, 'Who passed it to you?', 'household')?.body).not.toContain('A passed me');
  });
  it.each(['I offer you a song', 'I will kill you', 'Could I help you?', 'Why is iron heavy?', 'What is a song?', 'I think “What is missing has room in the song.” is false'])('does not capture a different speech act: %s', q => {
    const { s, c } = fixture(); expect(refugeInquiry(s, c, q, 'song')).toBeUndefined();
  });
  it('keeps refuge speech out of council and simulation', () => {
    const { s, c } = fixture();
    expect(answerDialogue(s, c, 'What songs do you keep?', '', undefined, { kind: 'ambient' }, { simulation: true }).memory.thread?.id).not.toBe('song');
    expect(answerDialogue(s, c, 'What songs do you keep?', '', undefined, { kind: 'council', disputeId: 'bridge', claim: { subject: 'bridge', predicate: 'fix', questionId: 'bridge', evidenceIds: [] } }).memory.thread?.id).not.toBe('song');
  });
  it('links the spoken household words to the exact ancestry node', () => {
    const { s, c } = fixture(); const f = refugeForms(s, c).find(f => f.id === 'household'); if (!f) throw new Error('form');
    expect(dialogueSpans(s, c, f.body).some(span => span.entityId === f.id)).toBe(true);
  });
  it('encounter and inquiry survive saving without changing holdings or history', () => {
    const { s, c } = fixture(); const first = askOwnQuestion(s, c.id, 'What songs do you keep?');
    const next = askOwnQuestion(first.state, c.id, 'Who passed it to you?');
    const restored = decodeBook(compressBook(next.state));
    const keeper = restored.characters.find(p => p.id === c.id); if (!keeper) throw new Error('keeper');
    expect(keeper.recollections?.at(-1)?.conversation?.thread?.id).toBe('song');
    expect(ledgerOf(restored)).toEqual(ledgerOf(s));
    expect(adoptedReplicators(restored, keeper).map(n => n.id)).toEqual(adoptedReplicators(s, c).map(n => n.id));
  });
});