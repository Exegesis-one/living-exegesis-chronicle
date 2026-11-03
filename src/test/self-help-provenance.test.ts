import { describe, expect, it } from 'vitest';
import { beginAmnesiac, type AmnesiacState, type CharacterCard } from '../lib/amnesiac';
import { applySelfHelp, openDispute, selfHelpProvenance } from '../lib/dispute';
import { ledgerOf } from '../lib/events';
import { compileResident } from '../lib/resident-attention';

const base = beginAmnesiac(() => 0.42, 36);
function world(askerBonds: Record<string, number>) {
  const community = base.world!.communities[0]!, template = base.characters.find(c => c.communityId)!, citation = template.entries[0]!.citation;
  const person = (id: string, bonds: Record<string, number> = {}): CharacterCard => ({ ...template, id, communityId: community.id, questions: [], recollections: [], bonds, motifVector: {}, entries: [
    { section: 'Basics', field: 'Name', value: id === 'asker' ? 'Botharo Seanwood' : id === 'rival' ? 'Mawiran Fawilwell' : 'Other Person', points: null, chapter: 1, citation },
    { section: 'Basics', field: 'Occupation', value: 'forager', points: null, chapter: 1, citation },
  ] });
  const q = { id: 'q1', askerId: 'asker', targetId: 'rival', targetResidentId: 'rival', targetKind: 'resident' as const, text: 'Who keeps the catch?', claimFragment: 'catch', motifs: ['water' as const], citation, createdTick: 0 };
  const characters = [{ ...person('asker', askerBonds), questions: [q] }, person('rival'), person('other')];
  const s: AmnesiacState = { ...base, characters, world: { ...base.world!, events: [], communities: [{ ...community, residents: characters.map(c => c.id), rulings: [] }] } };
  return applySelfHelp(s, openDispute(s, 'asker', 'q1')!, 'asker');
}
const account = (s: AmnesiacState, id: string) => compileResident(s, s.characters.find(c => c.id === id)!)!.nodes.map(n => n.words).join(' ');

describe('self-help provenance', () => {
  it('classifies by magnitude first', () => {
    const c = (bonds: Record<string, number>) => ({ id: 'a', entries: [], bonds } as CharacterCard);
    expect(selfHelpProvenance(c({ r: -2.18 }), 'r').mode).toBe('direct');
    expect(selfHelpProvenance(c({ r: 0.5, x: -3 }), 'r').mode).toBe('displaced');
    expect(selfHelpProvenance(c({ r: -2.42, x: -4.21 }), 'r').mode).toBe('mixed');
    expect(selfHelpProvenance(c({ r: -1.9, x: -18 }), 'r').mode).toBe('mixed'); // real grudge never collateral
  });
  it('stamps top-level actor and target and never claims a hearing', () => {
    const s = world({ rival: -2.18 }), e = ledgerOf(s)[0]!;
    expect([e.actorId, e.targetId, e.arbitration?.provenance?.mode]).toEqual(['asker', 'rival', 'direct']);
    for (const id of ['asker', 'rival']) expect(account(s, id)).not.toContain('hearing found');
    expect(account(s, 'asker')).not.toContain('My claim was part of the hearing');
    expect(account(s, 'asker')).toContain('Mawiran Fawilwell had crossed me past bearing');
    expect(account(s, 'rival')).toContain('Botharo Seanwood took satisfaction with their own hands');
  });
  it('displaced and mixed acts keep the actor as the one acting', () => {
    expect(account(world({ other: -3 }), 'rival')).toContain('Botharo Seanwood took satisfaction on me, though the quarrel was not of my making');
    expect(account(world({ rival: -2.4, other: -4 }), 'rival')).toContain('Botharo Seanwood let the weight of the whole village fall on me');
  });
});
