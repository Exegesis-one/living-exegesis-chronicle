/**
 * 3D polyhedral substrate (Tony, 2026-11): the opening's tiles become columns of a 3D tessellation whose
 * connection architecture is read from the IAS, and whose graph metrics are the cues the world behaves by.
 *   mineral  - periodic lattice seeds, uniform degree k, rigid (Maxwell: E >= 3V-6), relief by cleavage terraces.
 *   water    - tetrahedral-jittered seeds (k ~ 3.5-4 after rewiring), a steepest-descent DAG with flow accumulation
 *              (Horton-Strahler; Hack 1957 L ~ A^0.57), confluences flatten toward 90 deg as viscosity rises.
 *   biology  - Fibonacci seeds (5-fold/chiral allowed), Murray (1926) branching r_p^g = sum r_d^g with
 *              g = (3n+1)/n for power-law rheology index n (Revellin et al. 2009 generalisation).
 * Geometry is computed ONCE per world and cached; phase t only re-reads states and heights, so a frame costs
 * a lookup, not a Voronoi. Heights, n-values and thresholds are our own posits, not measured values.
 * Pure, deterministic from seed + IAS, never saved.
 */
import { hash } from './library';
import type { PlanetaryAffordanceVector } from './planetary-affordance';
import { areaOf, centroid, fibonacciSeeds, latticeSeeds, perimeterOf, voronoi, type Pt, type TileState, evaluateTransition } from './unified-substrate';

export type Kind = 'mineral' | 'water' | 'bio';
export interface Cell { id: number; c: Pt; poly: Pt[]; kind: Kind; k: number; base: number; down: number; acc: number; sv: number; vents: number }
export interface Geometry { cells: Cell[]; regime: Kind; rheology: number; murray: number; confluence: number; rigid: boolean }
const u = (s: string) => (hash(s) >>> 0) / 4294967296;

/** Rheology index n of the world's solvent (posit): <1 shear-thinning/viscous, 1 Newtonian water, >1 thin vapour. */
export function rheologyOf(pav?: PlanetaryAffordanceVector): number {
  return pav?.fluidMedium === 'viscous-hydrocarbon' ? 0.6 : pav?.fluidMedium === 'ammoniacal' ? 0.9 : pav?.fluidMedium === 'vapor-sparse' ? 1.3 : 1;
}
/** Murray exponent g = (3n+1)/n: 3 for Newtonian water, larger (blunter trunks, fewer branches) for viscous solvents. */
// Tony's (3n+1)/n, rescaled by 3/4 so Newtonian water gives Murray's own 3 (posit; Revellin 2009 finds 3 holds for laminar power-law flow).
export const murrayExponent = (n: number) => 0.75 * (3 * n + 1) / n;
/** Tributary confluence angle: ~72 deg for water, widening toward 90 deg in viscous media (posit, linear in 1/n). */
export const confluenceAngle = (n: number) => Math.min(90, 72 + 18 * Math.max(0, 1 / n - 1) / (1 / 0.6 - 1));

