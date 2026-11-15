/**
 * Tony's packed tessellation (2026-11): the opening's polyhedral cells as one contiguous ArrayBuffer
 * (20 bytes/cell, Structure-of-Arrays) plus a 16-row archetype LUT, a zero-allocation isometric frustum
 * renderer, and an O(1) bucket query that hands the ground's physical cues to biology.
 * The buffer is packed FROM `geometryOf` (one ground, never a second world), so the columns the opening
 * draws are the same cells the terrain, water cycle and lineages later stand on. Pure, deterministic, never saved.
 * Colours are not stored: the renderer reads them from the four-ink CSS tokens at draw time.
 */
import type { PlanetaryAffordanceVector } from './planetary-affordance';
import { geometryOf, packGeometry, type WorldTessellationBuffer } from './polyhedral-substrate';
import type { Pt } from './unified-substrate';

export type CellDomain = 'mineral' | 'solvent' | 'biogenic';
export interface PackedWorld extends WorldTessellationBuffer {
  /** Per-cell circumradius proxy (Uint8, quarter units) for reconstructing caps from centroids. */
  radius: Uint8Array;
  /** Spatial bucket index: `bucketStart[b]..bucketStart[b+1]` into `bucketCells`, grid of `dim`×`dim` over [-R, R]. */
  dim: number; R: number; bucketStart: Uint32Array; bucketCells: Uint16Array;
}
export const unpackDomain = (f: number): CellDomain => { const d = f & 3; return d === 1 ? 'solvent' : d === 2 ? 'biogenic' : 'mineral'; };
export const unpackCoordination = (f: number) => (f >> 2) & 15;
export const unpackFracture = (f: number) => (f >> 6) & 3;

const cache = new Map<string, PackedWorld>();
/** One packed buffer per world seed + IAS: built in a single pass over the cached geometry. */
export function packedWorldOf(seed: number, pav: PlanetaryAffordanceVector | undefined, R = 90): PackedWorld {
  const key = `${seed}:${pav?.mineralPrecipitation}:${pav?.fluidMedium}:${pav?.fluidDensity}:${R}`, hit = cache.get(key); if (hit) return hit;
  const g = geometryOf(seed, pav, R), b = packGeometry(g), n = b.count;
  const radius = new Uint8Array(n);
  g.cells.forEach((c, i) => { let m = 0; for (const p of c.poly) m = Math.max(m, Math.hypot(p.x - c.c.x, p.y - c.c.y)); radius[i] = Math.min(255, Math.round(m * 4)); });
  const dim = 16, cnt = new Uint32Array(dim * dim + 1), slot = (x: number, y: number) => { const gx = Math.max(0, Math.min(dim - 1, Math.floor((x + R) / (2 * R) * dim))), gy = Math.max(0, Math.min(dim - 1, Math.floor((y + R) / (2 * R) * dim))); return gy * dim + gx; };
  for (let i = 0; i < n; i++) cnt[slot(b.positions[i * 3]!, b.positions[i * 3 + 1]!) + 1]!++;
  for (let k = 1; k <= dim * dim; k++) cnt[k]! += cnt[k - 1]!;
  const bucketStart = cnt.slice(), fill = cnt.slice(0, dim * dim), bucketCells = new Uint16Array(n);
  for (let i = 0; i < n; i++) { const s = slot(b.positions[i * 3]!, b.positions[i * 3 + 1]!); bucketCells[fill[s]!++] = i; }
  const out: PackedWorld = { ...b, radius, dim, R, bucketStart, bucketCells };
  cache.set(key, out); return out;
}

