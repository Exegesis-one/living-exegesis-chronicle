import { describe, it, expect } from 'vitest';
import { Mesh, MIN_SEG, MIN_RINGS } from '@/lib/territory-models';

describe('3D model smoothness', () => {
  it('a blob asked for 6 sides still gets at least the minimum divisions', () => {
    const m = new Mesh(); m.at(0, 0, 0, 0, 'x'); m.blob(0, 1, 0, 1, 1, 1, [60, 120, 50], 0.1, 6, 2);
    expect(m.pos.length / 6 / 3).toBe(MIN_SEG * MIN_RINGS * 2);
  });
  it('a single green blob grades across several shades rather than one flat colour', () => {
    const m = new Mesh(); m.at(0, 0, 0, 0, 'x'); m.blob(0, 1, 0, 1, 1, 1, [60, 120, 50]);
    const greens = new Set<number>(); for (let i = 1; i < m.col.length; i += 4) greens.add(Math.round(m.col[i]!));
    expect(greens.size).toBeGreaterThan(20);
  });
});
