// Where a daughter settlement stands (engine posits, default off: `SETTLE.on`; needs the plant layer, native-flora.ts).
// WHEN people leave is already decided by crowding and hunger (native-founding.ts). Here WHERE they go is read from the map instead
// of a hashed angle: the founders take the dry tile within walking range that best supplies what their parent site lacks.
//  - What a tile affords (each scaled 0..1 against the best tile in the world): water (river and wetness), plant food (cover and
//    fruit), game (animal lineages' reach), shelter (cliff and tall cover) and warmth (climate), each as a mean over the tiles around it.
//  - What the parent lacks is the need: the site's own standing plants and animals (the ecology's measure of depletion), its water
//    afforded by the map, and shelter in proportion to how strongly the IAS makes the year swing (calendar.ts).
//  - Choice: need-weighted affordance, less the walk (DIST per RANGE walked; with TRAVEL on the walk is the people's own travel cost over the ground, and unreachable tiles are out). Sites stay MINSEP tiles apart. Ties by tile index.
// The lineage the new site works is the standing producer, recycler or microbe nearest the chosen tile. Nothing is drawn.
import type { NativeCivilization } from './native-civilization';
import { mapOf } from './native-map';
import { calendarOf } from './calendar';
import { TRAVEL, fromSite } from './native-travel';

export const SETTLE = { on: false, R: 5, RANGE: 0.3, DIST: 0.5, MINSEP: 6, CANOPY: 0.35, /** how much unlike the parent's ground (height above the river, so flood, wind and cold) a daughter site is preferred; 0 = off */ DIVERSE: 0 };

export interface Choice { tx: number; ty: number; score: number; needs: Record<string, number>; afford: Record<string, number>; parent: Record<string, number> }

export function affordances(w: NativeCivilization) {
  const m = mapOf(w), N = m.w * m.h, f = w.flora, R = SETTLE.R, ids = f ? Object.keys(f.ab) : [];
  const nodes = new Map(w.descent.radiation.nodes.map(n => [n.id, n])), stat = (id: string) => { const n = nodes.get(id); return n ? n.traits.size * (0.5 + 0.5 * n.traits.branching) : 0; };
  const water = new Float32Array(N), food = new Float32Array(N), game = new Float32Array(N), shelter = new Float32Array(N), warm = new Float32Array(N);
  const eaters = m.kinds.filter(k => k.niche === 'ingestor'), R2 = 2 * 64;
  for (let i = 0; i < N; i++) {
    if (m.sea[i]) continue;
    let c = 0, fr = 0, canopy = 0, cs = 0; for (const id of ids) { const a = f!.ab[id]![i]!; c += a; cs += a * stat(id); fr += f!.fruit[id]?.[i] ?? 0; }
    water[i] = 0.5 * m.river[i]! + 0.5 * m.wet[i]!; food[i] = Math.min(1, c) + Math.min(1, fr); canopy = c > 0.05 ? Math.min(1, c) * (cs / c >= SETTLE.CANOPY ? 1 : 0.3) : 0;
    shelter[i] = 0.5 * (m.cliff[i]! ? 1 : 0) + 0.5 * canopy; warm[i] = m.temp[i]!;
    let g = 0; for (const e of eaters) { const dx = (i % m.w) - e.tx, dy = ((i / m.w) | 0) - e.ty; if (dx * dx + dy * dy < 4 * R2) g += Math.exp(-(dx * dx + dy * dy) / R2); } game[i] = g;
  }
  // Mean over the tiles around each tile (box of radius R), by summed-area table.
  const box = (a: Float32Array) => { const S = new Float64Array((m.w + 1) * (m.h + 1)); for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) S[(y + 1) * (m.w + 1) + x + 1] = a[y * m.w + x]! + S[y * (m.w + 1) + x + 1]! + S[(y + 1) * (m.w + 1) + x]! - S[y * (m.w + 1) + x]!; const o = new Float32Array(N); for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) { const x0 = Math.max(0, x - R), x1 = Math.min(m.w, x + R + 1), y0 = Math.max(0, y - R), y1 = Math.min(m.h, y + R + 1); o[y * m.w + x] = (S[y1 * (m.w + 1) + x1]! - S[y0 * (m.w + 1) + x1]! - S[y1 * (m.w + 1) + x0]! + S[y0 * (m.w + 1) + x0]!) / ((x1 - x0) * (y1 - y0)); } return o; };
  const out = { water: box(water), food: box(food), game: box(game), shelter: box(shelter), warmth: box(warm) } as Record<string, Float32Array>;
  for (const k of Object.keys(out)) { let mx = 1e-9; for (let i = 0; i < N; i++) if (!m.sea[i] && out[k]![i]! > mx) mx = out[k]![i]!; for (let i = 0; i < N; i++) out[k]![i] = out[k]![i]! / mx; }
  return { m, out };
}

/** The tile a daughter settlement from `parentId` would take, or undefined when the plant layer or the parent's place is missing. */
export function chooseSite(w: NativeCivilization, parentId: string): Choice | undefined {
  if (!w.flora) return undefined;
  const { m, out } = affordances(w), ps = m.sites.find(s => s.id === parentId); if (!ps) return undefined;
  const pe = w.eco?.sites[parentId], pi = ps.ty * m.w + ps.tx, amp = calendarOf(w.descent.seed).amp;
  const parent = Object.fromEntries(Object.keys(out).map(k => [k, +out[k]![pi]!.toFixed(3)]));
  const needs = { water: 1 - parent['water']!, food: 1 - (pe?.plants ?? 0.5), game: 1 - (pe?.herb ?? 0.5), shelter: amp * (1 - parent['shelter']!), warmth: amp * (1 - parent['warmth']!) };
  const range = SETTLE.RANGE * m.w, tr = TRAVEL.on ? fromSite(w, parentId) : undefined, budget = tr ? range / (tr.g.walk + TRAVEL.FLOOR) : 1; let best: Choice | undefined;
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    const i = y * m.w + x; if (m.sea[i]) continue; const d = tr ? tr.d[i]! * range / budget : Math.hypot(x - ps.tx, y - ps.ty); if (!isFinite(d) || d > range || m.sites.some(s => Math.hypot(s.tx - x, s.ty - y) < SETTLE.MINSEP)) continue;
    const aff = Object.fromEntries(Object.keys(out).map(k => [k, out[k]![i]!])) as Record<string, number>;
    const score = Object.entries(needs).reduce((a, [k, nv]) => a + nv * aff[k]!, 0) - SETTLE.DIST * d / range + SETTLE.DIVERSE * Math.min(1, Math.abs((m.height[i] ?? 0) - (m.height[pi] ?? 0)) * 6);
    if (!best || score > best.score + 1e-12) best = { tx: x, ty: y, score: +score.toFixed(4), needs: Object.fromEntries(Object.entries(needs).map(([k, v]) => [k, +v.toFixed(3)])), afford: Object.fromEntries(Object.entries(aff).map(([k, v]) => [k, +v.toFixed(3)])), parent };
  }
  return best;
}
