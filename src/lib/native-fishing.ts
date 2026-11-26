// Fishing (default off). The water around a place is a larder nobody has yet eaten from. Its size and richness are read off the map (how much water lies within reach, how far from shore
// it is, how fast it runs, how warm); what people meet in it is not told to them: fish in deep water are out of reach from the shore, fish in a current are carried past, fish that have been
// fished flee the hand, and what is caught in warmth rots before it is eaten. Each of those is a problem the craft engine (native-technique.ts) reads back from what actually happened, and
// nets, lines, weirs, traps, spears, and ways of curing are what people come to make against them. A boat brings the deep water within reach. Stock is a per-site fraction of what the water
// there can carry: it falls with every catch and recovers between ecology steps toward that carrying capacity.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { mapOf } from './native-map';
import { express } from './native-temperament';
import { kitOf, noteFish } from './native-technique';

export const FISH = { on: false, SHARE: 0.5, RANGE: 6, TAKE: 0.02, RECOVER: 0.1, START: 0.8, HURT: 0.04 };
export const FSTATS = { tries: 0, catches: 0, hurts: 0, stock: {} as Record<string, number> };
const c01 = (x: number) => Math.max(0, Math.min(1, x));
export interface Water { shore: number; deep: number; river: number; temp: number; share: number; cap: number }
const MEMO = new WeakMap<object, Map<string, Water>>();
/** The water within reach of a site, read off the map: how much is shore water (a tile of water touching land), how much lies farther out, how much is river, and how rich it is. */
export function waterAt(w: NativeCivilization, siteId: string): Water {
  const m = mapOf(w), c = MEMO.get(m) ?? MEMO.set(m, new Map()).get(m)!, hit = c.get(siteId); if (hit) return hit;
  const s = m.sites.find(x => x.id === siteId), out: Water = { shore: 0, deep: 0, river: 0, temp: 0.5, share: 0, cap: 0 }; if (!s) return out;
  let n = 0, tw = 0, nw = 0, sh = 0, dp = 0, rv = 0; const R = FISH.RANGE;
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) { const x = s.tx + dx, y = s.ty + dy; if (x < 0 || y < 0 || x >= m.w || y >= m.h || dx * dx + dy * dy > R * R) continue; n++; const i = y * m.w + x, sea = !!m.sea[i], riv = !!m.river[i]; if (!sea && !riv) continue; nw++; tw += m.temp[i] ?? 0.5;
    let touch = false; for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const xx = x + ax, yy = y + ay; if (xx < 0 || yy < 0 || xx >= m.w || yy >= m.h) continue; const j = yy * m.w + xx; if (!m.sea[j] && !m.river[j]) touch = true; }
    if (riv && !sea) rv++; if (touch || riv) sh++; else dp++; }
  if (nw) { out.shore = sh / nw; out.deep = dp / nw; out.river = rv / nw; out.temp = tw / nw; } out.share = n ? nw / n : 0;
  out.cap = c01(out.share * 5) * (0.25 + 0.75 * c01(1 - Math.abs(out.temp - 0.55) * 1.7)) * (0.7 + 0.5 * out.river); c.set(siteId, out); return out;
}
/** One contact's work at the water, or undefined if she does not fish this time: the odds of going follow how much water is near. Returns the food it brings. */
export function fishTry(w: NativeCivilization, p: NativePerson, r: () => number): number | undefined {
  if (!FISH.on) return undefined; const e = w.eco?.sites[p.siteId]; if (!e) return undefined; const wa = waterAt(w, p.siteId); if (wa.cap <= 0.02) return undefined;
  if (r() >= c01(FISH.SHARE * wa.share * 4 * (0.6 + 0.8 * express(w, p, 'manipulation')))) return undefined;
  e.fish ??= FISH.START * wa.cap; const stock = e.fish / Math.max(0.05, wa.cap), kit = kitOf(w, p, 'fish'), boat = kitOf(w, p, 'boat') >= 0.25 ? 0.9 : 0, access = c01(wa.shore + wa.deep * Math.max(boat, 0.08 + 0.5 * kit));
  FSTATS.tries++; const hit = r() < c01(0.1 + 0.75 * kit) * c01(0.25 + 0.9 * stock) * (0.3 + 0.7 * access); noteFish(w, p.siteId, !hit);
  if (wa.deep * (1 - boat) < 0.5 && boat > 0 && r() < FISH.HURT * wa.deep * (1 - express(w, p, 'flexibility'))) { FSTATS.hurts++; p.health = c01((p.health ?? 1) - 0.1); } // cold water, a fall from the boat
  if (!hit) return 0.05; FSTATS.catches++; e.fish = Math.max(0, e.fish - FISH.TAKE * wa.cap);
  const rot = c01((wa.temp - 0.35) * 1.6) * 0.6 * (1 - 0.85 * kit); return (0.35 + 0.9 * stock) * (1 - rot);
}
/** Stock comes back toward what the water there can carry. */
export function stepFish(w: NativeCivilization, tick: number) {
  if (!FISH.on || tick % 40 || !w.eco) return; for (const s of w.sites) { const e = w.eco.sites[s.id]; if (!e) continue; const wa = waterAt(w, s.id); if (wa.cap <= 0) continue; e.fish = (e.fish ?? FISH.START * wa.cap) + FISH.RECOVER * (wa.cap - (e.fish ?? 0)); FSTATS.stock[s.id] = +(e.fish / wa.cap).toFixed(2); }
}
