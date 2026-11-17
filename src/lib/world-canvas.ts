// The unbroken genesis canvas, as a pure projection. The same cells that divided in the opening
// settle into ground: each cell's inherited density and viscosity become its height, water runs to
// its lowest neighbour (a steepest-descent drainage over the cell graph), and the descended
// ecological lineages are placed on those cells by ancestry -- a daughter lineage starts on or beside
// its parent's cell -- so colonisation spreads outward from where life first held.
// Engine posits (visual, labelled): height = density - viscosity drag + rim; harvesters prefer wet
// cells, recyclers sinks, ingestors anywhere. Nothing here is saved or used as evidence.
import { hash } from './library';
import type { Flow } from './primordial-flow';
import type { EcologicalNode } from './descent-types';
import type { SubstrateProperties } from './world-thread-types';
import type { Geometry } from './polyhedral-substrate';
import type { Pt } from './unified-substrate';

export interface TerrainCell { id: number; x: number; y: number; r: number; elev: number; down: number; acc: number; sink: boolean; moist: number; near: number[];
  /** From geology.ts: where the cell began (before drift), its plate, whether it stands under liquid, and what the crust is doing there. */
  ox?: number; oy?: number; plate?: number; sea?: boolean; rock?: 'orogen' | 'rift' | 'volcano';
  /** Derived from this terrain's own relief, crust activity and moisture; never drawn, never saved. */
  substrate?: SubstrateProperties;
  /** Retained opening face and domain: geological drift translates this face, never retessellates it. */
  poly?: Pt[]; domain?: 'mineral' | 'water' | 'bio'; rain?: number; evaporation?: number; surfaceWater?: number }
export interface Terrain { cells: TerrainCell[]; edges: { from: number; to: number; acc: number }[]; cx: number; cy: number; radius: number }

export function settleTerrain(flow: Flow): Terrain {
  const root = flow.blobs[0], live = flow.blobs.slice(1);
  const cx = root?.x ?? 0, cy = root?.y ?? 0, radius = root?.r ?? 60;
  const cells: TerrainCell[] = live.map((b, i) => {
    const rim = Math.hypot(b.x - cx, b.y - cy) / Math.max(1, radius);
    const noise = (hash(`${flow.seed}:elev:${b.id}`) % 1000) / 1000;
    return { id: i, x: b.x, y: b.y, r: b.r, elev: (b.density - 0.8) * 2 - b.viscosity * 0.12 + (1 - rim) * 0.35 + noise * 0.15, down: -1, acc: 1, sink: false, moist: 0, near: [] };
  });
  for (const a of cells) for (const b of cells) if (a.id < b.id && Math.hypot(a.x - b.x, a.y - b.y) < (a.r + b.r) * 1.4) { a.near.push(b.id); b.near.push(a.id); }
  for (const c of cells) {
    let best = -1, lo = c.elev;
    for (const n of c.near) { const o = cells[n]!; if (o.elev < lo) { lo = o.elev; best = n; } }
    c.down = best; c.sink = best < 0;
  }
  for (const c of [...cells].sort((a, b) => b.elev - a.elev)) if (c.down >= 0) cells[c.down]!.acc += c.acc;
  const maxAcc = Math.max(1, ...cells.map(c => c.acc));
  for (const c of cells) c.moist = Math.min(1, Math.log1p(c.acc) / Math.log1p(maxAcc) + (c.sink ? 0.35 : 0));
  // Revealed tributaries first, trunk last: the network is carved from its headwaters down.
  const edges = cells.filter(c => c.down >= 0).map(c => ({ from: c.id, to: c.down, acc: c.acc })).sort((a, b) => a.acc - b.acc || a.from - b.from);
  return withSubstrate({ cells, edges, cx, cy, radius });
}

