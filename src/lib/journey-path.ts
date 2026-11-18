import type { NativeCivilization, NativePerson } from './native-civilization';
import type { Journey, Knot } from './native-journey';
// The way a person went, laid on the ground. Where each knot was met comes from the record: a thing sensed is at a tile where that thing grows near the place (else a tile of the settlement's ground);
// the rest are at the place itself. Between one knot and the next the walker takes the cheapest way over the land (rivers cost, steep ground costs, open sea cannot be crossed), so the line follows the ground
// instead of cutting across it. Nothing here is saved or invented: the same record and the same map always give the same path.
export interface GroundMap { w: number; h: number; height: number[]; sea: number[]; river: number[]; cliff: number[]; sites: { id: string; tx: number; ty: number }[]; people?: { id: string; tx: number; ty: number }[] }
export interface Pt { x: number; y: number; t: number }
export interface Placed { k: Knot; x: number; y: number; at: number }
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };

/** Cheapest way between two tiles, as a list of tile centres. */
export function route(m: GroundMap, a: [number, number], b: [number, number]): [number, number][] {
  const W = m.w, H = m.h, id = (x: number, y: number) => y * W + x, goal = id(b[0], b[1]); if (a[0] === b[0] && a[1] === b[1]) return [a];
  const g = new Map<number, number>([[id(a[0], a[1]), 0]]), from = new Map<number, number>(), heap: [number, number][] = [[0, id(a[0], a[1])]];
  const push = (x: [number, number]) => { heap.push(x); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p]![0] <= heap[i]![0]) break; [heap[p], heap[i]] = [heap[i]!, heap[p]!]; i = p; } };
  const pop = () => { const top = heap[0]!, last = heap.pop()!; if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let s = i; if (l < heap.length && heap[l]![0] < heap[s]![0]) s = l; if (r < heap.length && heap[r]![0] < heap[s]![0]) s = r; if (s === i) break; [heap[s], heap[i]] = [heap[i]!, heap[s]!]; i = s; } } return top; };
  let steps = 0;
  while (heap.length && steps++ < 12000) {
    const [, cur] = pop(); if (cur === goal) break; const cx = cur % W, cy = (cur / W) | 0, gc = g.get(cur)!;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue; const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; const ni = id(nx, ny);
      const step = (dx && dy ? 1.41 : 1) * (1 + 7 * Math.abs((m.height[ni] ?? 0) - (m.height[cur] ?? 0)) * 10 + (m.river[ni] ? 2.5 : 0) + (m.cliff[ni] ? 3 : 0) + (m.sea[ni] ? 60 : 0)), ng = gc + step;
      if (ng < (g.get(ni) ?? Infinity)) { g.set(ni, ng); from.set(ni, cur); push([ng + Math.hypot(b[0] - nx, b[1] - ny), ni]); }
    }
  }
  const out: [number, number][] = []; let c = from.has(goal) ? goal : -1; if (c < 0) return [a, b];
  while (c !== undefined && c !== id(a[0], a[1])) { out.push([c % W, (c / W) | 0]); c = from.get(c)!; } out.push(a); return out.reverse();
}

