import type { Territory } from './native-territory';

/** Presentation only: fixed orthographic projection of the existing watershed.
 * Heights are exaggerated uniformly, never normalized per crop or saved. */
export const ISO = { width: 30, height: 15, relief: 720, terrace: 18, block: 3, stride: 2, fps: 12 } as const;
export interface IsoTile { i: number; j: number; gx: number; gz: number; z: number; water: number; cover: string; layer: string; river: boolean; rise: number }
export function reliefHeight(height: number, sea: number): number {
  const y = (height - sea) * ISO.relief;
  return Math.floor(y / ISO.terrace) * ISO.terrace;
}
export function isoPoint(x: number, y: number, z: number): [number, number] {
  return [(x - y) * ISO.width / 2, (x + y) * ISO.height / 2 - z];
}
export function isometricTiles(t: Territory): IsoTile[] {
  const out: IsoTile[] = [];
  for (let j = 0; j < t.n / ISO.stride; j++) for (let i = 0; i < t.n / ISO.stride; i++) {
    const gx = i * ISO.stride, gz = j * ISO.stride, k = gz * t.n + gx;
    let height = t.height[k] ?? t.seaLevel, water = NaN, river = false;
    // Retain narrow channels when reducing the drawing grid. This is not a
    // new watershed: a wet tile must contain actual supplied liquid.
    for (let v = 0; v < ISO.stride; v++) for (let u = 0; u < ISO.stride; u++) {
      const q = (gz + v) * t.n + gx + u, w = t.water[q];
      if (w !== undefined && Number.isFinite(w)) { water = Number.isFinite(water) ? Math.min(water, w) : w; height = Math.min(height, t.height[q] ?? height); }
      river ||= !!t.river[q];
    }
    out.push({ i, j, gx, gz, z: reliefHeight(height, t.seaLevel), rise: (height - t.seaLevel) * ISO.relief, water: (water - t.seaLevel) * ISO.relief,
      cover: t.covers[t.cover[k] ?? 0] ?? 'rock', layer: t.layers?.[t.strata?.[k] ?? 0] ?? 'bedrock', river });
  }
  settleTerraces(out);
  return out.sort((a, b) => a.i + a.j - b.i - b.j || a.i - b.i);
}
export function isoGround(tiles: readonly IsoTile[], n: number, gx: number, gz: number): number {
  const i = Math.max(0, Math.min(n / ISO.stride - 1, Math.floor(gx / ISO.stride))), j = Math.max(0, Math.min(n / ISO.stride - 1, Math.floor(gz / ISO.stride)));
  return tiles.find(q => q.i === i && q.j === j)?.z ?? 0;
}
/** A bounded visual walk, not a journey/history. Reject water, cliffs and
 * crop edges; the feet are always sampled again at the displayed position. */
export function spriteStep(gx: number, gz: number, time: number, phase: number, allowed: (x: number, z: number) => boolean): [number, number] {
  const beat = Math.floor(time * 4) / 4, x = gx + Math.sin(beat * .55 + phase) * 1.6, z = gz + Math.sin(beat * .41 + phase * 1.7) * 1.1;
  return allowed(x, z) ? [x, z] : [gx, gz];
}
/** Large walkable terraces: dry tiles in a block that sit within one step of
 * the block's median settle onto that median, never above their real ground
 * by more than one step; true cliffs and wet channels keep their own level. */
function settleTerraces(tiles: IsoTile[]): void {
  const blocks = new Map<string, IsoTile[]>();
  for (const q of tiles) { if (Number.isFinite(q.water)) continue; const k = `${Math.floor(q.i / ISO.block)}:${Math.floor(q.j / ISO.block)}`; (blocks.get(k) ?? blocks.set(k, []).get(k)!).push(q); }
  for (const b of blocks.values()) {
    const zs = b.map(q => q.z).sort((x, y) => x - y), med = zs[Math.floor((zs.length - 1) / 2)] ?? 0;
    for (const q of b) if (Math.abs(q.z - med) <= ISO.terrace) q.z = med;
  }
}
export type Passage = 'level' | 'ramp' | 'steps' | 'climb';
/** How a traveller crosses between two neighbouring tiles: a gentle hill that
 * only quantized into a step is a ramp, a short drop gets cut steps, anything
 * taller is climbed. Display only; derived from the real ground. */
export function passageBetween(a: IsoTile, b: IsoTile): Passage {
  const dz = Math.abs(a.z - b.z);
  if (dz === 0) return 'level';
  if (dz <= ISO.terrace && Math.abs(a.rise - b.rise) <= ISO.terrace) return 'ramp';
  return dz <= ISO.terrace * 3 ? 'steps' : 'climb';
}