/** The opening tessellation IS the terrain, not a replacement mesh from cascade blobs. */
export function settlePolyhedral(g: Geometry, radius = 90): Terrain {
  const byVertex = new Map<string, number[]>();
  const key = (p: Pt) => `${Math.round(p.x * 4)},${Math.round(p.y * 4)}`;
  for (const c of g.cells) for (const p of c.poly) { const ids = byVertex.get(key(p)) ?? []; ids.push(c.id); byVertex.set(key(p), ids); }
  const cells: TerrainCell[] = g.cells.map(c => ({ id: c.id, x: c.c.x, y: c.c.y,
    r: Math.max(1, Math.sqrt(Math.abs(c.poly.reduce((a, p, i) => { const q = c.poly[(i + 1) % c.poly.length]; return a + (q ? p.x * q.y - q.x * p.y : 0); }, 0)) / (2 * Math.PI))),
    elev: c.base / 10, down: c.down, acc: c.acc, sink: c.down < 0, moist: Math.min(1, c.vents * 0.35 + Math.log1p(c.acc) / 4),
    near: [...new Set(c.poly.flatMap(p => byVertex.get(key(p)) ?? []).filter(i => i !== c.id))], poly: c.poly, domain: c.kind }));
  return withSubstrate({ cells, edges: cells.filter(c => c.down >= 0).map(c => ({ from: c.id, to: c.down, acc: c.acc })), cx: 0, cy: 0, radius });
}

/** Where life most plausibly began: the most dynamic place the opening ground offers. Energy (rifts, volcanoes, the bio vent domain), a gradient
 *  (liquid meeting ground, or ground that drains into a sink) and cycling (a wet cell beside dry ones, so it floods and dries) are read from the
 *  terrain alone; nothing is assigned. Returns every cell, best first, with the reason the best one won. */
export interface OriginSite { cell: number; score: number; energy: number; gradient: number; cycling: number; kind: 'vent' | 'rift' | 'shore' | 'shelf' | 'pool' | 'wet ground' }
export function originSites(t: Terrain): OriginSite[] {
  const cells = t.cells;
  return cells.map(c => {
    const nb = c.near.map(i => cells[i]!);
    const hot = (x: TerrainCell) => (x.rock === 'rift' || x.rock === 'volcano' ? 1 : 0) + (x.domain === 'bio' ? 1 : 0);
    const energy = Math.min(1, (hot(c) + 0.5 * nb.reduce((a, x) => a + hot(x), 0) / Math.max(1, nb.length)) / 1.5);
    const gradient = nb.length ? nb.reduce((a, x) => a + Math.abs(x.moist - c.moist) + ((x.sea ? 1 : 0) !== (c.sea ? 1 : 0) ? 0.5 : 0), 0) / nb.length : 0;
    const cycling = c.moist > 0.35 && nb.some(x => x.moist < c.moist - 0.15) ? Math.min(1, c.moist) * (c.sea ? 0.7 : 1) : 0;
    // Energy with no liquid to work in starts nothing: the score is scaled by the liquid at or beside the cell (the world's own medium, whatever it is).
    const liquid = Math.max(c.sea ? 1 : c.moist, ...nb.map(x => (x.sea ? 1 : x.moist) * 0.8));
    const score = (energy * 0.35 + Math.min(1, gradient) * 0.3 + cycling * 0.35) * (0.15 + 0.85 * liquid);
    const kind: OriginSite['kind'] = c.domain === 'bio' || c.rock === 'volcano' ? 'vent' : c.rock === 'rift' ? 'rift' : c.sea && nb.some(x => !x.sea) ? 'shore' : c.sea ? 'shelf' : c.sink ? 'pool' : 'wet ground';
    return { cell: c.id, score, energy, gradient, cycling, kind };
  }).sort((a, b) => b.score - a.score || a.cell - b.cell);
}

