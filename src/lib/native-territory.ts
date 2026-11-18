// One territory of the world at human scale, made when you go and look at it. It is generated from the world's own coarse map and the seed alone, so it is the same
// every time and nothing is stored:
//  - the coarse ground (already eroded, with its rock) is the shape of the land and the boundary of this patch;
//  - relief finer than the coarse tile is added by rock: hard and uplifted rock is steep, soft rock gentle;
//  - the same water erosion (native-erosion.ts) then wears this patch, so streams cut their own valleys through the relief;
//  - rivers are where the water gathers (more readily where the coarse map has a river through the tile), cliffs where hard rock stands in a face;
//  - cover is read from the coarse climate, adjusted for each tile's own height, by the same biome rule as everywhere else.
// Inflow from upstream of the patch, and the patch's agreement with its neighbours at the edges beyond the shared coarse shape, are not modelled yet.
import { CLIM, biomeOf, BIOMES } from './native-climate';
import { EROS, drain, erode } from './native-erosion';

export interface CoarseIn { w: number; h: number; seaLevel: number; covers: readonly string[]; layers: readonly string[]; height: ArrayLike<number>; cover: ArrayLike<number>; river: ArrayLike<number>; cliff: ArrayLike<number>; strata: ArrayLike<number>; sea: ArrayLike<number>; temp: ArrayLike<number>; rain: ArrayLike<number> }
export interface Territory { n: number; span: number; S: number; x0: number; y0: number; seaLevel: number; height: Float32Array; sea: Uint8Array; river: Uint8Array; cliff: Uint8Array; cover: Uint8Array; covers: readonly string[]; /** Height of the water's surface where there is water (sea, river, pool), NaN where there is none; its depth is this less the ground. */ water: Float32Array }

const HARD: Record<string, number> = { bedrock: 0.85, orogen: 0.9, ash: 0.3, gravel: 0.35, sand: 0.25, clay: 0.4, soil: 0.45 };
const hash = (x: number, y: number, s: number) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1442695041); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const vn = (x: number, y: number, s: number) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy); const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s); return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy; };

/** One unit of height is this many fine tiles (territory-gl.ts ZV): a channel is cut a few tiles deep, so its depth is given here in height. */
const ZVH = 34;
/** Rivers are cut into the ground, not painted on it. A river's size is the water that has gathered to it (its drainage), and that sets how wide and how deep the channel is; the water stands a little below the banks,
 *  smoothed along the river so it does not step up and down, and fills every tile beside it that the channel took below that level. The sea is water at sea level. */
function carveRivers(height: Float32Array, river: Uint8Array, sea: Uint8Array, acc: ArrayLike<number>, water: Float32Array, n: number, seaLevel: number, zv: number) {
  const N = n * n, orig = Float32Array.from(height), surf = new Float32Array(N).fill(NaN), size = new Float32Array(N);
  for (let k = 0; k < N; k++) if (river[k]) size[k] = Math.min(1, Math.sqrt(acc[k]! / (0.05 * N)));
  // the surface along a river: the mean of the ground at the river tiles near it, less a depth that grows with the river's size
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i; if (!river[k]) continue;
    let a = 0, c = 0; for (let v = -3; v <= 3; v++) for (let u = -3; u <= 3; u++) { const x = i + u, y = j + v; if (x < 0 || y < 0 || x >= n || y >= n) continue; const q = y * n + x; if (river[q]) { a += orig[q]!; c++; } }
    surf[k] = a / c - (0.5 + 1.6 * size[k]!) * 0.35 / zv; }
  const lowest = new Float32Array(N).fill(Infinity), level = new Float32Array(N).fill(NaN);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i; if (!river[k]) continue;
    const d = (0.9 + 2.2 * size[k]!) / zv, r = 2 + Math.round(1 + 2.5 * size[k]!);
    for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) { const x = i + u, y = j + v; if (x < 0 || y < 0 || x >= n || y >= n) continue; const q = y * n + x; if (sea[q]) continue;
      const t = Math.hypot(u, v) / (r + 0.5); if (t >= 1) continue; const f = (1 - t * t) * (1 - t * t); // a smooth bowl, steepest only at the middle
      const cut = Math.min(orig[q]!, surf[k]! + 0.6 / zv) - d * f;
      if (cut < lowest[q]!) { lowest[q] = cut; level[q] = surf[k]!; } } }
  for (let q = 0; q < N; q++) if (lowest[q]! < height[q]!) { height[q] = lowest[q]!; if (height[q]! < level[q]! - 0.15 / zv) water[q] = level[q]!; }
  for (let q = 0; q < N; q++) if (sea[q]) water[q] = seaLevel;
}

