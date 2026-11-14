import { describe, expect, it } from 'vitest';
import { commentaryOf } from '@/lib/commentary-record';
const an = (id: string, tick: number, kind = 'YIELD_FAILURE') => ({ id, kind, etiologyId: 'e', holderId: 'a', practiceKey: 'p', expectation: { causeKind: 'organism', causeId: 'x' }, contradiction: { receiptId: `r${id}`, observedSiteId: 's', tick, success: false, outcome: 0 } }) as any;
const c = { causeId: 'x', causeKind: 'organism', anomalies: [an('1', 50), an('2', 80, 'GROUND_DIVERGENCE')], kinds: {}, holders: ['a', 'b'], livingHolders: ['b'], sites: ['s'] } as any;
const ticks: Record<string, number> = { g1: 10, g2: 20, g3: 30 };
const people = [
  { id: 'a', diedAt: 40, etiologies: [{ id: 'ea', practiceId: 'p', causeKind: 'organism', causeId: 'x', grounds: ['g1'] }] },
  { id: 'b', etiologies: [{ id: 'eb', practiceId: 'p', causeKind: 'organism', causeId: 'x', grounds: ['g2'] }] },
  { id: 'c', etiologies: [{ id: 'ec', practiceId: 'p', causeKind: 'teller', causeId: 'a', grounds: ['g3'] }] },
];
describe('commentary record', () => {
  it('orders interpretive moves before any council, from real records only', () => {
    const r = commentaryOf(c, people, id => ticks[id], id => id);
    expect(r.map(e => e.kind)).toEqual(['receipt', 'formation', 'school_split', 'ritualization', 'contradiction', 'qualification']);
    expect(r.map(e => e.tick)).toEqual([10, 10, 30, 40, 50, 80]);
  });
  it('records no ritualization when the dead holder was the last', () => {
    const r = commentaryOf(c, [people[0]!], id => ticks[id], id => id);
    expect(r.some(e => e.kind === 'ritualization')).toBe(false);
  });
});