export interface PlacedLineage { node: EcologicalNode; cell: number; x: number; y: number }
/** Place every lineage by descent: roots on the wettest/suited cells, daughters on or beside the parent's cell. */
export function placeLineages(t: Terrain, nodes: EcologicalNode[], seed: number): Map<string, PlacedLineage> {
  const placed = new Map<string, PlacedLineage>();
  if (!t.cells.length) return placed;
  const suit = (c: TerrainCell, n: EcologicalNode) => n.niche === 'harvester' ? c.moist : n.niche === 'recycler' ? (c.sink ? 1 : c.moist * 0.6) : n.niche === 'microbe' ? 1 - Math.abs(c.moist - 0.6) : 0.5;
  const ranked = [...t.cells].sort((a, b) => b.moist - a.moist);
  const sites = originSites(t);
  for (const n of [...nodes].sort((a, b) => a.generation - b.generation || (a.id < b.id ? -1 : 1))) {
    const h = hash(`${seed}:place:${n.id}`), parent = placed.get(n.parents[0] ?? '');
    let cell: TerrainCell;
    if (parent) {
      const home = t.cells[parent.cell]!, options = [home, ...home.near.map(i => t.cells[i]!)].sort((a, b) => suit(b, n) - suit(a, n));
      cell = options[h % Math.min(options.length, 3)] ?? home;
    } else cell = t.cells[sites[h % Math.min(sites.length, 3)]!.cell] ?? ranked[0]!;
    const a = ((h >>> 8) % 628) / 100, d = cell.r * (0.15 + ((h >>> 4) % 60) / 100);
    placed.set(n.id, { node: n, cell: cell.id, x: cell.x + Math.cos(a) * d, y: cell.y + Math.sin(a) * d });
  }
  return placed;
}

export const aliveAt = (n: EcologicalNode, g: number) => n.generation <= g && (n.extinctAt === undefined || n.extinctAt > g);

const f1 = (v: number) => v.toFixed(1);
/** A frond: an arching stem with alternating pinnae, recursively subdivided by branching; the tip stays curled while young. */
export function frondPath(x: number, y: number, len: number, angle: number, depth: number, growth: number): string {
  let d = '';
  const step = (sx: number, sy: number, l: number, a: number, k: number) => {
    const n = 6, seg = l / n; let px = sx, py = sy, ang = a;
    d += `M ${f1(px)} ${f1(py)} `;
    const pts: [number, number, number][] = [];
    for (let i = 0; i < n; i++) {
      const curl = growth < 1 && i >= n - 2 ? (1 - growth) * 1.4 : 0;
      ang += 0.08 + curl; px += Math.cos(ang) * seg; py += Math.sin(ang) * seg;
      d += `L ${f1(px)} ${f1(py)} `; pts.push([px, py, ang]);
    }
    if (k <= 0) return;
    pts.slice(0, n - 1).forEach(([qx, qy, qa], i) => {
      const side = i % 2 ? 1 : -1, sub = l * 0.42 * (1 - i / n);
      if (sub > 0.8) step(qx, qy, sub, qa + side * 1.05, k - 1);
    });
  };
  step(x, y, len * Math.max(0.15, growth), angle, depth);
  return d;
}
/** A mat: a low cushion of short upright threads (moss-like), denser with cohesion. */
export function matPath(x: number, y: number, w: number, count: number, seed: number): string {
  let d = '';
  for (let i = 0; i < count; i++) {
    const h = hash(`${seed}:mat:${i}`), a = (h % 628) / 100, rr = w * Math.sqrt(((h >>> 9) % 100) / 100);
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr * 0.55, tall = w * (0.12 + ((h >>> 3) % 10) / 60);
    d += `M ${f1(px)} ${f1(py)} l ${f1(tall * 0.2)} ${f1(-tall)} `;
  }
  return d;
}
/** A walking body: an ellipse with paired limbs, more pairs with mobility, longer with manipulation. */
export function animalPath(x: number, y: number, s: number, n: EcologicalNode, phase: number): string {
  const pairs = 1 + Math.round(n.traits.mobility * 3), reach = s * (0.6 + n.traits.manipulation);
  let d = `M ${f1(x - s)} ${f1(y)} a ${f1(s)} ${f1(s * 0.55)} 0 1 0 ${f1(2 * s)} 0 a ${f1(s)} ${f1(s * 0.55)} 0 1 0 ${f1(-2 * s)} 0 `;
  for (let i = 0; i < pairs; i++) {
    const px = x - s * 0.7 + (i / Math.max(1, pairs - 1 || 1)) * s * 1.4, sw = Math.sin(phase + i) * s * 0.3;
    d += `M ${f1(px)} ${f1(y)} l ${f1(sw)} ${f1(reach)} M ${f1(px)} ${f1(y)} l ${f1(-sw)} ${f1(-reach)} `;
  }
  if (n.traits.sensing > 0.3) d += `M ${f1(x + s)} ${f1(y)} l ${f1(s * 0.6)} ${f1(-s * 0.4)} M ${f1(x + s)} ${f1(y)} l ${f1(s * 0.6)} ${f1(s * 0.4)} `;
  return d;
}

