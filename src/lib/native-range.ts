// Where each kind lives. Nothing is dealt out to places: a lineage's range is what its ancestors' ranges grew into. The first cell is in every place; each lineage
// keeps what its parent held, may spread to places within reach of where its parent was (the further its young or spores are sent, the more mobile it is, the nearer
// the place), and keeps a place only as far as the place suits it: a lineage that lives wet needs low, wet ground, one that lives dry needs high; a lineage that bends
// to many conditions (flexibility) suits more places. So related kinds share ground, a few kinds are found everywhere and many in one or two places, and a place's
// living things are the sum of what could reach it and could stand it. The ground of a place is read from where it is (the same height field as native-ecology.ts).
// Read-time and deterministic; recomputed when a daughter settlement is founded, so a new place has the biota its position gives it.
import { hash } from './library';
import type { NativeCivilization } from './native-civilization';

export const RANGE = { off: false, HOLD: 0.15, REACH: 0.1, LAMBDA: 0.3, SIGMA: 0.14, FLEX: 0.3 };
const u = (...k: (string | number)[]) => (hash(k.join(':')) % 100000) / 100000;
/** The height of a place, 0 (low and wet) to 1 (high and dry): the same field native-ecology.ts reads. */
export function heightAt(w: NativeCivilization, s: { x: number; y: number; id: string }): number {
  const sd = w.descent.seed, un = (tag: string) => (hash(`${sd}:${tag}`) % 10000) / 10000, a = un('elev:a') * 6.28, b = un('elev:b') * 6.28;
  return Math.max(0, Math.min(1, 0.5 + 0.3 * Math.sin(s.x * 0.021 + a) + 0.2 * Math.sin(s.y * 0.027 + b) + (un(`elev:${s.id}`) - 0.5) * 0.12));
}
const cache = new WeakMap<object, { key: string; map: Map<string, string[]> }>();
/** For each living lineage, the places it lives. */
export function rangesOf(w: NativeCivilization): Map<string, string[]> {
  const nodes = w.descent.radiation.nodes, sites = w.sites, key = sites.map(s => s.id).join('|'), hit = cache.get(nodes); if (hit && hit.key === key) return hit.map;
  const sd = w.descent.seed, S = sites.map(s => ({ id: s.id, h: heightAt(w, s), x: s.x, y: s.y }));
  const dist = (a: typeof S[number], b: typeof S[number]) => Math.hypot(a.x - b.x, a.y - b.y) / 1000;
  const byId = new Map(nodes.map(n => [n.id, n])), R = new Map<string, Set<string>>(), root = new Set(S.map(s => s.id));
  for (const n of [...nodes].sort((a, b) => a.generation - b.generation)) {
    const par = byId.get(n.parents[0] ?? ''), P = (par && R.get(par.id)) || root, t = n.traits;
    const disp = n.repro?.dispersal ?? 0.3, reach = RANGE.REACH * (0.4 + disp + 0.6 * t.mobility), sig = RANGE.SIGMA + RANGE.FLEX * t.flexibility, hab = n.habitat ?? 0.5;
    const suit = (s: typeof S[number]) => Math.exp(-((hab - s.h) ** 2) / (2 * sig * sig)), out = new Set<string>();
    for (const s of S) {
      const have = P.has(s.id); let p: number;
      if (have) p = 1 - RANGE.HOLD * (1 - suit(s));
      else { const near = S.filter(o => P.has(o.id)).reduce((m, o) => Math.max(m, Math.exp(-dist(o, s) / RANGE.LAMBDA)), 0); p = reach * near * suit(s); }
      if (u(sd, n.id, s.id, 'range') < p) out.add(s.id);
    }
    if (!out.size && P.size) { const best = S.filter(s => P.has(s.id)).sort((a, b) => suit(b) - suit(a) || (a.id < b.id ? -1 : 1))[0]; if (best) out.add(best.id); } // the last refuge
    if (!out.size) out.add(S[Math.floor(u(sd, n.id, 'refuge') * S.length)]!.id);
    R.set(n.id, out);
  }
  const map = new Map<string, string[]>(); for (const n of nodes) if (n.extinctAt === undefined) { const r = [...(R.get(n.id) ?? [])].sort(); map.set(n.id, r); }
  for (const s of sites) { const own = map.get(s.ecologyId); if (own && !own.includes(s.id)) map.set(s.ecologyId, [...own, s.id].sort()); } // a place's own standing lineage lives there
  cache.set(nodes, { key, map }); return map;
}
