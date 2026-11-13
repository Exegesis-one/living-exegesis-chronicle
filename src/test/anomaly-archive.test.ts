import { describe, expect, it } from 'vitest';
import { detectAnomalies } from '@/lib/anomaly-archive';
import type { NativeCivilization } from '@/lib/native-civilization';

const ep = (id: string, tick: number, success: boolean, visitSiteId?: string) =>
  ({ id, tick, actor: 'a', listener: 'b', referent: 'r', gameId: 'g', parentIds: [], form: [], received: [], success, effort: 1, response: success ? 'coordinate' : 'repair', outcome: success ? 0.3 : 0, ...(visitSiteId ? { visitSiteId } : {}) });
const world = (causeKind: 'organism' | 'teller', episodes: ReturnType<typeof ep>[]) => ({
  sites: [{ id: 's0', ecologyId: 'life:1' }, { id: 's1', ecologyId: 'life:2' }],
  episodes,
  people: [{ id: 'a', siteId: 's0', etiologies: [{ id: 'et', practiceId: 'g', causeKind, causeId: causeKind === 'organism' ? 'life:1' : 'b', grounds: ['e0'] }] }],
}) as unknown as NativeCivilization;

describe('anomaly archive', () => {
  it('counts only receipts after the etiology formed', () => {
    expect(detectAnomalies(world('organism', [ep('e0', 5, false), ep('e1', 3, false)]))).toEqual([]);
  });
  it('a failure where the cause is present is a yield failure', () => {
    expect(detectAnomalies(world('organism', [ep('e0', 1, true), ep('e1', 2, false)])).map(a => a.kind)).toEqual(['YIELD_FAILURE']);
  });
  it('a success where the cause is absent is a boundary transgression', () => {
    expect(detectAnomalies(world('organism', [ep('e0', 1, true), ep('e1', 2, true, 's1')])).map(a => a.kind)).toEqual(['BOUNDARY_TRANSGRESSION']);
  });
  it('a broken teller precedent is an authority breakdown', () => {
    expect(detectAnomalies(world('teller', [ep('e0', 1, true), ep('e1', 2, false)])).map(a => a.kind)).toEqual(['AUTHORITY_BREAKDOWN']);
  });
  it('opposite results on ground 0.25 apart are a ground divergence', () => {
    const g = new Map([['s0', { hardness: 0.2, porosity: 0.7, saturation: 1 }], ['s1', { hardness: 0.4, porosity: 0.6, saturation: 0.3 }]]);
    const a = detectAnomalies(world('teller', [ep('e0', 1, true), ep('e1', 2, true), ep('e2', 3, false, 's1')]), g);
    expect(a.find(x => x.kind === 'GROUND_DIVERGENCE')?.counterReceiptId).toBe('e1');
  });
});
