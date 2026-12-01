import type { Territory } from './native-territory';

/** Presentation only: fixed orthographic projection of the existing watershed.
 * Heights are exaggerated uniformly, never normalized per crop or saved. */
export const ISO = { width: 30, height: 15, relief: 2200, terrace: 18, plateau: 54, band: 108, stride: 2, fps: 30 } as const;
export interface IsoTile { /** raw height before the ground is made broad */ h0?: number; i: number; j: number; gx: number; gz: number; z: number; water: number; cover: string; layer: string; river: boolean; rise: number }
export function reliefHeight(height: number, sea: number): number {
  // Broad flat treads with tall risers between them, like stacked terraces: the height is pulled onto bands one wall tall, with only a narrow slope at each edge.
  const t = (height - sea) * ISO.relief / ISO.band, f = Math.floor(t), fr = t - f, k = 5;
  const s = fr < .5 ? .5 * (2 * fr) ** k : 1 - .5 * (2 * (1 - fr)) ** k;
  return Math.floor((f + s) * ISO.band / ISO.terrace) * ISO.terrace;
}
/** Sea of Stars style 3/4 top-down view: square tile tops, south-facing walls
 * whose height is the real relief scaled by `lift`. Rows paint back to front. */
export const VIEW = { tile: 24, depth: 22, lift: .5 } as const;
/** Block view (default off, switched on by the terrain view): true isometric. Each tile is a block seen corner-on, a diamond top (twice as wide as deep) over two faces; ground x runs to the lower right, ground y to the lower left. */
export const BLOCKS = { on: false };
export const BLOCK = { hw: VIEW.tile, hh: VIEW.tile / 2, /** the thinnest face a block shows, in pixels */ base: 6, /** how much taller a block's faces are for the same rise than the flat view's */ lift: .8 } as const;
export function isoPoint(x: number, y: number, z: number): [number, number] {
  if (BLOCKS.on) return [(x - y) * BLOCK.hw, (x + y) * BLOCK.hh - z * BLOCK.lift];
  return [x * VIEW.tile, y * VIEW.depth - z * VIEW.lift];
}
const TILES = new WeakMap<Territory, IsoTile[]>();
export function isometricTiles(t: Territory): IsoTile[] { const it = isometricTileSteps(t); let r = it.next(); while (!r.done) r = it.next(); return r.value; }
/** `isometricTiles` in slices (rows, then each whole-grid pass), cached per territory, so the page can build it across frames. Same result. */
export function* isometricTileSteps(t: Territory): Generator<void, IsoTile[]> {
  const hit = TILES.get(t); if (hit) return hit;
  const out: IsoTile[] = [];
  for (let j = 0; j < t.n / ISO.stride; j++) { if (j % 16 === 0) yield; for (let i = 0; i < t.n / ISO.stride; i++) {
    const gx = i * ISO.stride, gz = j * ISO.stride, k = gz * t.n + gx;
    let height = t.height[k] ?? t.seaLevel, water = NaN, river = false;
    // Retain narrow channels when reducing the drawing grid. This is not a
    // new watershed: a wet tile must contain actual supplied liquid.
    for (let v = 0; v < ISO.stride; v++) for (let u = 0; u < ISO.stride; u++) {
      const q = (gz + v) * t.n + gx + u, w = t.water[q];
      if (w !== undefined && Number.isFinite(w)) { water = Number.isFinite(water) ? Math.min(water, w) : w; height = Math.min(height, t.height[q] ?? height); }
      river ||= !!t.river[q];
    }
    out.push({ i, j, gx, gz, z: 0, h0: height, rise: (height - t.seaLevel) * ISO.relief, water: (water - t.seaLevel) * ISO.relief,
      cover: t.covers[t.cover[k] ?? 0] ?? 'rock', layer: t.layers?.[t.strata?.[k] ?? 0] ?? 'bedrock', river });
  } }
  yield; broadGround(out, t.seaLevel);
  yield; applyTileRules(out);
  yield; const sorted = out.sort((a, b) => a.j - b.j || a.i - b.i); TILES.set(t, sorted); return sorted;
}
/** Surveyed ground is noisy: every spot-height wobble would be its own little terrace. The height is eased over its neighbours (never across water) before it is banded, so the ground reads as a few broad terraces with long walls. */
export function broadGround(tiles: IsoTile[], sea: number): void {
  const side = Math.round(Math.sqrt(tiles.length)); // tiles are in row order here
  let cur = tiles.map(q => q.h0 ?? sea);
  for (let pass = 0; pass < 7; pass++) {
    const next = cur.slice();
    for (let k = 0; k < tiles.length; k++) {
      const q = tiles[k]!; if (Number.isFinite(q.water)) continue; let sum = cur[k]!, n = 1;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if ((!di && !dj) || q.i + di < 0 || q.i + di >= side || q.j + dj < 0 || q.j + dj >= side) continue;
        const m = tiles[k + dj * side + di]!; if (Number.isFinite(m.water)) continue; sum += cur[k + dj * side + di]!; n++;
      }
      next[k] = sum / n;
    }
    cur = next;
  }
  // Whole terraces only: a half-step between two bands is a sliver of wall, not ground.
  tiles.forEach((q, k) => { q.z = Math.round((cur[k]! - sea) * ISO.relief / ISO.band) * ISO.band; });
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
/** Graphic posit: broad contours replace arbitrary square block medians.
 * Smooth only connected gentle dry ground, never across water or real cliffs.
 * Levels are sea-anchored, not crop-normalized; displacement is bounded to
 * one broad contour. Original rises, drainage and saved geography stay intact. */