export function walkOf(w: NativeCivilization, p: NativePerson, j: Journey, m: GroundMap) {
  const siteTile = new Map(m.sites.map(s => [s.id, [s.tx, s.ty] as [number, number]])), own = m.people?.find(q => q.id === p.id);
  const land = (x: number, y: number) => x >= 0 && y >= 0 && x < m.w && y < m.h && !m.sea[y * m.w + x];
  const tileAt = (k: Knot): [number, number] => {
    const base = siteTile.get(k.site) ?? (own ? [own.tx, own.ty] as [number, number] : [Math.floor(m.w / 2), Math.floor(m.h / 2)] as [number, number]);
    const ab = k.kind === 'sensed' ? (w.flora?.ab[k.ref] as unknown as Record<number, number> | undefined) : undefined, R = k.kind === 'sensed' ? 3 : 1, cand: { x: number; y: number; wt: number }[] = [];
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) { const x = base[0] + dx, y = base[1] + dy; if (!land(x, y)) continue; const grows = ab?.[y * m.w + x] ?? 0; cand.push({ x, y, wt: ab ? (grows > 0 ? 1 + 30 * grows : 0.05) : 1 }); }
    if (!cand.length) return base; let tot = cand.reduce((a, c) => a + c.wt, 0), r = hash(k.id) * tot; for (const c of cand) { r -= c.wt; if (r <= 0) return [c.x, c.y]; } return [cand[0]!.x, cand[0]!.y];
  };
  const placed: Placed[] = [], pts: Pt[] = []; let cur = own ? [own.tx, own.ty] as [number, number] : siteTile.get(j.path[0]?.site ?? p.siteId) ?? [0, 0] as [number, number], lastSite = j.path[0]?.site ?? p.siteId;
  pts.push({ x: cur[0], y: cur[1], t: j.path[0]?.t ?? 0 });
  const ordered = [...j.knots.map(k => ({ t: k.t, k })), ...j.path.slice(1).map(s => ({ t: s.t, s }))].sort((a, b) => a.t - b.t);
  // A day's knots are met in one outing: they are taken in the order a walker would (always on to the nearest one not yet visited), not in the order they happen to be listed, so the line wanders rather than scribbles.
  const BATCH = 48; let i = 0;
  while (i < ordered.length) {
    const first = ordered[i]!; if (!('k' in first) || !first.k) { const s = (first as { s: { site: string } }).s; const to = siteTile.get(s.site) ?? cur; if (to[0] !== cur[0] || to[1] !== cur[1]) { const r = route(m, cur, to); r.slice(1).forEach(([x, y], n) => pts.push({ x, y, t: first.t - (r.length - 2 - n) * 0.001 })); cur = to; } lastSite = s.site; i++; continue; }
    const bucket = Math.floor(first.t / BATCH), here = first.k.site, group: { k: Knot; tile: [number, number] }[] = [];
    while (i < ordered.length) { const it = ordered[i]!; if (!('k' in it) || !it.k || Math.floor(it.t / BATCH) !== bucket || it.k.site !== here) break; group.push({ k: it.k, tile: tileAt(it.k) }); i++; }
    const left = group.slice(); const tOf = (n: number) => group[Math.min(group.length - 1, n)]!.k.t; let step = 0;
    while (left.length) {
      let bi = 0, bd = Infinity; left.forEach((g, n) => { const d = (g.tile[0] - cur[0]) ** 2 + (g.tile[1] - cur[1]) ** 2; if (d < bd) { bd = d; bi = n; } });
      const g = left.splice(bi, 1)[0]!, tt = tOf(step++);
      if (g.tile[0] !== cur[0] || g.tile[1] !== cur[1]) { const r = route(m, cur, g.tile); r.slice(1).forEach(([x, y], n) => pts.push({ x, y, t: tt - (r.length - 2 - n) * 0.001 })); cur = g.tile; }
      placed.push({ k: g.k, x: cur[0] + (hash(`${g.k.id}:x`) - 0.5) * 0.8, y: cur[1] + (hash(`${g.k.id}:y`) - 0.5) * 0.8, at: pts.length - 1 });
    }
    // Back to the settlement at the end of the outing.
    const home = siteTile.get(here); if (home && (home[0] !== cur[0] || home[1] !== cur[1])) { const r = route(m, cur, home), tt = group[group.length - 1]!.k.t; r.slice(1).forEach(([x, y], n) => pts.push({ x, y, t: tt + n * 0.001 })); cur = home; }
  }
  void lastSite;
  // One round of corner-cutting so the line bends like a track and not like a staircase.
  const sm: Pt[] = pts.length < 3 ? pts : [pts[0]!, ...pts.slice(1, -1).map((q, i) => ({ x: (pts[i]!.x + 2 * q.x + pts[i + 2]!.x) / 4, y: (pts[i]!.y + 2 * q.y + pts[i + 2]!.y) / 4, t: q.t })), pts[pts.length - 1]!];
  return { points: sm, knots: placed };
}
