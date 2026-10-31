import { describe, it, expect } from 'vitest';
import { rankNiches, keepsFamilyTrade, nicheOf, type NicheContext } from '@/lib/niche';
import { landscapeTradeName, landscapeTradeStatus } from '@/lib/landscape-trades';

const cap = { brawn: 1, dexterity: 1, cunning: 1, scruple: 0, plasticity: 0 };
const ctx = (lt?: NicheContext['landscapeTrades'], counts = {}): NicheContext => ({ ground: 'river reach', counts, coins: 0, population: 6, resentment: 0, uses: [], ...(lt ? { landscapeTrades: lt } : {}) });
const w = (working: boolean, operations = 3) => ({ trade: 'Flume keeper', nodeId: 'n', name: 'x', building: 'b', installedTick: 0, operations, working });

describe('landscape trades', () => {
  it('names trades from medium and niche', () => expect(landscapeTradeName('water', 'Energy')).toBe('Flume keeper'));
  it('opens only while a matching machine works', () => {
    expect(rankNiches(cap, ctx(), 1).some(x => x.niche.trade === 'Flume keeper')).toBe(false);
    expect(rankNiches(cap, ctx({ working: ['flume keeper'], fossil: [] }), 1).some(x => x.niche.trade === 'Flume keeper')).toBe(true);
    expect(rankNiches(cap, ctx({ working: [], fossil: ['flume keeper'] }), 1).some(x => x.niche.trade === 'Flume keeper')).toBe(false);
    expect(nicheOf('Flume keeper')?.gathers).toEqual(['timber', 'clay']);
  });
  it('a cold machine that ran leaves a fossil; one that never ran leaves nothing', () => {
    expect(landscapeTradeStatus([w(false)])).toEqual({ working: [], fossil: ['flume keeper'] });
    expect(landscapeTradeStatus([w(false, 0)])).toEqual({ working: [], fossil: [] });
    expect(landscapeTradeStatus([w(false), w(true)]).fossil).toEqual([]);
  });
  it('fossil titles are inherited while held by three or fewer', () => {
    const restless = { ...cap, plasticity: 1 };
    expect(keepsFamilyTrade(restless, 'Flume keeper', ctx({ working: [], fossil: ['flume keeper'] }, { 'flume keeper': 3 }))).toBe(true);
    expect(keepsFamilyTrade(restless, 'Flume keeper', ctx({ working: [], fossil: ['flume keeper'] }, { 'flume keeper': 4 }))).toBe(false);
  });
});
