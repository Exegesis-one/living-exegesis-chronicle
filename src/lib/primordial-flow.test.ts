import { describe, expect, it } from 'vitest';
import { MAX_CELLS, startFlow, stepFlow } from './primordial-flow';

const run = (seed: number, seconds: number) => { const f = startFlow(seed); for (let t = 0; t < seconds; t += 0.025) stepFlow(f, 0.025); return f; };

describe('fractal cleavage prologue', () => {
  it('starts as one body', () => expect(startFlow(7).blobs.length).toBe(1));
  it('holds one uneven bud before cleavage begins', () => expect(run(7, 3).blobs.length).toBe(2));
  it('propagates by repeated division and enlarges', () => {
    const early = run(7, 8), late = run(7, 34);
    expect(late.divisions).toBeGreaterThan(60);
    expect(late.blobs.length).toBeLessThanOrEqual(MAX_CELLS + 2);
    expect(late.blobs[0]!.r).toBeGreaterThan(early.blobs[0]!.r * 2);
    expect(Math.max(...late.blobs.slice(1).map(b => b.depth))).toBeGreaterThan(5);
  });
  it('is deterministic per seed and differs between seeds', () => {
    expect(run(11, 15).divisions).toBe(run(11, 15).divisions);
    expect(run(11, 15).blobs.map(b => b.x.toFixed(2))).not.toEqual(run(12, 15).blobs.map(b => b.x.toFixed(2)));
  });
});