const cache = new Map<string, Geometry>();
export function geometryOf(seed: number, pav: PlanetaryAffordanceVector | undefined, R = 90, n = 110): Geometry {
  const key = `${seed}:${pav?.mineralPrecipitation}:${pav?.fluidMedium}:${pav?.fluidDensity}:${R}:${n}`, hit = cache.get(key); if (hit) return hit;
  const salt = `poly:${seed}`, rh = rheologyOf(pav), m = pav?.mineralPrecipitation;
  const regime: Kind = m === 'silica-heavy' || m === 'evaporite-brine' ? 'mineral' : pav?.fluidDensity === 'thin-gaseous' ? 'bio' : 'water';
  const c = R / Math.sqrt(n);
  // Three populations share one tessellation so their seams meet: a mineral lattice core, a wet tetrahedral ring, biological spirals at vents.
  const lattice = latticeSeeds(R * 0.55, c * 1.7, m !== 'evaporite-brine', salt);
  const wet = fibonacciSeeds(Math.round(n * 0.6), c, 2.39996323 * 0.97, `${salt}:w`, 0.9).filter(p => Math.hypot(p.x, p.y) > R * 0.55);
  const vent = { x: (u(`${salt}:vx`) - .5) * R * .8, y: (u(`${salt}:vy`) - .5) * R * .8 };
  const bio = fibonacciSeeds(18, c * 0.45, 2.39996323, `${salt}:b`, 0.2).map(p => ({ x: p.x + vent.x, y: p.y + vent.y }));
  const near = (p: Pt, set: Pt[]) => set.some(q => Math.hypot(q.x - p.x, q.y - p.y) < c * 0.7);
  const seeds: { p: Pt; kind: Kind }[] = [...bio.map(p => ({ p, kind: 'bio' as Kind })),
    ...lattice.filter(p => !near(p, bio)).map(p => ({ p, kind: 'mineral' as Kind })), ...wet.filter(p => !near(p, bio)).map(p => ({ p, kind: 'water' as Kind }))];
  const bound = Array.from({ length: 20 }, (_, k) => ({ x: Math.cos(k * Math.PI / 10) * R * 1.05, y: Math.sin(k * Math.PI / 10) * R * 1.05 }));
  const polys = voronoi(seeds.map(s => s.p), bound);
  const cells: Cell[] = polys.map((poly, id) => {
    const s = seeds[id]!, r = Math.hypot(s.p.x, s.p.y) / R, k = poly.filter((a, i) => { const b = poly[(i + 1) % poly.length]!; return Math.hypot(b.x - a.x, b.y - a.y) > c * 0.12; }).length;
    // Mineral relief steps in cleavage terraces; wet ground slopes outward; living cells are domed and soft.
    const base = s.kind === 'mineral' ? Math.round((1 - r) * 4 + u(`${salt}:t${id}`)) * 2.2 : s.kind === 'water' ? (1 - r) * 5 + u(`${salt}:h${id}`) * 1.5 : 4 + u(`${salt}:d${id}`) * 2;
    const area = areaOf(poly);
    return { id, c: centroid(poly), poly, kind: s.kind, k, base, down: -1, acc: 1, sv: perimeterOf(poly) / Math.sqrt(Math.max(area, 1e-4)), vents: Math.exp(-Math.hypot(s.p.x - vent.x, s.p.y - vent.y) / R * 2.2) };
  });
  // Adjacency by shared vertices, then a steepest-descent DAG over the wet and living cells (minerals are impermeable).
  const keyOf = (p: Pt) => `${Math.round(p.x * 4)},${Math.round(p.y * 4)}`, byVert = new Map<string, number[]>();
  cells.forEach(cl => cl.poly.forEach(p => { const kk = keyOf(p); const a = byVert.get(kk) ?? []; a.push(cl.id); byVert.set(kk, a); }));
  const adj = cells.map(cl => new Set<number>(cl.poly.flatMap(p => byVert.get(keyOf(p)) ?? []).filter(j => j !== cl.id)));
  cells.forEach(cl => { if (cl.kind === 'mineral') return; let best = -1, h = cl.base;
    adj[cl.id]!.forEach(j => { const o = cells[j]!; if (o.kind !== 'mineral' && o.base < h) { h = o.base; best = j; } }); cl.down = best; });
  [...cells].sort((a, b) => b.base - a.base).forEach(cl => { if (cl.down >= 0) cells[cl.down]!.acc += cl.acc; });
  const g: Geometry = { cells, regime, rheology: rh, murray: murrayExponent(rh), confluence: confluenceAngle(rh), rigid: regime === 'mineral' };
  cache.set(key, g); return g;
}

/** Compact per-phase reading: one byte of state and one height per cell, in typed arrays (no per-frame objects). */
export interface Phase { state: Uint8Array; height: Float32Array }
const phaseCache = new WeakMap<Geometry, Map<number, Phase>>();
export function phaseOf(g: Geometry, t: number, energy = 1): Phase {
  const q = Math.round(Math.max(0, Math.min(1, t)) * 24), cacheKey = q + Math.round(energy * 1000) * 32, m = phaseCache.get(g) ?? new Map<number, Phase>(); phaseCache.set(g, m);
  const hit = m.get(cacheKey); if (hit) return hit;
  const tt = q / 24, state = new Uint8Array(g.cells.length), height = new Float32Array(g.cells.length);
  g.cells.forEach((cl, i) => {
    let s: TileState = 0; const flux = Math.min(1, energy * (0.35 + cl.vents) * (cl.kind === 'bio' ? 1.3 : cl.kind === 'water' ? 0.8 : 0.3));
    if (cl.kind !== 'mineral') for (let b = 0; b <= q; b++) s = evaluateTransition(areaOf(cl.poly) * (s > 0 ? 1 + b / 15 : 1), cl.sv * 3, flux, s, b / 24);
    state[i] = s;
    // Water erodes what it carries (stream power ~ A^0.5); minerals rise as the crust thickens; living cells swell with turgor.
    height[i] = cl.kind === 'mineral' ? cl.base * (0.4 + 0.6 * tt) : cl.kind === 'water' ? Math.max(0.3, cl.base - Math.sqrt(cl.acc) * 0.6 * tt) : cl.base * (0.5 + 0.4 * tt) + s * 0.6;
  });
  const ph = { state, height }; m.set(cacheKey, ph); return ph;
}

