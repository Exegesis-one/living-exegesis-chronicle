/**
 * One substrate for mineral, water and life (Tony's unified rule, 2026-11).
 * Fibonacci seeds (r = c*sqrt(n), theta = n*alpha) are cut into Voronoi tiles; an ambient
 * negative-space field (distance to vents x the world's energy) is the clock. One transition rule per tile:
 *   0 mineral pore -> 1 LUCA (boundary closes) -> 2 LECA (host nests sub-tiles) -> 3 tissue (Lewis-law sheet).
 * Pure and deterministic from the world seed and its IAS; never saved, never random at runtime.
 * Thresholds are our own posits (the 0.65 / 2.5 / 1.15 figures are from Tony's sketch), not research values.
 */
import { hash } from './library';
import type { PlanetaryAffordanceVector } from './planetary-affordance';

export type Pt = { x: number; y: number };
export type TileState = 0 | 1 | 2 | 3;
export interface Tile { id: number; seed: Pt; poly: Pt[]; area: number; perimeter: number; flux: number; state: TileState; nested: Pt[][] }
export interface Substrate { alpha: number; regime: 'crystal' | 'fracture' | 'convection' | 'organic'; tiles: Tile[]; vents: Pt[] }

const u = (s: string) => (hash(s) >>> 0) / 4294967296;

/** Divergence angle from the IAS: crystals allow only 2-,3-,4-,6-fold order; living packing takes the golden angle. */
export function divergenceOf(pav?: PlanetaryAffordanceVector): { alpha: number; regime: Substrate['regime'] } {
  const m = pav?.mineralPrecipitation, f = pav?.fluidMedium;
  if (m === 'silica-heavy') return { alpha: (2 * Math.PI) / 3, regime: 'crystal' };
  if (m === 'evaporite-brine') return { alpha: Math.PI / 2 + 0.03, regime: 'fracture' };
  if (f === 'aqueous-rapid' || m === 'ferrous-alkaline') return { alpha: 2.39996323 * 0.997, regime: 'convection' };
  return { alpha: 2.39996323, regime: 'organic' };
}

export function fibonacciSeeds(n: number, c: number, alpha: number, salt: string, jitter = 0.35): Pt[] {
  return Array.from({ length: n }, (_, i) => { const r = c * Math.sqrt(i + 0.5), a = i * alpha;
    const j = jitter * c; return { x: r * Math.cos(a) + (u(`${salt}:jx${i}`) - 0.5) * j, y: r * Math.sin(a) + (u(`${salt}:jy${i}`) - 0.5) * j }; });
}

/** Crystallographic restriction: a periodic lattice (hexagonal at 120 deg, or 90 deg sequential cracking) inside radius R, faintly jittered. */
export function latticeSeeds(R: number, step: number, hex: boolean, salt: string): Pt[] {
  const out: Pt[] = [], dy = hex ? step * Math.sqrt(3) / 2 : step;
  for (let j = -Math.ceil(R / dy); j <= Math.ceil(R / dy); j++) for (let i = -Math.ceil(R / step); i <= Math.ceil(R / step); i++) {
    const x = i * step + (hex && j % 2 ? step / 2 : 0), y = j * dy; if (Math.hypot(x, y) > R) continue;
    out.push({ x: x + (u(`${salt}:lx${i}:${j}`) - 0.5) * step * 0.12, y: y + (u(`${salt}:ly${i}:${j}`) - 0.5) * step * 0.12 }); }
  return out;
}

/** Voronoi cell of seed i by half-plane clipping a bounding polygon (O(n^2); n stays in the low hundreds). */
export function voronoi(seeds: Pt[], bound: Pt[]): Pt[][] {
  return seeds.map((p, i) => { let poly = bound;
    for (let j = 0; j < seeds.length && poly.length; j++) { if (j === i) continue; const q = seeds[j]!;
      const mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2, nx = q.x - p.x, ny = q.y - p.y;
      const side = (v: Pt) => (v.x - mx) * nx + (v.y - my) * ny; const out: Pt[] = [];
      for (let k = 0; k < poly.length; k++) { const a = poly[k]!, b = poly[(k + 1) % poly.length]!, sa = side(a), sb = side(b);
        if (sa <= 0) out.push(a);
        if ((sa <= 0) !== (sb <= 0)) { const t = sa / (sa - sb); out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }); } }
      poly = out; }
    return poly; });
}
export const areaOf = (p: Pt[]) => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]!; return s + a.x * b.y - b.x * a.y; }, 0)) / 2;
export const perimeterOf = (p: Pt[]) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]!; return s + Math.hypot(b.x - a.x, b.y - a.y); }, 0);
export const centroid = (p: Pt[]) => { const n = Math.max(1, p.length); return { x: p.reduce((s, a) => s + a.x, 0) / n, y: p.reduce((s, a) => s + a.y, 0) / n }; };
export const shrink = (p: Pt[], k: number) => { const c = centroid(p); return p.map(a => ({ x: c.x + (a.x - c.x) * k, y: c.y + (a.y - c.y) * k })); };
export const polyPath = (p: Pt[]) => p.length ? `M ${p.map(a => `${a.x.toFixed(2)} ${a.y.toFixed(2)}`).join(' L ')} Z` : '';