/** Nearest cell to (x, y): searches the 3×3 buckets around the point, no allocation. */
export function nearestCell(w: PackedWorld, x: number, y: number): number {
  const { dim, R } = w, gx = Math.max(0, Math.min(dim - 1, Math.floor((x + R) / (2 * R) * dim))), gy = Math.max(0, Math.min(dim - 1, Math.floor((y + R) / (2 * R) * dim)));
  let best = -1, bd = Infinity;
  for (let ring = 1; ring <= dim && best < 0; ring++)
    for (let yy = Math.max(0, gy - ring); yy <= Math.min(dim - 1, gy + ring); yy++) for (let xx = Math.max(0, gx - ring); xx <= Math.min(dim - 1, gx + ring); xx++) {
      const s = yy * dim + xx; for (let k = w.bucketStart[s]!; k < w.bucketStart[s + 1]!; k++) { const i = w.bucketCells[k]!, d = (w.positions[i * 3]! - x) ** 2 + (w.positions[i * 3 + 1]! - y) ** 2; if (d < bd) { bd = d; best = i; } } }
  return Math.max(0, best);
}

export interface BiologicalMorphologyCues {
  domain: CellDomain; coordinationNumber: number; isostaticRigidity: number;
  /** High: storage/compact bodies; low: vascular/filamentous. */ sphericity: number;
  murrayExponent: number; confluenceAngleDeg: number;
  /** 0 crystalline; >0 helical/pentagonal growth allowed. */ chiralTwist: number;
  hasCleavageFracture: boolean;
}
/** The ground's physical constraints at a point, read straight from the packed bytes. */
export function queryCellCuesForBiology(w: PackedWorld, x: number, y: number): BiologicalMorphologyCues {
  const i = nearestCell(w, x, y), f = w.packedFlags[i]!, row = w.archetypeId[i]! * 3;
  return { domain: unpackDomain(f), coordinationNumber: unpackCoordination(f), isostaticRigidity: w.lut[row + 2]!, sphericity: w.sphericity[i]! / 255,
    murrayExponent: w.lut[row]!, confluenceAngleDeg: w.lut[row + 1]!, chiralTwist: w.chiralTwist[i]! / 255, hasCleavageFracture: unpackFracture(f) > 0 };
}

/** Visual body warp from ground cues (posit, illustration only; never anatomy): compact vs. drawn-out, sheared by twist, angular when rigid. */
export function cueWarp(c: BiologicalMorphologyCues) {
  const sx = 0.85 + c.sphericity * 0.3, sy = 1.15 - c.sphericity * 0.3, shear = c.chiralTwist * 0.35;
  return { sx, sy, shear, vascularScale: 3 / Math.max(2, c.murrayExponent), stroke: 0.25 + c.isostaticRigidity * 0.3 + (c.hasCleavageFracture ? 0.15 : 0), angle: c.confluenceAngleDeg };
}

// ---------------- zero-allocation isometric frustum renderer ----------------
const MAX_VISIBLE = 2048, vis = new Uint16Array(MAX_VISIBLE), depth = new Float32Array(MAX_VISIBLE), capX = new Float32Array(64), capY = new Float32Array(64);
export interface Inks { mineral: string; solvent: string; biogenic: string; edge: string }
/**
 * Draw the packed cells as lit prisms. `proj` is the SVG's own projection (so canvas and SVG agree), `vb` the SVG viewBox,
 * `lift` the height factor, `grow` the opening phase (0 flat, 1 full relief). Scratch arrays are module-level: no per-frame garbage.
 */
