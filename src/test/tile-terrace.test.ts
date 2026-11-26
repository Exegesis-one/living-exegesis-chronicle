import { describe, it, expect } from 'vitest';
import { tileHeight, tiledTerrainHeight, TILE_STEP } from '@/lib/terrain-focus';
describe('tile-work terraces', () => {
  it('never raises ground, so drowned land stays under water', () => { for (let y = 0; y < 30; y += 0.137) expect(tileHeight(y)).toBeLessThanOrEqual(y + 1e-9); });
  it('flattens most of each step onto one level', () => { expect(tileHeight(TILE_STEP * 3.4)).toBeCloseTo(TILE_STEP * 3); });
  it('leaves the saved heights untouched', () => { const h = new Float32Array([0.1, 0.2, 0.3, 0.4]); const c = h.slice(); tiledTerrainHeight(2, h, 0.5, 0.5); expect(Array.from(h)).toEqual(Array.from(c)); });
});