/** Tony's rule; surface-to-volume is scale-free (perimeter / sqrt(area)), so it reads the same at any zoom. */
export function evaluateTransition(area: number, perimeter: number, flux: number, state: TileState, t: number): TileState {
  const sv = perimeter / Math.sqrt(Math.max(area, 1e-4));
  if (state === 0 && flux > 0.65 * (1 - t) && sv > 2.5) return 1;   // boundary closure: LUCA
  if (state === 1 && t > 0.45 && sv * (1 - (t - 0.45)) < 3.7 * 1.15 * 0.8) return 2; // diffusion limit starves the interior: LECA
  if (state === 2 && t > 0.8) return 3;                              // sheets of nested cells: tissue
  return state;
}

/** The substrate at phase t (0 = raw rock and fluid, 1 = living tissue), centred on the origin with radius R. */
export function substrateAt(seed: number, pav: PlanetaryAffordanceVector | undefined, t: number, R = 60, n = 90): Substrate {
  const { alpha, regime } = divergenceOf(pav), salt = `sub:${seed}`;
  const energy = pav?.energyFlux === 'chaotic-flaring' ? 1.25 : pav?.energyFlux === 'low-geothermal' ? 0.75 : 1;
  const c = R / Math.sqrt(n), seeds = regime === 'crystal' || regime === 'fracture' ? latticeSeeds(R, c * 1.8, regime === 'crystal', salt) : fibonacciSeeds(n, c, alpha, salt, regime === 'crystal' ? 0.08 : regime === 'fracture' ? 0.2 : 0.45);
  const vents = [0, 1, 2].map(k => ({ x: (u(`${salt}:v${k}x`) - 0.5) * R * 1.2, y: (u(`${salt}:v${k}y`) - 0.5) * R * 1.2 }));
  const bound = Array.from({ length: 16 }, (_, k) => ({ x: Math.cos(k * Math.PI / 8) * R * 1.1, y: Math.sin(k * Math.PI / 8) * R * 1.1 }));
  const polys = voronoi(seeds, bound);
  const tiles = polys.map((poly, id): Tile => {
    const s = seeds[id]!, d = Math.min(...vents.map(v => Math.hypot(v.x - s.x, v.y - s.y))) / R;
    const flux = Math.min(1, energy * Math.exp(-d * 1.1) * (0.6 + 0.4 * Math.sin(t * 9 + id * 0.7)));
    // Turgor: living tiles swell with t; we iterate the rule over the elapsed beats so state only moves forward.
    let state: TileState = 0; const beats = Math.floor(t * 12);
    for (let b = 0; b <= beats; b++) { const tb = b / 12, grow = state > 0 ? 1 + tb * 1.6 : 1;
      state = evaluateTransition(areaOf(poly) * grow, perimeterOf(poly), flux, state, tb); }
    const nested = state >= 2 ? voronoi(fibonacciSeeds(5 + (id % 4), Math.sqrt(areaOf(poly)) * 0.16, 2.39996323, `${salt}:n${id}`, 0.2).map(p => ({ x: p.x + s.x, y: p.y + s.y })), shrink(poly, 0.7)).filter(p => p.length > 2) : [];
    return { id, seed: s, poly, area: areaOf(poly), perimeter: perimeterOf(poly), flux, state, nested };
  });
  return { alpha, regime, tiles, vents };
}

/** Polygonal ground: the same Voronoi rule over any set of settled ground centres (terrain cells). */
export function groundPolygons(cells: { x: number; y: number; r: number }[]): Pt[][] {
  if (!cells.length) return [];
  const xs = cells.map(c => c.x), ys = cells.map(c => c.y), pad = Math.max(...cells.map(c => c.r)) * 1.2;
  const x0 = Math.min(...xs) - pad, x1 = Math.max(...xs) + pad, y0 = Math.min(...ys) - pad, y1 = Math.max(...ys) + pad;
  const polys = voronoi(cells, [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }]);
  // Keep each tile within its own reach so the rim stays ragged, not a rectangle.
  return polys.map((p, i) => { const c = cells[i]!, lim = c.r * 1.6; return p.map(a => { const dx = a.x - c.x, dy = a.y - c.y, d = Math.hypot(dx, dy); return d > lim ? { x: c.x + dx / d * lim, y: c.y + dy / d * lim } : a; }); });
}
