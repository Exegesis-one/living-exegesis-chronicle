import { describe, it, expect } from 'vitest';
import { tileHeight, tiledTerrainHeight, TILE_STEP } from '@/lib/terrain-focus';
describe('tile-work terraces', () => {
  it('never raises ground, so drowned land stays under water', () => { for (let y = 0; y < 30; y += 0.137) expect(tileHeight(y)).toBeLessThanOrEqual(y + 1e-9); });
  it('flattens most of each step onto one level', () => { expect(tileHeight(TILE_STEP * 3.4)).toBeCloseTo(TILE_STEP * 3); });
  it('leaves the saved heights untouched', () => { const h = new Float32Array([0.1, 0.2, 0.3, 0.4]); const c = h.slice(); tiledTerrainHeight(2, h, 0.5, 0.5); expect(Array.from(h)).toEqual(Array.from(c)); });
});

import { applyTileRules as rules } from '@/lib/isometric-scene';
describe('tile arrangement rules', () => {
  const tile = (i: number, j: number, z: number, rise = z) => ({ i, j, gx: i * 2, gz: j * 2, z, rise, water: NaN, cover: 'grass', layer: 'soil', river: false });
  it('fills a lone pillar to its neighbours level', () => {
    const t = [tile(1, 1, 54, 40), tile(0, 1, 0, 10), tile(2, 1, 0, 10), tile(1, 0, 0, 10), tile(1, 2, 0, 10)];
    rules(t); expect(t[0]!.z).toBe(0);
  });
  it('limits a gentle seam to one plateau but keeps a real cliff', () => {
    const gentle = [tile(0, 0, 162, 40), tile(1, 0, 0, 0)]; rules(gentle); expect(gentle[0]!.z).toBe(54);
    const cliff = [tile(0, 0, 162, 162), tile(1, 0, 0, 0)]; rules(cliff); expect(cliff[0]!.z).toBe(162);
  });
});
