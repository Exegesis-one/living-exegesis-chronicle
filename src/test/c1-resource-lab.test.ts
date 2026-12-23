import { describe, expect, it } from 'vitest';
import { c1Audit, c1Run, type C1State } from '../lib/c1-resource-lab';

const start = (): C1State => ({
  tick: 0, agent: { x: 0, energy: 4, speed: 1, sense: 4, capacity: 8 },
  patches: [{ id: 'near', x: 2, food: 3 }, { id: 'far', x: 6, food: 5 }],
  consumed: 0, spent: 0,
});

describe('C1 isolated reactive resource baseline', () => {
  it('replays deterministically without changing its input', () => {
    const initial = start();
    const before = JSON.stringify(initial);
    expect(c1Run(initial, 8)).toEqual(c1Run(initial, 8));
    expect(JSON.stringify(initial)).toBe(before);
  });
  it('moves to a sensed resource and consumes only available food', () => {
    const result = c1Run(start(), 3);
    expect(result.events[1].patchId).toBe('near');
    expect(result.state.consumed).toBeGreaterThan(0);
    expect(result.state.patches[0].food).toBeGreaterThanOrEqual(0);
  });
  it('balances food transfer and locomotion cost', () => {
    const initial = start();
    const audit = c1Audit(initial, c1Run(initial, 8));
    expect(audit.massError).toBeLessThan(1e-9);
    expect(audit.energyError).toBeLessThan(1e-9);
    expect(audit.learnedStrategyDemonstrated).toBe(false);
  });
  it('does not invent food in an empty environment', () => {
    const initial = start();
    initial.patches = [];
    const result = c1Run(initial, 8);
    expect(result.state.consumed).toBe(0);
    expect(result.state.agent.x).toBe(0);
  });
});