export function settleTerraces(tiles: IsoTile[]): void {
  const grid = new Map(tiles.map(q => [`${q.i}:${q.j}`, q]));
  const adjacent = (q: IsoTile) => [[1, 0], [-1, 0], [0, 1], [0, -1]].flatMap(([di, dj]) => {
    const n = grid.get(`${q.i + (di ?? 0)}:${q.j + (dj ?? 0)}`);
    return n ? [n] : [];
  });
  for (const q of tiles) {
    if (Number.isFinite(q.water)) continue;
    // A bank's exact edge and a sharp escarpment must not be averaged away.
    if (adjacent(q).some(n => Number.isFinite(n.water) || Math.abs(n.rise - q.rise) > ISO.plateau)) continue;
    const seen = new Set<IsoTile>([q]), queue = [q];
    let total = 0, weight = 0;
    for (let k = 0; k < queue.length; k++) {
      const n = queue[k];
      if (!n) continue;
      const distance = Math.abs(n.i - q.i) + Math.abs(n.j - q.j), w = 4 - distance;
      total += n.rise * w; weight += w;
      if (distance >= 3) continue;
      for (const next of adjacent(n)) {
        if (seen.has(next) || Number.isFinite(next.water) || Math.abs(next.rise - q.rise) > ISO.terrace * 2) continue;
        seen.add(next); queue.push(next);
      }
    }
    const level = Math.round(total / weight / ISO.plateau) * ISO.plateau;
    if (Math.abs(level - q.rise) <= ISO.plateau) q.z = level;
  }
}
export type Passage = 'level' | 'ramp' | 'steps' | 'climb';
/** How a traveller crosses between two neighbouring tiles: a gentle hill that
 * only quantized into a step is a ramp, a short drop gets cut steps, anything
 * taller is climbed. Display only; derived from the real ground. */
export function passageBetween(a: IsoTile, b: IsoTile): Passage {
  const dz = Math.abs(a.z - b.z);
  if (dz === 0) return 'level';
  if (dz <= ISO.plateau && Math.abs(a.rise - b.rise) <= ISO.terrace) return 'ramp';
  return dz <= ISO.band * 2 ? 'steps' : 'climb';
}

/** Tile arrangement rules (graphic posit, display only). Every tile is one
 * whole level. 1) No lone pillar or pit: a dry tile whose four neighbours all
 * share one other level joins them. 2) Neighbouring dry tiles differ by at
 * most one plateau unless the real ground drops that far (a true cliff), so
 * every seam is a level, ramp, steps or a real cliff face. Water and the
 * underlying rises never change. */
export function applyTileRules(tiles: IsoTile[], passes = 3): void {
  const grid = new Map(tiles.map(q => [`${q.i}:${q.j}`, q]));
  const around = (q: IsoTile) => [[1, 0], [-1, 0], [0, 1], [0, -1]].flatMap(([di, dj]) => { const n = grid.get(`${q.i + (di ?? 0)}:${q.j + (dj ?? 0)}`); return n ? [n] : []; });
  const dry = (q: IsoTile) => !Number.isFinite(q.water);
  for (let pass = 0; pass < passes; pass++) {
    let changed = false;
    for (const q of tiles) {
      if (!dry(q)) continue;
      const ns = around(q).filter(dry);
      if (ns.length === 4 && ns.every(n => n.z === ns[0]!.z) && ns[0]!.z !== q.z && Math.abs(ns[0]!.rise - q.rise) <= ISO.plateau) { q.z = ns[0]!.z; changed = true; continue; }
      for (const n of ns) {
        if (Math.abs(n.rise - q.rise) > ISO.plateau) continue; // a real cliff keeps its face
        if (q.z - n.z > ISO.plateau) { q.z = n.z + ISO.plateau; changed = true; }
      }
    }
    if (!changed) break;
  }
}
