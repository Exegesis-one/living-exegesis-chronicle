import { describe, it, expect } from 'vitest';
import { BRAID, validateBraid, emptyBench, notice, link, strain, correspondence, corroborate, clusters, clusterStatus } from './cottage-braid';

describe('cottage braid', () => {
  it('every node reaches silt downward and speech upward', () => {
    expect(validateBraid().ok).toBe(true);
  });
  it('a node without substrate ancestry is rejected as broken', () => {
    const r = validateBraid([...BRAID, { id: 'charm', layer: 'object', note: 'decor', causes: [] }]);
    expect(r.broken).toContain('charm');
  });
  it('pegs and post correspond on the count of five', () => {
    expect(correspondence('pegs', 'post')).toContain('five');
  });
  it('unrelated anomalies show no pattern', () => {
    expect(correspondence('soup', 'repair')).toEqual([]);
  });
  it('linking reduces strain; five noticed anomalies start as five mysteries', () => {
    let w = emptyBench();
    for (const id of ['blade', 'pegs', 'post', 'pin', 'fourth']) w = notice(w, id);
    expect(strain(w)).toBe(5);
    w = link(w, 'pegs', 'post', 1).bench;
    w = link(w, 'fourth', 'pin', 2).bench;
    w = link(w, 'post', 'fourth', 3).bench; // two pairs collapse into one: relief
    w = link(w, 'blade', 'post', 4).bench;
    expect(strain(w)).toBe(1);
    expect(w.reliefs.length).toBeGreaterThan(0);
  });
  it('pegs stay contested until the tablet corroborates', () => {
    let w = emptyBench();
    for (const id of ['blade', 'pegs', 'post', 'fourth', 'boy']) w = notice(w, id);
    w = link(w, 'pegs', 'post', 1).bench; w = link(w, 'post', 'fourth', 2).bench;
    w = link(w, 'fourth', 'boy', 3).bench; w = link(w, 'blade', 'post', 4).bench;
    w = corroborate(w, 'fourth');
    expect(clusterStatus(w, clusters(w)[0]!)).toBe('contested');
    w = notice(w, 'tablet'); w = link(w, 'tablet', 'pegs', 5).bench;
    w = corroborate(w, 'tablet'); w = corroborate(w, 'boy');
    expect(clusterStatus(w, clusters(w)[0]!)).toBe('closed');
  });
});
