import { describe, it, expect } from 'vitest';
import { controversyMembers } from '@/lib/controversy-membership';
import type { ContestedCause } from '@/lib/contested-causes';
const an = (id: string, holderId: string, kind: any) => ({ id, kind, etiologyId: 'e', holderId, practiceKey: 'P', expectation: { causeKind: 'organism', causeId: 'C' }, contradiction: { receiptId: 'r' + id, observedSiteId: 's', tick: 1, success: false, outcome: 0 } }) as any;
const c: ContestedCause = { causeId: 'C', causeKind: 'organism', anomalies: [an('1', 'a', 'GROUND_DIVERGENCE'), an('2', 'b', 'YIELD_FAILURE')], kinds: {}, holders: ['a', 'b'], livingHolders: ['a', 'b'], sites: ['s'] };
const p = (id: string, etiologies: any[], extra: any = {}) => ({ id, name: id, nameParents: [], siteId: 's', ancestorId: '', originEpisodeId: '', known: {}, stories: [], games: [], etiologies, ...extra }) as any;
describe('controversy membership', () => {
  const people = [
    p('a', [{ id: 'ea', practiceId: 'P', causeKind: 'organism', causeId: 'C', grounds: ['g'] }]),
    p('b', [{ id: 'eb', practiceId: 'P', causeKind: 'organism', causeId: 'C', grounds: ['g'] }], { parentIds: ['d'] }),
    p('t', [{ id: 'et', practiceId: 'P', causeKind: 'teller', causeId: 'X', grounds: [] }]),
    p('k', [{ id: 'ek', practiceId: 'P', causeKind: 'material', causeId: 'M', grounds: [] }]),
    p('d', [{ id: 'ed', practiceId: 'P', causeKind: 'organism', causeId: 'C', grounds: [] }], { diedAt: 5 }),
    p('n', []),
  ];
  const m: Record<string, any> = new Proxy(Object.fromEntries(controversyMembers(c, people).map(x => [x.personId, x])), {});
  it('ground divergence majority reads ground', () => expect(m['a'].stance).toBe('Ground reading'));
  it('holder otherwise keeps the founder reading, with a dead holding parent', () => { expect(m['b'].stance).toBe('Founder reading'); expect(m['b'].deadParentHolders).toEqual(['d']); });
  it('rival teller attribution is the teller reading', () => expect(m['t'].stance).toBe('Teller reading'));
  it('rival material attribution is skeptical', () => expect(m['k'].stance).toBe('Skeptical reading'));
  it('the dead and the uninvolved are not members', () => { expect(m['d']).toBeUndefined(); expect(m['n']).toBeUndefined(); });
});
