import { describe, expect, it } from 'vitest';
import { FULL_REVEAL, openingReveal, strideOffset } from '@/lib/territory-motion';

const frames = [
  ...[0, 1, 2].map(i => ({ id: `physical:${i}`, epoch: 'Physical descent' })),
  { id: 'cell:1', epoch: 'Common ancestry' },
  ...[0, 1, 2, 3].map(i => ({ id: `ecology:${i}`, epoch: 'Ecological radiation' })),
  { id: 'body:1', epoch: 'Body and sensorium' },
  { id: 'living:1', epoch: 'Living accounts' },
  { id: 'living:2', epoch: 'Living accounts' },
];

describe('isometric opening reveal', () => {
  it('shows only land and water before life is recorded', () => {
    const r = openingReveal(frames, 2);
    expect(r.land).toBeGreaterThan(0);
    expect(r.plants).toBe(0); expect(r.animals).toBe(0); expect(r.settle).toBe(0);
  });
  it('brings plants in before animals, and no settlement during radiation', () => {
    const early = openingReveal(frames, 4);
    expect(early.plants).toBeGreaterThan(early.animals);
    expect(openingReveal(frames, 7).settle).toBe(0);
  });
  it('reveals settlements only after residents are recorded', () => {
    expect(openingReveal(frames, 8).settle).toBeGreaterThan(0);
    expect(openingReveal(frames, 8).plants).toBe(1);
  });
  it('ends fully formed on the last frame', () => {
    expect(openingReveal(frames, frames.length - 1)).toEqual(FULL_REVEAL);
  });
});

describe('walk cycle', () => {
  it('moves the two sides of a walker in opposite directions', () => {
    const left = strideOffset(3, 0.1, -1, 0.3, 0), right = strideOffset(3, 0.1, 1, 0.3, 0);
    expect(Math.sign(left)).toBe(-Math.sign(right));
    expect(Math.abs(right)).toBeGreaterThan(0.05);
  });
  it('never strides the upper body or still things', () => {
    expect(strideOffset(3, 2.4, 1, 0.3, 0)).toBe(0);
    expect(strideOffset(0, 0.1, 1, 0.3, 0)).toBe(0);
    expect(strideOffset(4, 0.1, 1, 0.3, 0)).toBe(0);
  });
});
