import { describe, expect, it } from 'vitest';
import { groundAtPoint, keyboardDirection, moveOnGround, nearestDry, walkingRoute } from '@/lib/player-navigation';
import { ISO, isoPoint, type IsoTile } from '@/lib/isometric-scene';

const tile = (i: number, j: number, water = NaN, z = 0): IsoTile => ({ i, j, gx: i * ISO.stride, gz: j * ISO.stride, z, rise: z, water, cover: 'grass', layer: 'soil', river: false });
const tiles = Array.from({ length: 25 }, (_, k) => tile(k % 5, Math.floor(k / 5)));

describe('human exploration', () => {
  it('maps keyboard directions to screen-relative movement on the oblique view', () => {
    const up = keyboardDirection(new Set(['w'])), right = keyboardDirection(new Set(['d']));
    expect(up.x).toBeCloseTo(0); expect(up.y).toBeCloseTo(-1);
    expect(right.x).toBeCloseTo(1); expect(right.y).toBeCloseTo(0);
    const both = keyboardDirection(new Set(['w', 'd'])); expect(both.x).toBeCloseTo(Math.SQRT1_2); expect(both.y).toBeCloseTo(-Math.SQRT1_2);
  });
  it('moves by checked substeps and never crosses a wet tile', () => {
    const result = moveOnGround({ x: 1, y: 1 }, { x: 1, y: 0 }, 5, x => x < 2 ? 'level' : null);
    expect(result.point.x).toBeLessThanOrEqual(2);
    expect(result.moving).toBe(true);
  });
  it('routes around water and reaches the requested dry destination', () => {
    const ground = tiles.map(q => q.i === 2 && q.j > 0 && q.j < 4 ? { ...q, water: 1 } : q);
    const route = walkingRoute(ground, { x: 1, y: 5 }, { x: 9, y: 5 });
    expect(route.length).toBeGreaterThan(2);
    expect(route.at(-1)).toEqual({ x: 9, y: 5 });
    expect(route.some(p => Math.floor(p.x / ISO.stride) === 2 && Math.floor(p.y / ISO.stride) > 0 && Math.floor(p.y / ISO.stride) < 4)).toBe(false);
  });
  it('allows a person to climb a real cliff but never routes through water', () => {
    const cliff = tiles.map(q => q.i >= 2 ? { ...q, z: 180, rise: 180 } : q);
    const route = walkingRoute(cliff, { x: 1, y: 5 }, { x: 9, y: 5 });
    expect(route.at(-1)).toEqual({ x: 9, y: 5 });
    expect(walkingRoute(tiles.map(q => ({ ...q, water: 1 })), { x: 1, y: 1 }, { x: 8, y: 8 })).toEqual([]);
  });
  it('chooses real dry ground for an arrival instead of leaving someone in water', () => {
    const wet = tiles.map(q => q.i === 0 && q.j === 0 ? { ...q, water: 1 } : q);
    expect(nearestDry(wet, { x: 0, y: 0 })?.water).toBeNaN();
  });
  it('recovers the clicked ground from the fixed projection', () => {
    const q = tile(2, 3, NaN, 54), [x, y] = isoPoint(q.i + .5, q.j + .5, q.z);
    const hit = groundAtPoint([q], x, y);
    expect(hit?.x).toBeCloseTo(5, 6);
    expect(hit?.y).toBeCloseTo(7, 6);
  });
});
