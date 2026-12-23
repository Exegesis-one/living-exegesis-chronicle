import { describe, expect, it } from 'vitest';
import { cellExperiment, specializationOf } from '../lib/c1-cell-specialization';

describe('C1 cellular pattern observation', () => {
  it('replays a 300-generation lineage deterministically', () => {
    const a = cellExperiment(11);
    expect(a.trace).toHaveLength(300);
    expect(a).toEqual(cellExperiment(11));
  });
  it('has no mutation events when mutation is disabled', () => {
    const result = cellExperiment(11, 300, 0);
    expect(result.mutationEvents).toBe(0);
    expect(result.trace.every(t => t.specialization === 0)).toBe(true);
  });
  it('keeps inherited cell traits bounded and observes rather than assigning roles', () => {
    const result = cellExperiment(13, 300);
    expect(result.final.every(p => p.cells.every(c => Object.values(c).every(v => v >= 0 && v <= 1)))).toBe(true);
    expect(result.final.every(p => specializationOf(p) >= 0)).toBe(true);
    expect(result.trace.every(t => t.population === 64 && Number.isFinite(t.bestYield))).toBe(true);
  });
});
