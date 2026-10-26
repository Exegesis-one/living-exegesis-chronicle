import { describe, expect, it } from 'vitest';
import { beginAmnesiac, type AmnesiacState, type CharacterCard } from '../lib/amnesiac';
import { adjournCouncil, openCouncil } from '../lib/council';
import { applySelfHelp, arbiterFor, openDispute, resolveDispute, settleAmongNeighbours, NEIGHBOURS_ID } from '../lib/dispute';
import { ledgerOf } from '../lib/events';
import { objectionGrounds } from '../lib/objections';

const base = beginAmnesiac(() => 0.42, 36);
function fixture() {
  const community = base.world?.communities[0], template = base.characters.find(c => c.communityId);
  const citation = template?.entries[0]?.citation;
  if (!community || !template || !citation || !base.world) throw new Error('Missing seeded residents');
  const resident = (id: string, trade: string, bonds: Record<string, number> = {}): CharacterCard => ({ ...template, id, communityId: community.id, questions: [], recollections: [], bonds, motifVector: {}, entries: [
    { section: 'Basics', field: 'Name', value: id, points: null, chapter: 1, citation },
    { section: 'Basics', field: 'Occupation', value: trade, points: null, chapter: 1, citation },
  ] });
  const characters = [resident('asker', 'fisher'), resident('rival', 'net mender'), resident('judge', 'reeve')];
  const s: AmnesiacState = { ...base, characters, world: { ...base.world, events: [], communities: [{ ...community, residents: characters.map(c => c.id), rulings: [] }] } };
  return question(s, 'case-1');
}
function question(s: AmnesiacState, id: string) {
  const asker = s.characters.find(c => c.id === 'asker'), citation = asker?.entries[0]?.citation;
  if (!asker || !citation) throw new Error('Missing asker');
  const q = { id, askerId: asker.id, targetId: 'rival', targetResidentId: 'rival', targetKind: 'resident' as const, text: 'Who should keep the fish catch?', claimFragment: 'fish catch', motifs: ['water' as const], citation, createdTick: s.world?.ticks ?? 0 };
  const state = { ...s, characters: s.characters.map(c => c.id === asker.id ? { ...c, questions: [q] } : c) };
  const d = openDispute(state, asker.id, id);
  if (!d) throw new Error('Missing dispute');
  return { s: state, d };
}
describe('opposed claims and arbitration episodes', () => {
  it('only gives trade entitlements for the concern, with stronger weight for same-domain rivals', () => {
    const { s } = fixture(), asker = s.characters[0], rival = s.characters[1], judge = s.characters[2];
    if (!asker || !rival || !judge) throw new Error('Missing people');
    expect(objectionGrounds(s, asker, 'Who keeps the catch?', rival)[0]?.weight).toBe(7);
    expect(objectionGrounds(s, asker, 'Who keeps the catch?', judge)[0]?.weight).toBe(6);
    expect(objectionGrounds(s, asker, 'Which account should be copied?', rival).some(g => g.key.startsWith('claim:'))).toBe(false);
  });
  it('a firm adjourned player council records self-help once and keeps the question open', () => {
    const { s, d } = fixture();
    const council = { ...openCouncil(d), round: 2, lean: { asker: 2, rival: 2 } };
    const after = adjournCouncil(s, d, council);
    expect(ledgerOf(after).filter(e => e.arbitration?.outcome === 'self-help')).toHaveLength(1);
    expect(ledgerOf(after).find(e => e.arbitration)?.arbitration?.actorId).toBe('asker');
    expect(after.characters.find(c => c.id === 'asker')?.questions?.[0]?.id).toBe('case-1');
    expect(applySelfHelp(after, d, 'asker', true)).toBe(after);
    expect(after.characters.find(c => c.id === 'rival')?.bonds?.['asker']).toBe(-1);
    expect(after.characters.find(c => c.id === 'rival')?.recollections?.at(-1)?.stance).toBe('denied');
  });
  it('an undecided adjournment does not create unilateral action', () => {
    const { s, d } = fixture();
    const after = adjournCouncil(s, d, { ...openCouncil(d), round: 1 });
    expect(ledgerOf(after)).toHaveLength(0);
  });
  it('one firm speaker can act even if the other has yielded', () => {
    const { s, d } = fixture();
    const after = adjournCouncil(s, d, { ...openCouncil(d), round: 1, lean: { asker: -1, rival: 1 } });
    expect(ledgerOf(after)[0]?.arbitration?.actorId).toBe('rival');
  });
  it('background grievance 2 triggers self-help and clears the question, but 1 accepts a verdict', () => {
    const { s, d } = fixture();
    const state = (n: number) => ({ ...s, characters: s.characters.map(c => c.id === 'asker' ? { ...c, motifVector: { water: 10 }, bonds: { rival: -n } } : c.id === 'rival' ? { ...c, bonds: { asker: -n } } : c) });
    const after = settleAmongNeighbours(state(2), d.askerId, d.questionId);
    expect(ledgerOf(after)[0]?.arbitration?.outcome).toBe('self-help');
    expect(after.characters.find(c => c.id === 'asker')?.questions).toHaveLength(0);
    expect(settleAmongNeighbours(after, d.askerId, d.questionId)).toBe(after);
    expect(ledgerOf(settleAmongNeighbours(state(1), d.askerId, d.questionId))[0]?.arbitration?.outcome).toBe('informal');
  });
  it('two same-pair domain clashes appoint an independent arbiter, preserving citations', () => {
    const { s, d } = fixture();
    const first = applySelfHelp(s, d, 'asker');
    expect(arbiterFor(first, d.communityId, 'water')).toBeUndefined();
    const next = question(first, 'case-2');
    const after = applySelfHelp(next.s, next.d, 'rival');
    expect(arbiterFor(after, d.communityId, 'water')?.id).toBe('judge');
    expect(ledgerOf(after).find(e => e.arbitration?.outcome === 'appointment')?.citation.cite).toBe(d.question.citation.cite);
    expect(arbiterFor(JSON.parse(JSON.stringify(after)), d.communityId, 'water')?.id).toBe('judge');
  });
  it('two one-sided informal wins appoint an arbiter who rules fresh cases by name', () => {
    const { s, d } = fixture();
    const first = resolveDispute(s, d, 'asker', '', NEIGHBOURS_ID).state;
    expect(arbiterFor(first, d.communityId, 'water')).toBeUndefined();
    const second = question(first, 'case-2');
    const after = resolveDispute(second.s, second.d, 'asker', '', NEIGHBOURS_ID).state;
    expect(arbiterFor(after, d.communityId, 'water')?.id).toBe('judge');
    const fresh = question({ ...after, characters: after.characters.map(c => ({ ...c, bonds: {}, recollections: [], motifVector: c.id === 'asker' ? { water: 10 } : {} })) }, 'case-3');
    const ruled = settleAmongNeighbours(fresh.s, fresh.d.askerId, fresh.d.questionId);
    const ruling = ledgerOf(ruled).find(e => e.arbitration?.questionId === 'case-3');
    expect(ruling?.arbitration?.outcome).toBe('formal');
    expect(ruling?.arbitration?.arbiterId).toBe('judge');
    expect(ruling?.text).toContain('judge, arbiter');
  });
  it('chronic grievance still takes priority over an appointed arbiter', () => {
    const { s, d } = fixture();
    const first = applySelfHelp(s, d, 'asker'), next = question(first, 'case-2');
    const appointed = applySelfHelp(next.s, next.d, 'asker');
    const fresh = question({ ...appointed, characters: appointed.characters.map(c => c.id === 'asker' ? { ...c, motifVector: { water: 10 } } : c.id === 'rival' ? { ...c, bonds: { asker: -2 } } : c) }, 'case-3');
    expect(ledgerOf(settleAmongNeighbours(fresh.s, 'asker', 'case-3')).find(e => e.arbitration?.questionId === 'case-3')?.arbitration?.outcome).toBe('self-help');
  });
});