/** `cx, cy` is the coarse tile at the centre; `span` coarse tiles across; `n` fine tiles across. */
export function territoryOf(c: CoarseIn, seed: number, cx: number, cy: number, o: { n?: number; span?: number; steps?: number } = {}): Territory {
  const n = o.n ?? 192, span = o.span ?? 3, S = n / span, N = n * n, W = c.w, H = c.h, x0 = cx + 0.5 - span / 2, y0 = cy + 0.5 - span / 2;
  const clampX = (x: number) => Math.max(0, Math.min(W - 1, x)), clampY = (y: number) => Math.max(0, Math.min(H - 1, y));
  const at = (a: ArrayLike<number>, X: number, Y: number) => { const fu = X - 0.5, fv = Y - 0.5, xa = Math.floor(fu), ya = Math.floor(fv), tx = fu - xa, ty = fv - ya, g = (x: number, y: number) => a[clampY(y) * W + clampX(x)]!; return g(xa, ya) * (1 - tx) * (1 - ty) + g(xa + 1, ya) * tx * (1 - ty) + g(xa, ya + 1) * (1 - tx) * ty + g(xa + 1, ya + 1) * tx * ty; };
  const near = (a: ArrayLike<number>, X: number, Y: number) => a[clampY(Math.floor(Y)) * W + clampX(Math.floor(X))]!;
  const hardC = new Float32Array(W * H), liftC = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) { const l = c.layers[c.strata[i]!] ?? 'soil'; hardC[i] = Math.min(0.95, (HARD[l] ?? 0.4) + (c.cliff[i] ? 0.08 : 0)); liftC[i] = l === 'orogen' ? 1 : 0; }
  let lo = Infinity, hi = -Infinity; for (let i = 0; i < W * H; i++) if (!c.sea[i]) { lo = Math.min(lo, c.height[i]!); hi = Math.max(hi, c.height[i]!); } const base = Math.min(lo, c.seaLevel);
  const height = new Float32Array(N), sea = new Uint8Array(N), hard = new Float32Array(N), upl = new Uint8Array(N), rainA = new Float32Array(N);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const X = x0 + (i + 0.5) / S, Y = y0 + (j + 0.5) / S, k = j * n + i, isSea = at(c.sea, X, Y) > 0.5, hd = at(hardC, X, Y), lift = near(liftC, X, Y);
    // octaves from one coarse tile down to about three fine tiles, each half the height of the last; ridged on hard rock
    let sum = 0, a = 1, f = 0.9; const ridge = 0.3 + 0.7 * hd; for (let q = 0; q < 8 && f <= S / 3; q++) { const nn = vn(X * f, Y * f, seed + q * 101), r = 1 - Math.abs(2 * nn - 1); sum += a * ((1 - ridge) * (nn - 0.5) * 2 + ridge * (r - 0.5) * 2); a *= 0.52; f *= 2.1; }
    const amp = (0.012 + 0.04 * hd + 0.05 * lift) * (isSea ? 0.25 : 1), h0 = at(c.height, X, Y) + amp * sum * 0.9;
    sea[k] = isSea ? 1 : 0; height[k] = isSea ? Math.min(h0, c.seaLevel - 0.003) : Math.max(h0, c.seaLevel + 0.003); hard[k] = hd; upl[k] = lift; rainA[k] = Math.min(1, 0.3 + at(c.rain, X, Y));
  }
  const eroded = erode({ n, height, sea, hardness: hard, uplift: upl, rain: rainA, scale: Math.sqrt(S), steps: o.steps ?? 48 });
  const dr = drain(height, sea, n), river = new Uint8Array(N), cover = new Uint8Array(N), water = new Float32Array(N).fill(NaN);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * n + i, X = x0 + (i + 0.5) / S, Y = y0 + (j + 0.5) / S, coarseRiver = near(c.river, X, Y) === 1;
    river[k] = !sea[k] && dr.acc[k]! >= (coarseRiver ? 0.0012 : 0.006) * N ? 1 : 0;
  }
  carveRivers(height, river, sea, dr.acc, water, n, c.seaLevel, ZVH);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * n + i, X = x0 + (i + 0.5) / S, Y = y0 + (j + 0.5) / S;
    const alt = sea[k] ? 0 : Math.max(0, Math.min(1, (height[k]! - base) / Math.max(1e-6, hi - base))), alt0 = Math.max(0, Math.min(1, (at(c.height, X, Y) - base) / Math.max(1e-6, hi - base)));
    const temp = Math.max(0, Math.min(1, at(c.temp, X, Y) - CLIM.LAPSE * (alt - alt0))), rain = at(c.rain, X, Y), aridity = sea[k] ? 1 : Math.min(2, rain / (0.15 + 0.85 * temp));
    const wx = X + 0.9 * (vn(X * 2.3, Y * 2.3, seed + 31) - 0.5) + 0.35 * (vn(X * 7.1, Y * 7.1, seed + 37) - 0.5), wy = Y + 0.9 * (vn(X * 2.3 + 17, Y * 2.3 + 5, seed + 33) - 0.5) + 0.35 * (vn(X * 7.1 + 3, Y * 7.1 + 9, seed + 39) - 0.5);
    const layer = c.layers[near(c.strata, wx, wy)] ?? 'soil', collects = river[k] === 1 || (dr.filled[k]! - height[k]! > 0.004), salt = 0.2 * (1 - rain) * (1 - height[k]!);
    cover[k] = BIOMES.indexOf(biomeOf(temp, rain, aridity, alt, { layer: river[k] ? 'gravel' : layer, salt, collects }, !!sea[k]));
  }
  void EROS;
  return { n, span, S, x0, y0, seaLevel: c.seaLevel, height, sea, river, cliff: eroded.cliff, cover, covers: BIOMES, water };
}