/** Murray branch inside a living cell: trunk splits into two daughters with r_d = r_p * 2^(-1/g). Returns segments [x1,y1,x2,y2,r]. */
export function murrayTree(c: Pt, reach: number, g: number, depth = 3, a = -Math.PI / 2, r = 1): number[][] {
  if (depth === 0 || reach < 0.4) return [];
  const x2 = c.x + Math.cos(a) * reach, y2 = c.y + Math.sin(a) * reach, rd = r * Math.pow(2, -1 / g), spread = 0.45 + (g - 3) * 0.05;
  return [[c.x, c.y, x2, y2, r], ...murrayTree({ x: x2, y: y2 }, reach * 0.62, g, depth - 1, a - spread, rd), ...murrayTree({ x: x2, y: y2 }, reach * 0.62, g, depth - 1, a + spread, rd)];
}

/** Behavioural cues read off the graph: what the later world should do with this ground. */
export function cuesOf(g: Geometry) {
  const by = (k: Kind) => g.cells.filter(c => c.kind === k), mean = (a: number[]) => a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0;
  const deg = (k: Kind) => by(k).map(c => c.k), sd = (a: number[]) => { const m = mean(a); return Math.sqrt(mean(a.map(x => (x - m) ** 2))); };
  const outlets = by('water').filter(c => c.down < 0).map(c => c.acc).sort((a, b) => b - a);
  return { mineralDegree: mean(deg('mineral')), mineralDegreeSpread: sd(deg('mineral')), waterDegree: mean(deg('water')), bioDegreeSpread: sd(deg('bio')),
    largestBasin: outlets[0] ?? 0, murray: g.murray, confluence: g.confluence };
}

/** Tony's packed layout: 20 bytes per cell in contiguous typed arrays plus a 16-entry archetype LUT, for saving or worker transfer. */
export interface WorldTessellationBuffer { count: number; positions: Float32Array; elevation: Uint16Array; sphericity: Uint8Array; chiralTwist: Uint8Array; downstreamIdx: Uint16Array; archetypeId: Uint8Array; packedFlags: Uint8Array; lut: Float32Array }
const DOMAIN: Record<Kind, number> = { mineral: 0, water: 1, bio: 2 };
export function packGeometry(g: Geometry): WorldTessellationBuffer {
  const n = g.cells.length, maxH = Math.max(1e-6, ...g.cells.map(c => c.base));
  const b: WorldTessellationBuffer = { count: n, positions: new Float32Array(n * 3), elevation: new Uint16Array(n), sphericity: new Uint8Array(n), chiralTwist: new Uint8Array(n),
    downstreamIdx: new Uint16Array(n), archetypeId: new Uint8Array(n), packedFlags: new Uint8Array(n), lut: new Float32Array(16 * 3) };
  // LUT rows: [murray exponent, confluence deg, rigidity]; row = domain*4 + rheology band.
  const band = Math.min(3, Math.round(g.rheology * 2) - 1);
  for (let d = 0; d < 3; d++) for (let r = 0; r < 4; r++) { const nn = (r + 1) / 2, row = (d * 4 + r) * 3; b.lut[row] = murrayExponent(nn); b.lut[row + 1] = confluenceAngle(nn); b.lut[row + 2] = d === 0 ? 1 : d === 1 ? 0 : 0.4; }
  g.cells.forEach((c, i) => { b.positions[i * 3] = c.c.x; b.positions[i * 3 + 1] = c.c.y; b.positions[i * 3 + 2] = c.base;
    b.elevation[i] = Math.round(c.base / maxH * 65535);
    // Isoperimetric quotient 4piA/P^2 = 4pi/sv^2 (2D stand-in for 3D sphericity).
    b.sphericity[i] = Math.round(Math.min(1, 4 * Math.PI / (c.sv * c.sv)) * 255);
    b.chiralTwist[i] = c.kind === 'bio' ? 1 + (c.id * 137) % 255 : 0;
    b.downstreamIdx[i] = c.down < 0 ? 65535 : c.down;
    b.archetypeId[i] = DOMAIN[c.kind] * 4 + Math.max(0, band);
    b.packedFlags[i] = DOMAIN[c.kind] | (Math.min(15, c.k) << 2) | ((c.acc > 4 ? 1 : 0) << 6); });
  return b;
}
export const domainOf = (b: WorldTessellationBuffer, i: number) => b.packedFlags[i]! & 3;
export const degreeOf = (b: WorldTessellationBuffer, i: number) => (b.packedFlags[i]! >> 2) & 15;
