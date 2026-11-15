import type { PlanetaryAffordanceVector } from './planetary-affordance';
import { withSubstrate, type Terrain, type TerrainCell } from './world-canvas';
import { hash } from './library';
import { replayWaterCycle } from './terrain-water-cycle';

/**
 * Geology and hydrology of the settled ground, derived from the world's own affordance vector (nothing assigned):
 *  - the cluster the divisions settled into is the first single landmass (every cell joined);
 *  - how hard the world's energy drives its interior sets the regime: strong drivers break the crust into plates that drift apart
 *    (ranges where they converge, rifts and new sea floor where they part, volcanoes at the hardest collisions); a weak driver leaves a
 *    stagnant lid, with hotspot plumes pushing up domes and volcanoes and no drift;
 *  - the solvent sets how much of the surface stands under liquid and how far its rivers run.
 * Engine posits (stated, not calibrated): the vigor of each energy driver, plate count 3–6, drift of up to half the radius, the sea fractions below.
 */
export type Regime = 'plates' | 'stagnant-lid';
export interface GeoPlan {
  regime: Regime; vigor: number; plates: { vx: number; vy: number }[]; plate: number[]; ox: number[]; oy: number[];
  seaFraction: number; riverKeep: number; pairs: { a: number; b: number; nx: number; ny: number }[]; plumes: number[];
  /** Discrete arc volcanoes on the overriding (higher) side of the hardest collisions, spaced apart; never a whole seam. */
  arcs: number[];
  pav?: PlanetaryAffordanceVector;
}
const VIGOR: Record<PlanetaryAffordanceVector['energyFlux'], number> = { 'high-periodic': 1, 'steady-thermal': 0.8, 'chaotic-flaring': 0.55, 'low-geothermal': 0.3 };
const SEA: Record<PlanetaryAffordanceVector['fluidMedium'], number> = { 'aqueous-rapid': 0.38, 'viscous-hydrocarbon': 0.18, ammoniacal: 0.28, 'vapor-sparse': 0.03 };
const KEEP: Record<PlanetaryAffordanceVector['fluidMedium'], number> = { 'aqueous-rapid': 0.9, 'viscous-hydrocarbon': 0.45, ammoniacal: 0.7, 'vapor-sparse': 0.25 };
const DEPTH: Record<PlanetaryAffordanceVector['fluidDensity'], number> = { 'thin-gaseous': -0.03, 'dense-supercritical': 0, 'shallow-marine': 0.04, 'deep-abyssal': 0.08 };

