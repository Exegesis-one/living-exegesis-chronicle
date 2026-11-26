import { describe, it, expect } from 'vitest';
import { townAt } from '@/lib/town-readiness';
const mk = (n: number, homes: number, civic: boolean) => ({
  people: Array.from({ length: n }, (_, i) => ({ id: `p${i}`, siteId: 's', home: `h${i % homes}` })),
  shelters: { tick: 0, at: civic ? { c: { id: 'c', kind: 'hall', by: ['p0'] } } : {} },
}) as never;
describe('town readiness', () => {
  it('20 people, 5 homes and a hall make a town', () => expect(townAt(mk(20, 5, true))?.people).toBe(20));
  it('19 people is not yet a town', () => expect(townAt(mk(19, 5, true))).toBeUndefined());
  it('no shared building is not a town', () => expect(townAt(mk(30, 6, false))).toBeUndefined());
});