/** Which stage of the descent the frame list has reached, as a continuous canvas state. */
export type CanvasStage = 'land' | 'life' | 'people';
const LAND = new Set(['Physical descent', 'Origin of life', 'Common ancestry']);
export function canvasState(frames: { id: string; epoch: string }[], index: number) {
  const landFrames = frames.filter(f => LAND.has(f.epoch)).length;
  const frame = frames[index];
  const landDone = frames.slice(0, index + 1).filter(f => LAND.has(f.epoch)).length;
  const ecoFrames = frames.slice(0, index + 1).filter(f => f.epoch === 'Ecological radiation');
  const lastEco = ecoFrames.at(-1)?.id.match(/:(\d+)$/)?.[1];
  // The stage only ever moves forward: an interpretation or belief beat never cuts the lens back to an earlier scene.
  const rank = (e: string) => LAND.has(e) ? 0 : e === 'Ecological radiation' ? 1 : 2;
  const reached = frame ? Math.max(...frames.slice(0, index + 1).map(f => rank(f.epoch))) : 0;
  const stage: CanvasStage = reached === 0 ? 'land' : reached === 1 ? 'life' : 'people';
  return { stage, land: landFrames ? Math.min(1, landDone / landFrames) : 1, generation: lastEco ? Number(lastEco) : stage === 'land' ? -1 : Number.MAX_SAFE_INTEGER, lifeBegun: frames.slice(0, index + 1).some(f => f.epoch === 'Common ancestry') };
}