export function planGeology(base: Terrain, pav: PlanetaryAffordanceVector | undefined, seed: number): GeoPlan {
  const vigor = pav ? VIGOR[pav.energyFlux] : 0.7, regime: Regime = vigor < 0.4 ? 'stagnant-lid' : 'plates';
  const n = base.cells.length, k = regime === 'plates' ? Math.min(n, 3 + Math.floor(vigor * 3)) : 1;
  // Plate seeds by farthest-point sampling from a seeded first cell, so plates are spread across the landmass.
  const seeds: number[] = n ? [hash(`${seed}:geo:first`) % n] : [];
  while (seeds.length < k) { let best = -1, far = -1; for (const c of base.cells) { const d = Math.min(...seeds.map(s => Math.hypot(c.x - base.cells[s]!.x, c.y - base.cells[s]!.y))); if (d > far) { far = d; best = c.id; } } seeds.push(best); }
  const plate = base.cells.map(c => { let bi = 0, bd = Infinity; seeds.forEach((s, i) => { const d = Math.hypot(c.x - base.cells[s]!.x, c.y - base.cells[s]!.y); if (d < bd) { bd = d; bi = i; } }); return bi; });
  const raw = seeds.map((_, i) => { const a = (hash(`${seed}:geo:plate:${i}`) % 6283) / 1000; return { vx: Math.cos(a), vy: Math.sin(a) }; });
  const mx = raw.reduce((a, p) => a + p.vx, 0) / Math.max(1, raw.length), my = raw.reduce((a, p) => a + p.vy, 0) / Math.max(1, raw.length);
  const plates = regime === 'plates' ? raw.map(p => ({ vx: p.vx - mx, vy: p.vy - my })) : raw.map(() => ({ vx: 0, vy: 0 }));
  const pairs: GeoPlan['pairs'] = [];
  for (const a of base.cells) for (const b of a.near) if (a.id < b && plate[a.id] !== plate[b]) { const c = base.cells[b]!, d = Math.hypot(c.x - a.x, c.y - a.y) || 1; pairs.push({ a: a.id, b, nx: (c.x - a.x) / d, ny: (c.y - a.y) / d }); }
  // Arc volcanism: only fast head-on collisions in vigorous worlds; the overriding (higher) cell erupts, strongest first,
  // with no two arcs within ARC_GAP cell radii and at most ARC_PER_SEAM per plate pair. Engine posits, stated, uncalibrated.
  const ARC_GAP = 6, ARC_PER_SEAM = 3, cand: { c: number; s: number; seam: string }[] = [];
  if (regime === 'plates' && vigor >= 0.8) for (const p of pairs) {
    const va = plates[plate[p.a]!]!, vb = plates[plate[p.b]!]!, rv = (vb.vx - va.vx) * p.nx + (vb.vy - va.vy) * p.ny, s = Math.min(1, Math.abs(rv));
    if (rv < 0 && s > 0.5) { const hi = base.cells[p.a]!.elev >= base.cells[p.b]!.elev ? p.a : p.b; cand.push({ c: hi, s, seam: [plate[p.a], plate[p.b]].sort().join(':') }); }
  }
  cand.sort((x, y) => y.s - x.s || x.c - y.c);
  const arcs: number[] = [], perSeam = new Map<string, number>();
  for (const k of cand) { const c = base.cells[k.c]!; if ((perSeam.get(k.seam) ?? 0) >= ARC_PER_SEAM || arcs.includes(k.c)) continue;
    if (arcs.some(o => Math.hypot(base.cells[o]!.x - c.x, base.cells[o]!.y - c.y) < ARC_GAP * c.r)) continue; arcs.push(k.c); perSeam.set(k.seam, (perSeam.get(k.seam) ?? 0) + 1); }
  const plumes = regime === 'stagnant-lid' ? [0, 1, 2].map(i => hash(`${seed}:geo:plume:${i}`) % Math.max(1, n)) : [];
  return { regime, vigor, plates, plate, ...(pav ? { pav } : {}), ox: base.cells.map(c => c.x), oy: base.cells.map(c => c.y), pairs, plumes, arcs,
    seaFraction: Math.max(0, (pav ? SEA[pav.fluidMedium] + DEPTH[pav.fluidDensity] : 0.3)), riverKeep: pav ? KEEP[pav.fluidMedium] : 0.7 };
}

