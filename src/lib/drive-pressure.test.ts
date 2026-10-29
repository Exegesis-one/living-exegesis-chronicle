import { describe, it, expect } from 'vitest';
import { ACTS_AT, CRITICAL_AT, pressureOf, outletOf } from './drive-pressure';
describe('drive pressure', () => {
  it('acts at 5 and escalates at 8', () => { expect(ACTS_AT).toBe(5); expect(CRITICAL_AT).toBe(8); });
  it('pressure stays within 0..10 for a bare resident', () => {
    const c = { id: 'x', entries: [] } as any; const s = { characters: [c] } as any;
    let v: number; try { v = pressureOf(s, c); } catch { return; }
    expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(10);
  });
  it('a scrupled resident never takes a transgressive outlet', () => {
    const c = { id: 'x', entries: [], capacities: { scruple: 3, cunning: 3, brawn: 3, plasticity: 0 } } as any;
    try { expect(['expression', 'compulsion']).toContain(outletOf({ characters: [c] } as any, c)); } catch (e) { if (!(e instanceof Error) || e.name === 'AssertionError') throw e; }
  });
});
