import { describe, expect, it } from 'vitest';
import { genealogyOf, memberIndex } from '@/lib/intellectual-genealogy';
const an = (id: string, holder: string) => ({ id, kind: 'YIELD_FAILURE', etiologyId: 'e', holderId: holder, practiceKey: 'p1', expectation: { causeKind: 'organism', causeId: 'x' }, contradiction: { receiptId: `r${id}`, observedSiteId: 's', tick: 5, success: false, outcome: 0 } }) as any;
const c = { causeId: 'x', causeKind: 'organism', anomalies: [an('1', 'a'), { ...an('2', 'a'), practiceKey: 'p2' }], kinds: {}, holders: ['a'], livingHolders: ['a'], sites: ['s'] } as any;
const et = (id: string, practiceId: string, causeKind: string, causeId: string) => ({ id, practiceId, causeKind, causeId, grounds: ['g'] });
const people = [
  { id: 'a', known: {}, etiologies: [et('a1', 'p1', 'organism', 'x'), et('a2', 'p2', 'teller', 't'), et('a3', 'q', 'teller', 't')] },
  { id: 't', known: {}, etiologies: [] },
  { id: 'k', known: {}, parentIds: ['a'], etiologies: [et('k1', 'q', 'teller', 'a')] },
] as any;
describe('intellectual genealogy', () => {
  it('reads teachers, students, children and a turn from own reading off records', () => {
    const g = genealogyOf('a', c, people, memberIndex([c], people));
    expect(g.creditsTeachers).toEqual([{ id: 't', count: 2, etiologyIds: ['a2', 'a3'] }]);
    expect(g.creditedBy).toEqual([{ id: 'k', count: 1 }]);
    expect(g.childIds).toEqual(['k']);
    expect(g.turnedFrom).toEqual({ etiologyId: 'a2', rivalCauseId: 't' });
    expect(g.stances).toEqual([{ causeId: 'x', stance: 'Founder reading' }]);
  });
});
