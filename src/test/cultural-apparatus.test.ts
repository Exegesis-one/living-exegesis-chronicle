import { describe, expect, it } from 'vitest';
import { emptyAmnesiac, type AmnesiacState, type CharacterCard } from '@/lib/amnesiac';
import { ensureKnowledge, adoptedReplicators, type CulturalReplicator } from '@/lib/replicators';
import { culturalAccount, recordScholarJudgment } from '@/lib/cultural-apparatus';
import { compressBook, decodeBook } from '@/lib/book-save';
import { demarcateCouncil, inspectCouncilPhrase } from '@/lib/council-jurisdiction';
import { openCouncil } from '@/lib/council';
import type { Dispute } from '@/lib/dispute';
import { culturalInquiry } from '@/lib/cultural-inquiry';

const citation = { cite: 'Ecclesiastes 1 ¶1 s.1', text: 'One generation passeth away.', note: 'reading' };
function fixture() {
  const person = (id: string): CharacterCard => ({ id, communityId: 'g', entries: [{ section: 'Basics', field: 'Name', value: id, points: null, citation, chapter: 1 }, { section: 'Basics', field: 'Occupation', value: 'Smith', points: null, citation, chapter: 1 }] });
  return ensureKnowledge({ ...emptyAmnesiac(), characters: [person('A'), person('B')], world: { ticks: 4, infill: [], communities: [{ id: 'g', name: 'Ground', siteId: 'site', residents: ['A', 'B'], customs: [{ text: 'Gather at harvest.', citation }], visits: 0 }], events: [{ id: 'law', year: 1, kind: 'ruling', text: 'The boundary belongs to the two households.', citation, motifs: [], witnesses: ['A'], settlementId: 'g' }] } });
}
function pick(s: AmnesiacState, domain: CulturalReplicator['domain']) {
  const c = s.characters.find(c => c.id === 'A');
  const n = c && adoptedReplicators(s, c).find(n => n.domain === domain);
  if (!c || !n) throw new Error('Missing fixture');
  return { c, n };
}
describe('Bundle 3 grounded gameplay apparatus', () => {
  it('reads actual holdings, never granting an unknown or unheld node an account', () => {
    const s = fixture(), { c, n } = pick(s, 'technique');
    expect(culturalAccount(s, c, n.id)?.knowledge).toBe('own-practice');
    expect(culturalAccount(s, c, 'invented')).toBeUndefined();
    expect(culturalAccount(s, { ...c, cultural: { positions: {} } }, n.id)).toBeUndefined();
  });
  it('keeps a repeated technique untested rather than converting adoption into mechanical proof', () => {
    const s = fixture(), { c, n } = pick(s, 'technique');
    const a = culturalAccount(s, c, n.id);
    expect(a?.warrant.verdict).toBe('unknown');
    expect(a?.fitness.inferentialFitness).toBeNull();
    expect(a?.fitness.coherentBindings).toBe(1);
    expect(a?.authority.permission).toBe('unknown');
    expect(culturalInquiry(s, c, 'Is this proof?', n.id)?.body).toContain('cannot establish this claim from its transmission alone');
    expect(culturalInquiry(s, c, 'Is this proof?')).toBeUndefined();
  });
  it('records source custody without making an inherited ruling binding on strangers', () => {
    const s = fixture(), { c, n } = pick(s, 'precedent');
    if (n.domain !== 'precedent' || !s.world?.knowledge) throw new Error('Missing ruling');
    expect(culturalAccount(s, c, n.id)?.warrant.verdict).toBe('supported');
    const variant = { ...n, id: 'variant', parentIds: [n.id], generation: 1, payload: { ...n.payload, scope: 'strangers' as const, force: 'obligation' as const } };
    const receiver = { ...c, cultural: { positions: { ...c.cultural?.positions, variant: { adoption: 1, attention: 1, rejection: 0, fromId: 'B', tick: 5 } } } };
    const next: AmnesiacState = { ...s, characters: [receiver, ...s.characters.filter(p => p.id !== c.id)], world: { ...s.world, knowledge: { ...s.world.knowledge, nodes: [...s.world.knowledge.nodes, variant] } } };
    const a = culturalAccount(next, receiver, variant.id);
    expect(a?.warrant.verdict).toBe('unknown');
    expect(a?.drift).toContain('Modal drift: example → obligation.');
    expect(a?.drift).toContain('Jurisdiction drift: parties → strangers.');
    expect(next.world?.events).toEqual(s.world.events);
  });
  it('retains missing origins as a broken edge instead of recovering a fabricated cause', () => {
    const s = fixture(), { c, n } = pick(s, 'precedent');
    if (!s.world) throw new Error('Missing world');
    const missing = { ...s, world: { ...s.world, events: [] } };
    const account = culturalAccount(missing, c, n.id);
    expect(account?.knowledge).toBe('unknown');
    expect(account?.trace.at(-1)?.missing).toBe(true);
    expect(account?.fitness.coherentBindings).toBe(0);
    expect(recordScholarJudgment(missing, c.id, n.id, 'cultivate', 'arbitrary meaning')).toBe(missing);
  });
  it('records honest suspension without changing events, inventory or another resident’s convictions', () => {
    const s = fixture(), { c, n } = pick(s, 'technique');
    const next = recordScholarJudgment(s, c.id, n.id, 'suspend');
    expect(next.scholarJudgments?.[0]?.move).toBe('suspend');
    expect(next.characters).toBe(s.characters);
    expect(next.world).toBe(s.world);
    expect(next.items).toBe(s.items);
    expect(next.journal).toBe(s.journal);
    expect(recordScholarJudgment(next, c.id, n.id, 'suspend')).toBe(next);
    expect(decodeBook(compressBook(next)).scholarJudgments).toEqual(next.scholarJudgments);
  });
  it.each(['restore', 'dissolve', 'cultivate'] as const)('requires a stated reading for %s and preserves the current claim and basis IDs', move => {
    const s = fixture(), { c, n } = pick(s, 'technique');
    expect(recordScholarJudgment(s, c.id, n.id, move)).toBe(s);
    const next = recordScholarJudgment(s, c.id, n.id, move, 'Keep the useful pattern without claiming its origin is proven.');
    expect(next.scholarJudgments?.[0]?.move).toBe(move);
    expect(next.scholarJudgments?.[0]?.basisIds).toContain(`work:A:1`);
    expect(next.scholarJudgments?.[0]?.claim).toBe(culturalAccount(s, c, n.id)?.claim);
    expect(next.world).toBe(s.world);
  });
  it('revises a Scholar judgment without duplicating it or leaking it into the ledger', () => {
    const s = fixture(), { c, n } = pick(s, 'technique');
    const next = recordScholarJudgment(recordScholarJudgment(s, c.id, n.id, 'suspend'), c.id, n.id, 'cultivate', 'The form still has a useful constrained shape.');
    expect(next.scholarJudgments).toHaveLength(1);
    expect(next.scholarJudgments?.[0]?.move).toBe('cultivate');
    expect(next.world?.events).toEqual(s.world?.events);
  });
  it('demarcates a council question without erasing speakers, shifting firmness, ruling or excluding a regime', () => {
    const d = { askerId: 'A', petition: 'Hear my boundary claim.' } as Dispute;
    const council = openCouncil(d);
    const next = demarcateCouncil(council, 'covenant', 'Who agreed the boundary?');
    expect(next.jurisdiction).toEqual({ regime: 'covenant', question: 'Who agreed the boundary?', exclusive: false });
    expect(next.log).toBe(council.log);
    expect(next.lean).toBe(council.lean);
    expect(next.pledges).toBe(council.pledges);
    expect(demarcateCouncil(next, 'covenant', 'Who agreed the boundary?')).toBe(next);
    const s = fixture(), { c, n } = pick(s, 'technique'), a = culturalAccount(s, c, n.id);
    if (!a) throw new Error('Missing account');
    expect(inspectCouncilPhrase(a.utterance, 'elegiac')).toEqual({ intent: 'causal', reception: 'elegiac', dislocated: true });
  });
});