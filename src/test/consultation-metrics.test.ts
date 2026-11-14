import { describe, it, expect } from 'vitest';
import { routingGini, betweenness } from '@/lib/consultation-metrics';
describe('routing telemetry', () => {
  it('measures uniform and concentrated traffic including zero-contact residents', () => {
    expect(routingGini([2, 2, 2])).toBe(0); expect(routingGini([0, 0, 6])).toBeCloseTo(2 / 3); expect(routingGini([0, 0])).toBe(0);
  });
  it('measures directed bridge centrality without treating repeats as shorter paths', () => {
    expect(betweenness(['a', 'b', 'c'], [{ actor: 'a', listener: 'b' }, { actor: 'b', listener: 'c' }])).toEqual({ a: 0, b: 0.5, c: 0 });
  });
});