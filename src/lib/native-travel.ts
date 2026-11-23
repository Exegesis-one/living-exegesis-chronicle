// Movement (engine posits, read-only instrument; no dynamics read it yet). What a lineage can cross, and what crossing costs,
// is read from its own inherited traits and from the ground it meets; nothing is assigned per lineage.
//   walk  = mobility x (1 - size/2)                       how fast it goes over flat dry ground
//   climb = manipulation x flexibility x (1 - size)       whether it can go up faces and how well
//   swim  = max(1 - habitat, 0.3 x mobility x flexibility) a water-bound lineage swims; a land one can paddle and wade a little
// The cost of entering a tile: 1/walk, times: slope (height step, scaled by the world's own 90th-percentile step, softened by climb),
// a river (wading, softened by swim), a cliff (impassable below climb 0.2, else dearer the poorer the climb), dense cover (bushwhacking,
// softened by flexibility, when cover is given); open water costs 1/swim and is impassable below swim 0.05. Diagonals cost root 2. `travelFrom` is Dijkstra.
import type { NativeCivilization } from './native-civilization';
import { mapOf } from './native-map';

export const TRAVEL = { on: false, CLIFF_MIN: 0.2, SWIM_MIN: 0.05, FLOOR: 0.05 };
export interface Gait { walk: number; climb: number; swim: number; /** how readily it bends through cover */ flex?: number }
export const gaitOf = (t: { mobility: number; size: number; manipulation: number; flexibility: number }, habitat = 1): Gait => ({
  walk: t.mobility * (1 - t.size / 2), climb: t.manipulation * t.flexibility * (1 - t.size), swim: Math.max(1 - habitat, 0.3 * t.mobility * t.flexibility), flex: t.flexibility,
});

/** Cost of entering each tile on foot, by gait; Infinity where the lineage cannot go. `cover` is the plant cover per tile if known. */
export function entryCosts(w: NativeCivilization, g: Gait, cover?: Float32Array) {
  const m = mapOf(w), N = m.w * m.h, c = new Float32Array(N), steps: number[] = [];
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) { const i = y * m.w + x; if (x + 1 < m.w) steps.push(Math.abs(m.height[i]! - m.height[i + 1]!)); if (y + 1 < m.h) steps.push(Math.abs(m.height[i]! - m.height[i + m.w]!)); }
  steps.sort((a, b) => a - b); const q90 = steps[Math.floor(0.9 * steps.length)] || 1e-6, base = 1 / (g.walk + TRAVEL.FLOOR);
  for (let i = 0; i < N; i++) {
    if (m.sea[i]) { c[i] = g.swim < TRAVEL.SWIM_MIN ? Infinity : 1 / (g.swim + TRAVEL.FLOOR); continue; }
    if (m.cliff[i] && g.climb < TRAVEL.CLIFF_MIN) { c[i] = Infinity; continue; }
    let k = base; if (m.river[i]) k *= 1 + 2 * (1 - g.swim); if (m.cliff[i]) k *= 1 + 3 * (1 - g.climb);
    if (cover) k *= 1 + 0.5 * Math.min(1, cover[i]!) * (1 - Math.min(1, g.flex ?? 0.5)); c[i] = k;
  }
  return { cost: c, q90 };
}

/** Travel cost from tile (sx, sy) to every tile (Dijkstra over 8 neighbours; a step adds the entered tile's cost, a slope term and root 2 on diagonals). */
export function travelFrom(w: NativeCivilization, g: Gait, sx: number, sy: number, cover?: Float32Array): Float32Array {
  const m = mapOf(w), { cost, q90 } = entryCosts(w, g, cover), N = m.w * m.h, dist = new Float32Array(N).fill(Infinity), heap: [number, number][] = [];
  const push = (d: number, i: number) => { heap.push([d, i]); let k = heap.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (heap[p]![0] <= heap[k]![0]) break; [heap[p], heap[k]] = [heap[k]!, heap[p]!]; k = p; } };
  const pop = () => { const top = heap[0]!, last = heap.pop()!; if (heap.length) { heap[0] = last; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let s = k; if (l < heap.length && heap[l]![0] < heap[s]![0]) s = l; if (r < heap.length && heap[r]![0] < heap[s]![0]) s = r; if (s === k) break; [heap[s], heap[k]] = [heap[k]!, heap[s]!]; k = s; } } return top; };
  const s0 = sy * m.w + sx; dist[s0] = 0; push(0, s0);
  while (heap.length) {
    const [d, i] = pop(); if (d > dist[i]!) continue; const x = i % m.w, y = (i / m.w) | 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue; const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= m.w || ny >= m.h) continue; const j = ny * m.w + nx, e = cost[j]!; if (!isFinite(e)) continue;
      const slope = Math.abs(m.height[j]! - m.height[i]!) / q90, nd = d + (dx && dy ? Math.SQRT2 : 1) * e * (1 + slope * (1 - 0.5 * g.climb));
      if (nd < dist[j]!) { dist[j] = nd; push(nd, j); }
    }
  }
  return dist;
}

/** The people's own gait (the sapient lineage's traits and habitat). */
export function peopleGait(w: NativeCivilization): Gait | undefined {
  const n = w.descent.radiation.nodes.find(x => x.id === w.descent.radiation.sapientId); return n ? gaitOf(n.traits, n.habitat ?? 1) : undefined;
}
const routes = new WeakMap<object, Map<string, Float32Array>>();
/** Travel cost from one site to every tile for the people, cached per world and site tile (the ground does not change during a run). */
export function fromSite(w: NativeCivilization, siteId: string): { d: Float32Array; g: Gait } | undefined {
  const g = peopleGait(w), m = mapOf(w), s = m.sites.find(x => x.id === siteId); if (!g || !s) return undefined;
  const memo = routes.get(m) ?? routes.set(m, new Map()).get(m)!, key = `${s.tx},${s.ty}`; let d = memo.get(key);
  if (!d) { d = travelFrom(w, g, s.tx, s.ty); memo.set(key, d); } return { d, g };
}
/** How a trip between two sites goes for the people: the cost, and the detour over the straight line on flat ground (1 = straight, Infinity = cannot be made). */
export function trip(w: NativeCivilization, from: string, to: string): { reachable: boolean; detour: number } {
  const r = fromSite(w, from), m = mapOf(w), a = m.sites.find(x => x.id === from), b = m.sites.find(x => x.id === to); if (!r || !a || !b) return { reachable: true, detour: 1 };
  const c = r.d[b.ty * m.w + b.tx]!; if (!isFinite(c)) return { reachable: false, detour: Infinity };
  return { reachable: true, detour: Math.max(1, (c * (r.g.walk + TRAVEL.FLOOR)) / Math.max(1, Math.hypot(a.tx - b.tx, a.ty - b.ty))) };
}
