import { describe, expect, it } from 'vitest';
import { WEAR, wearGrid } from '../lib/worn-paths';

const flat = () => 0, dry = () => false;
describe('worn paths come only from real travel', () => {
  it('no trips wear no ground', () => { expect(wearGrid(8, flat, dry, [], 9).size).toBe(0); });
  it('each traveller adds wear along the route', () => {
    const g = wearGrid(8, flat, dry, [{ a: [0, 0], b: [3, 0], users: 3 }, { a: [0, 0], b: [3, 0], users: 4 }], 9);
    expect(g.get('1:0')?.wear).toBe(7); expect(7).toBeGreaterThanOrEqual(WEAR.road);
  });
  it('routes around water when dry ground is near', () => {
    const g = wearGrid(5, flat, (i, j) => i === 2 && j < 4, [{ a: [0, 0], b: [4, 0], users: 1 }], 9);
    expect(g.has('2:0')).toBe(false); expect(g.has('2:4')).toBe(true);
  });
  it('a terrace-height climb becomes a step', () => {
    const g = wearGrid(4, i => (i >= 2 ? 9 : 0), dry, [{ a: [0, 0], b: [3, 0], users: 2 }], 9);
    expect(g.get('2:0')?.step).toBe(true); expect(g.get('1:0')?.step).toBe(false);
  });
});