export function renderIsometricFrustum(ctx: CanvasRenderingContext2D, w: PackedWorld, proj: (x: number, y: number, z?: number) => { sx: number; sy: number }, vb: [number, number, number, number], inks: Inks, grow = 1, lift = 1.6, live?: { xy: Float32Array; h: Float32Array; polys?: (Pt[] | undefined)[] }) {
  const { width, height } = ctx.canvas, kx = width / vb[2], ky = height / vb[3];
  ctx.clearRect(0, 0, width, height);
  let n = 0;
  for (let i = 0; i < w.count && n < MAX_VISIBLE; i++) {
    const x = live ? live.xy[i * 2]! : w.positions[i * 3]!, y = live ? live.xy[i * 2 + 1]! : w.positions[i * 3 + 1]!, p = proj(x, y), r = w.radius[i]! / 4;
    if (p.sx < vb[0] - r * 2 || p.sx > vb[0] + vb[2] + r * 2 || p.sy < vb[1] - r * 2 || p.sy > vb[1] + vb[3] + r * 4) continue;
    vis[n] = i; depth[n] = x + y; n++;
  }
  for (let a = 1; a < n; a++) { const ki = vis[a]!, kd = depth[a]!; let b = a - 1; while (b >= 0 && depth[b]! > kd) { vis[b + 1] = vis[b]!; depth[b + 1] = depth[b]!; b--; } vis[b + 1] = ki; depth[b + 1] = kd; }
  ctx.lineWidth = 0.6; ctx.strokeStyle = inks.edge;
  for (let v = 0; v < n; v++) {
    const i = vis[v]!, x = live ? live.xy[i * 2]! : w.positions[i * 3]!, y = live ? live.xy[i * 2 + 1]! : w.positions[i * 3 + 1]!, f = w.packedFlags[i]!, d = f & 3;
    const h = live ? live.h[i]! : (w.elevation[i]! / 65535) * 10 * grow * lift, r = w.radius[i]! / 4 * 0.92, twist = (w.chiralTwist[i]! / 255) * 0.45;
    const poly = live?.polys?.[i];
    const sides = poly ? Math.min(64,poly.length) : d === 2 ? 5 : d === 1 ? Math.max(4, Math.min(7, unpackCoordination(f))) : 6;
    if(sides < 3) continue;
    for (let s = 0; s < sides; s++) { const t = s / sides * Math.PI * 2 + twist, vertex=poly?.[s], p = proj(vertex?.x ?? x + Math.cos(t) * r, vertex?.y ?? y + Math.sin(t) * r, h); capX[s] = (p.sx - vb[0]) * kx; capY[s] = (p.sy - vb[1]) * ky; }
    const base = d === 0 ? inks.mineral : d === 1 ? inks.solvent : inks.biogenic, drop = proj(x, y, 0).sy - proj(x, y, h).sy;
    ctx.fillStyle = base;
    for (let s = 0; s < sides; s++) {
      const m = (s + 0.5) / sides * Math.PI * 2 + twist, nx = Math.cos(m), ny = Math.sin(m); if (nx + ny <= -0.15) continue;
      const e = (s + 1) % sides; ctx.globalAlpha = 0.035 + 0.07 * Math.max(0, nx * -0.6 + ny * 0.8);
      ctx.beginPath(); ctx.moveTo(capX[s]!, capY[s]!); ctx.lineTo(capX[e]!, capY[e]!); ctx.lineTo(capX[e]!, capY[e]! + drop * ky); ctx.lineTo(capX[s]!, capY[s]! + drop * ky); ctx.closePath(); ctx.fill();
    }
    ctx.globalAlpha = live ? 0 : 0.9; ctx.beginPath(); ctx.moveTo(capX[0]!, capY[0]!); for (let s = 1; s < sides; s++) ctx.lineTo(capX[s]!, capY[s]!); ctx.closePath(); if (!live) ctx.fill();
    ctx.globalAlpha = live ? .08 : d === 0 && unpackFracture(f) ? 0.55 : 0.3; ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** Cues for each lineage at the cell it is placed on (placement shared with the world canvas). */
const lineageCache = new Map<string, Map<string, BiologicalMorphologyCues>>();
export function lineageCues(seed: number, pav: PlanetaryAffordanceVector | undefined, places: Iterable<[string, Pt]>, key: string): Map<string, BiologicalMorphologyCues> {
  const k = `${seed}:${key}`, hit = lineageCache.get(k); if (hit) return hit;
  const w = packedWorldOf(seed, pav), out = new Map<string, BiologicalMorphologyCues>();
  for (const [id, p] of places) out.set(id, queryCellCuesForBiology(w, p.x, p.y));
  lineageCache.set(k, out); return out;
}
