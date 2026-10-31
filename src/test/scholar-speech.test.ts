import { describe, expect, it } from 'vitest';
import { emptyAmnesiac, type AmnesiacState, type CharacterCard } from '@/lib/amnesiac';
import { ensureKnowledge, adoptedReplicators } from '@/lib/replicators';
import { culturalAccount, recordScholarJudgment, type ScholarMove } from '@/lib/cultural-apparatus';
import { scholarQuestion, scholarReply } from '@/lib/scholar-speech';
import { answerDialogue } from '@/lib/dialogue';
import { followUps } from '@/lib/followups';
import { askOwnQuestion } from '@/lib/dispute';
import { compressBook, decodeBook } from '@/lib/book-save';
import { ledgerOf } from '@/lib/events';

const citation = { cite: 'Ecclesiastes 1 ¶1 s.1', text: 'One generation passeth away.', note: 'reading' };
function fixture(plasticity = 2) {
  const person = (id: string): CharacterCard => ({ id, communityId: 'g', capacities: { plasticity }, entries: [{ section: 'Basics', field: 'Name', value: id, points: null, citation, chapter: 1 }, { section: 'Basics', field: 'Occupation', value: 'Smith', points: null, citation, chapter: 1 }] });
  return ensureKnowledge({ ...emptyAmnesiac(), characters: [person('A'), person('B')], world: { ticks: 4, infill: [], communities: [{ id: 'g', name: 'Ground', siteId: 'site', residents: ['A', 'B'], customs: [{ text: 'Gather at harvest.', citation }], visits: 0 }], events: [{ id: 'law', year: 1, kind: 'ruling', text: 'The boundary belongs to the two households.', citation, motifs: [], witnesses: ['A'], settlementId: 'g' }] } });
}
function prepared(move: ScholarMove = 'cultivate', plasticity = 2, domain = 'technique') {
  let s = fixture(plasticity);
  const c = s.characters[0];
  const n = c && adoptedReplicators(s, c).find(n => n.domain === domain);
  if (!c || !n) throw new Error('Missing fixture holding');
  s = recordScholarJudgment(s, c.id, n.id, move, 'Preserve the form without asserting its cause.');
  const j = s.scholarJudgments?.[0], a = culturalAccount(s, c, n.id);
  if (!j || !a) throw new Error('Missing reading');
  return { s, c, n, j, q: scholarQuestion(j, a.title) };
}
describe('Living Speech & Dialogue', () => {
  it('selects the exact saved fragment rather than the first adopted practice', () => {
    const { s, c, n, q } = prepared('cultivate', 2, 'precedent');
    expect(scholarReply(s, c, q)?.exchange.nodeId).toBe(n.id);
    expect(scholarReply(s, s.characters[1] ?? c, q)).toBeUndefined();
  });
  it('reconsideration stays separate from proof and adoption', () => {
    const { s, c, q } = prepared();
    const before = structuredClone(s);
    expect(scholarReply(s, c, q)?.exchange.response).toBe('reconsider');
    expect(s).toEqual(before);
    expect(culturalAccount(s, c, s.scholarJudgments?.[0]?.nodeId ?? '')?.warrant.verdict).toBe('unknown');
  });
  it('a resistant keeper does not yield to the same Scholar reading', () => {
    const { s, c, q } = prepared('cultivate', -2);
    expect(scholarReply(s, c, q)?.exchange.response).toBe('resist');
  });
  it('a noninferential custom can be retained when its explanation is challenged', () => {
    const { s, c, q } = prepared('dissolve', 2, 'ritual');
    expect(scholarReply(s, c, q)?.exchange.response).toBe('retain');
    expect(culturalAccount(s, c, s.scholarJudgments?.[0]?.nodeId ?? '')?.utterance.participatesInReasoning).toBe(false);
  });
  it('suspension does not demand agreement or fabricate a cause', () => {
    const { s, c, q } = prepared('suspend');
    expect(scholarReply(s, c, q)?.exchange.response).toBe('uncertain');
    expect(scholarReply(s, c, q)?.exchange.knowledge).toBe('own-practice');
  });
  it('requires a cultural context for an unnamed reading', () => {
    const { s, c, n } = prepared();
    expect(scholarReply(s, c, 'What do you think of my reading?')).toBeUndefined();
    expect(scholarReply(s, c, 'What do you think of my reading?', n.id)?.exchange.nodeId).toBe(n.id);
  });
  it.each(['I offer you food', 'I will kill you', 'Could I help you?', 'What is iron?', 'Where do you live?'])('does not replace an unrelated act: %s', q => {
    const { s, c, n } = prepared();
    expect(scholarReply(s, c, q, n.id)).toBeUndefined();
  });
  it('does not let a Scholar reading enter simulation or council reasoning', () => {
    const { s, c, q } = prepared();
    expect(answerDialogue(s, c, q, '', undefined, { kind: 'ambient' }, { simulation: true }).memory.culturalExchange).toBeUndefined();
    expect(answerDialogue(s, c, q, '', undefined, { kind: 'council', disputeId: 'case', claim: { subject: 'boundary', predicate: 'belongs', questionId: 'case', evidenceIds: [] } }).memory.culturalExchange).toBeUndefined();
  });
  it('offers the exact reading as a follow-up on a held cultural thread', () => {
    const { s, c, n, q } = prepared();
    const fs = followUps(s, c, { asked: 'What customs?', reply: '', turns: 1, recent: [], thread: { kind: 'cultural', id: n.id } });
    expect(fs.find(f => f.id === 'share-reading')?.question).toBe(q);
  });
  it('grounds the next question in the same exchange', () => {
    const { s, c, q, n } = prepared();
    const first = answerDialogue(s, c, q, '');
    const next = answerDialogue(s, c, 'What would change your mind?', '', first.memory);
    expect(next.memory.culturalExchange?.nodeId).toBe(n.id);
    expect(next.memory.culturalExchange?.response).toBe(first.memory.culturalExchange?.response);
    expect(followUps(s, c, next.memory).map(f => f.id)).toEqual(['cultural-grounds', 'cultural-source', 'cultural-reconsider', 'cultural-keep']);
  });
  it('a notebook revision does not silently rewrite a discussed snapshot', () => {
    const { s, c, q, n } = prepared();
    const first = answerDialogue(s, c, q, '');
    const changed = recordScholarJudgment(s, c.id, n.id, 'suspend', 'New uncertainty');
    expect(answerDialogue(changed, c, 'Why?', '', first.memory).memory.culturalExchange?.move).toBe('cultivate');
  });
  it('roundtrips a real exchange outside the ledger and preserves holdings and inventory', () => {
    const { s, c, q } = prepared();
    const next = askOwnQuestion(s, c.id, q).state;
    expect(ledgerOf(next)).toEqual(ledgerOf(s));
    expect(next.items).toBe(s.items);
    expect(next.world?.knowledge).toBe(s.world?.knowledge);
    expect(next.characters.find(p => p.id === c.id)?.cultural).toEqual(c.cultural);
    const reloaded = decodeBook(compressBook(next));
    const resident = reloaded.characters.find(p => p.id === c.id);
    if (!resident) throw new Error('Lost keeper');
    expect(answerDialogue(reloaded, resident, 'Why?', '').memory.culturalExchange?.move).toBe('cultivate');
    expect(reloaded.conversationArchive?.length).toBeGreaterThan(0);
  });
  it('dead or unholding keepers cannot answer a stored reading', () => {
    const { s, c, q } = prepared();
    expect(scholarReply(s, { ...c, diedAt: 5 }, q)).toBeUndefined();
    expect(scholarReply(s, { ...c, cultural: { positions: {} } }, q)).toBeUndefined();
  });
  it('age does not turn missing records into witnessed origins', () => {
    const { s, c, n, j } = prepared('suspend', 2, 'precedent');
    if (!s.world) throw new Error('Missing world');
    const missing: AmnesiacState = { ...s, world: { ...s.world, ticks: 1200, events: [] } };
    const old = { ...c, kin: { lineage: 'A', generation: 0, sex: 'm' as const, bornYear: 1 } };
    const account = culturalAccount(missing, old, n.id);
    if (!account) throw new Error('Missing account');
    const q = scholarQuestion(j, account.title);
    expect(scholarReply(missing, old, q)?.exchange.knowledge).toBe('unknown');
  });
  it('a new free-form assertion is not replaced by a different notebook reading', () => {
    const { s, c, n } = prepared();
    expect(scholarReply(s, c, 'I think this means everyone owes me money', n.id)).toBeUndefined();
  });
  it('a changed cultural subject ends the old exchange before a short why', () => {
    const { s, c, q } = prepared();
    const first = answerDialogue(s, c, q, '');
    const next = answerDialogue(s, c, 'What kind of reason is this?', '', first.memory);
    expect(next.memory.culturalExchange).toBeUndefined();
    expect(answerDialogue(s, c, 'Why?', '', next.memory).memory.culturalExchange).toBeUndefined();
  });
});