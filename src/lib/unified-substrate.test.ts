import { describe, expect, it } from 'vitest';
import { divergenceOf, evaluateTransition, substrateAt } from './unified-substrate';

describe('unified substrate', () => {
  it('starts mostly as open mineral pores', () => { const s = substrateAt(7, undefined, 0).tiles; expect(s.filter(t => t.state === 0).length).toBeGreaterThan(s.length * 0.8); });
  it('reaches LUCA and LECA by the end', () => { const s = substrateAt(7, undefined, 1).tiles; expect(s.some(t => t.state >= 2)).toBe(true); expect(s.filter(t => t.state >= 2).every(t => t.nested.length > 0)).toBe(true); });
  it('is deterministic', () => { expect(substrateAt(11, undefined, 0.5)).toEqual(substrateAt(11, undefined, 0.5)); });
  it('silica worlds pack at 120 degrees, living default at the golden angle', () => {
    expect(divergenceOf({ mineralPrecipitation: 'silica-heavy' } as never).regime).toBe('crystal');
    expect(divergenceOf(undefined).alpha).toBeCloseTo(2.39996323); });
  it('a pore seals only under enough flux', () => { expect(evaluateTransition(1, 4, 0.9, 0, 0)).toBe(1); expect(evaluateTransition(1, 4, 0.1, 0, 0)).toBe(0); });
});