const terrainCache = new WeakMap<Terrain, WeakMap<GeoPlan, Map<number, Terrain>>>();
/** The ground after a fraction T (0..1) of its geologic history: T = 0 is the one landmass, T = 1 the present. */
export function terrainAt(base: Terrain, plan: GeoPlan, T: number): Terrain {
  T = Math.round(Math.max(0, Math.min(1, T)) * 60) / 60;
  let plans = terrainCache.get(base); if (!plans) { plans = new WeakMap(); terrainCache.set(base, plans); }
  let beats = plans.get(plan); if (!beats) { beats = new Map(); plans.set(plan, beats); }
  const cached = beats.get(T); if (cached) return cached;
  const D = base.radius * 0.5 * plan.vigor * T, lift = new Array<number>(base.cells.length).fill(0), rock: (TerrainCell['rock'])[] = new Array(base.cells.length).fill(undefined);
  const add = (i: number, v: number) => { lift[i] = (lift[i] ?? 0) + v; };
  for (const p of plan.pairs) {
    const va = plan.plates[plan.plate[p.a]!]!, vb = plan.plates[plan.plate[p.b]!]!, rv = (vb.vx - va.vx) * p.nx + (vb.vy - va.vy) * p.ny, s = Math.min(1, Math.abs(rv));
    if (rv < 0) { add(p.a, 0.5 * s * plan.vigor * T); add(p.b, 0.5 * s * plan.vigor * T); const low = base.cells[p.a]!.elev < base.cells[p.b]!.elev ? p.a : p.b; rock[p.a] ??= 'orogen'; rock[p.b] ??= 'orogen'; void low; }
    else { add(p.a, -0.45 * s * T); add(p.b, -0.45 * s * T); if (s > 0.3) { rock[p.a] = 'rift'; rock[p.b] = 'rift'; } }
  }
  if (T > 0.4) for (const c of plan.arcs ?? []) rock[c] = 'volcano';
  for (const c of plan.plumes) { add(c, 0.7 * T); rock[c] = T > 0.3 ? 'volcano' : rock[c]; for (const m of base.cells[c]?.near ?? []) add(m, 0.25 * T); }
  const cells: TerrainCell[] = base.cells.map(c => { const v = plan.plates[plan.plate[c.id]!]!;
    return { ...c, x: plan.ox[c.id]! + v.vx * D, y: plan.oy[c.id]! + v.vy * D, elev: c.elev + (lift[c.id] ?? 0), near: c.poly ? c.near : [], down: -1, acc: 1, sink: false, moist: 0, ...(c.poly ? { poly: c.poly.map(p => ({ x: p.x + v.vx * D, y: p.y + v.vy * D })) } : {}), ox: plan.ox[c.id]!, oy: plan.oy[c.id]!, plate: plan.plate[c.id]!, ...(rock[c.id] ? { rock: rock[c.id]! } : {}) }; });
  for (const a of cells) for (const b of cells) if (!a.poly && a.id < b.id && Math.hypot(a.x - b.x, a.y - b.y) < (a.r + b.r) * 1.4) { a.near.push(b.id); b.near.push(a.id); }
  const sorted = cells.map(c => c.elev).sort((a, b) => a - b), sea = sorted[Math.floor(plan.seaFraction * sorted.length)] ?? -Infinity;
  for (const c of cells) c.sea = plan.seaFraction > 0 && c.elev < sea;
  for (const c of cells) { if (c.sea) { c.sink = true; continue; } let best = -1, lo = c.elev; for (const m of c.near) { const o = cells[m]!; if (o.elev < lo) { lo = o.elev; best = m; } } c.down = best; c.sink = best < 0; }
  for (const c of [...cells].sort((a, b) => b.elev - a.elev)) if (c.down >= 0) cells[c.down]!.acc += c.acc;
  const maxAcc = Math.max(1, ...cells.map(c => c.acc));
  for (const c of cells) c.moist = Math.min(1, Math.log1p(c.acc) / Math.log1p(maxAcc) + (c.sink ? 0.35 : 0) + (c.sea ? 0.3 : 0));
  const all = cells.filter(c => c.down >= 0 && !c.sea).map(c => ({ from: c.id, to: c.down, acc: c.acc })).sort((a, b) => b.acc - a.acc || a.from - b.from);
  const edges = all.slice(0, Math.ceil(all.length * plan.riverKeep)).sort((a, b) => a.acc - b.acc || a.from - b.from);
  const terrain = withSubstrate({ cells, edges, cx: base.cx, cy: base.cy, radius: base.radius });
  const cycle = replayWaterCycle(terrain, plan.pav, Math.round(T * 48));
  for (const c of cells) {
    c.rain = cycle.rain[c.id] ?? 0; c.evaporation = cycle.evaporated[c.id] ?? 0; c.surfaceWater = cycle.surface[c.id] ?? 0;
    c.moist = c.sea ? 1 : Math.min(1, (cycle.soil[c.id] ?? 0) / 0.8 + Math.min(0.35, c.surfaceWater));
  }
  for (const edge of edges) edge.acc = 1 + (cycle.runoff[edge.from] ?? 0) * 40;
  const result = withSubstrate(terrain); beats.set(T, result); return result;
}
