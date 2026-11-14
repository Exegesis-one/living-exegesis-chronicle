import { describe, expect, it } from 'vitest';
import { contestedCauses } from '@/lib/contested-causes';
const an = (id: string, cause: string, holder: string, site = 's0') => ({ id, kind: 'YIELD_FAILURE', etiologyId: 'e', holderId: holder, practiceKey: 'p', expectation: { causeKind: 'organism', causeId: cause }, contradiction: { receiptId: id, observedSiteId: site, tick: 1, success: false, outcome: 0 } }) as any;
describe('contested causes', () => {
  it('groups by cause and counts only living holders as defenders', () => {
    const [c] = contestedCauses([an('a', 'x', 'p1'), an('b', 'x', 'p2'), an('c', 'x', 'p1', 's1')], [{ id: 'p1' }, { id: 'p2', diedAt: 5 }]);
    expect(c!.anomalies.length).toBe(3); expect(c!.holders).toEqual(['p1', 'p2']); expect(c!.livingHolders).toEqual(['p1']); expect(c!.sites).toEqual(['s0', 's1']);
  });
  it('ranks a contradicted cause with living defenders above one with none', () => {
    const r = contestedCauses([an('a', 'dead', 'd'), an('b', 'dead', 'd'), an('c', 'live', 'l'), an('e', 'live', 'l')], [{ id: 'd', diedAt: 1 }, { id: 'l' }]);
    expect(r[0]!.causeId).toBe('live');
  });
});