// ---- Signs: each lineage that appears is given a small mark, drawn from its niche and its own id ----
// Engine posit (visual only): a base glyph per niche plus 1-4 tick marks from the id's hash, so
// siblings read as kin but are told apart. Unit box -1..1.
export interface TrackRow { node: EcologicalNode; id: string; niche: EcologicalNode['niche']; generation: number; cells: number; total: number; fresh: boolean; gone: boolean; sign: string }
export function signOf(n: EcologicalNode): string {
  const h = hash(`sign:${n.id}`), ticks = 1 + (h % 4), base = n.niche === 'harvester' ? 'M 0 0.8 L 0 -0.5 M 0 -0.1 L -0.45 -0.45 M 0 -0.1 L 0.45 -0.45'
    : n.niche === 'recycler' ? 'M -0.5 0.2 A 0.5 0.5 0 1 1 0.5 0.2 M -0.5 0.2 L 0.5 0.2'
    : n.niche === 'microbe' ? 'M -0.35 -0.2 m -0.12 0 a 0.12 0.12 0 1 0 0.24 0 a 0.12 0.12 0 1 0 -0.24 0 M 0.3 0 m -0.12 0 a 0.12 0.12 0 1 0 0.24 0 a 0.12 0.12 0 1 0 -0.24 0 M 0 0.4 m -0.12 0 a 0.12 0.12 0 1 0 0.24 0 a 0.12 0.12 0 1 0 -0.24 0'
    : n.niche === 'ingestor' ? 'M -0.6 -0.4 L 0 0.1 L 0.6 -0.4 M -0.6 0.1 L 0 0.6 L 0.6 0.1' : 'M -0.5 -0.5 L 0.5 0.5 M 0.5 -0.5 L -0.5 0.5';
  let d = base;
  for (let k = 0; k < ticks; k++) { const x = -0.7 + (1.4 * (k + 0.5)) / ticks, up = ((h >>> (4 + k)) & 1) ? -1 : 1; d += ` M ${x.toFixed(2)} ${(0.95 * up).toFixed(2)} L ${x.toFixed(2)} ${(0.7 * up).toFixed(2)}`; }
  return d;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const ROCK_HARDNESS = { orogen: 0.12, volcano: 0.18, rift: -0.12 } as const;
/**
 * Ground properties as a pure reading of the settled terrain: no random draw, so no simulation stream moves.
 * Engine posits (stated, uncalibrated): height relative to this terrain's own range compacts ground; ranges and
 * volcanoes harden it and rifts fracture it; harder ground holds fewer pores; moisture fills what pores exist; sea is saturated.
 */
export function substrateOf(c: TerrainCell, elevLo: number, elevHi: number): SubstrateProperties {
  const e = (c.elev - elevLo) / Math.max(1e-9, elevHi - elevLo);
  const hardness = clamp(0.15 + 0.55 * e + (c.rock ? ROCK_HARDNESS[c.rock] : 0), 0.05, 0.95);
  const porosity = clamp(0.85 - 0.6 * hardness + (c.rock === 'rift' ? 0.1 : 0), 0.05, 0.95);
  const saturation = c.sea ? 1 : clamp(c.moist * (0.5 + porosity), 0, 1);
  return { hardness: +hardness.toFixed(4), porosity: +porosity.toFixed(4), saturation: +saturation.toFixed(4) };
}
export function withSubstrate(t: Terrain): Terrain {
  const el = t.cells.map(c => c.elev), lo = Math.min(...el), hi = Math.max(...el);
  for (const c of t.cells) c.substrate = substrateOf(c, lo, hi);
  return t;
}

/**
 * Where each settlement stands: the first keeps its founding lineage's cell (the cradle); each later one takes the
 * unclaimed cell within two hops of its own lineage's cell whose ground differs most from every settled cell
 * (maximin of the largest property gap), dry ground before sea, ties by cell id. Reads settled ground only, no draw.
 * Engine posit (stated, uncalibrated): settlers spread to the nearest contrasting ground their lineage reaches.
 */
export function foundSiteCells(t: Terrain, lineageCells: readonly (number | undefined)[]): (number | undefined)[] {
  const claimed: number[] = [], out: (number | undefined)[] = [];
  const gap = (a: TerrainCell, b: TerrainCell) => !a.substrate || !b.substrate ? 0 : Math.max(Math.abs(a.substrate.hardness - b.substrate.hardness), Math.abs(a.substrate.porosity - b.substrate.porosity), Math.abs(a.substrate.saturation - b.substrate.saturation));
  for (const [i, start] of lineageCells.entries()) {
    const home = start === undefined ? undefined : t.cells[start];
    if (!home) { out.push(undefined); continue; }
    if (i === 0 || !claimed.length) { claimed.push(home.id); out.push(home.id); continue; }
    const reach = new Set([home.id, ...home.near]); for (const n of home.near) for (const m of t.cells[n]?.near ?? []) reach.add(m);
    const score = (c: TerrainCell) => Math.round(Math.min(...claimed.map(k => gap(c, t.cells[k]!))) / 1e-6) * 1e-6;
    const best = [...reach].map(k => t.cells[k]!).filter(c => c && !claimed.includes(c.id))
      .sort((a, b) => Number(!!a.sea) - Number(!!b.sea) || score(b) - score(a) || a.id - b.id)[0];
    const id = best?.id ?? home.id; claimed.push(id); out.push(id);
  }
  return out;
}
