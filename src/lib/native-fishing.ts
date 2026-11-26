// Fishing (default off). The water around a place is a larder nobody has yet eaten from. Its size and richness are read off the map (how much water lies within reach, how far from shore
// it is, how fast it runs, how warm); what people meet in it is not told to them: fish in deep water are out of reach from the shore, fish in a current are carried past, fish that have been
// fished flee the hand, and what is caught in warmth rots before it is eaten. Each of those is a problem the craft engine (native-technique.ts) reads back from what actually happened, and
// nets, lines, weirs, traps, spears, and ways of curing are what people come to make against them. A boat brings the deep water within reach. Stock is a per-site fraction of what the water
// there can carry: it falls with every catch and recovers between ecology steps toward that carrying capacity.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { mapOf } from './native-map';
import { express } from './native-temperament';
import { kitOf, kitAgainst, noteFish } from './native-technique';
import { kindsAt, pickTarget, quarryOf, tried } from './native-foraging';
import { FISH } from './native-habitat';
import { hash } from './library';

export { FISH };
export const FSTATS = { tries: 0, catches: 0, hurts: 0, byRole: {} as Record<string, number>, caught: {} as Record<string, number>, stock: {} as Record<string, number> };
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
const sapSize = (w: NativeCivilization) => w.descent.radiation.nodes.find(n => n.id === w.descent.radiation.sapientId)?.traits.size ?? 0.5;
/** What the water at a site can carry of one kind of creature: the water's richness, spread unevenly among the kinds that live there. */
const capK = (w: NativeCivilization, site: string, k: string, wa: Water) => wa.cap * (0.4 + 0.9 * ((hash(`${w.descent.seed}:fk:${site}:${k}`) % 1000) / 1000));
/** How much is left of what lives in the water at a site, as a share of what it could carry (1 if nothing there has been taken). */
export function fishRel(w: NativeCivilization, site: string): number {
  const e = w.eco?.sites[site], ks = e?.fishk; if (!e || !ks) return 1; const wa = waterAt(w, site); let t = 0, n = 0; for (const [k, v] of Object.entries(ks)) { t += v / Math.max(0.02, capK(w, site, k, wa)); n++; } return n ? Math.min(1, t / n) : 1;
}
/** Which of the water's kinds are about, by what she would do with them: swimmers (fish and the great beasts), things that cling in the shallows, weed. Returns the share of each kind of work and how many are big. */
export function marineAt(w: NativeCivilization, site: string) {
  const fish = kindsAt(w, site, 'fish'), shell = kindsAt(w, site, 'shell'), weed = kindsAt(w, site, 'weed'), mine = sapSize(w);
  return { fish, shell, weed, big: fish.filter(k => quarryOf(w, k).size > mine * 1.15).length };
}
/** One contact's work at the water, or undefined if she does not fish this time: the odds of going follow how much water is near. She goes after one of the kinds that live there; what she meets is that kind's own size and speed. Returns the food it brings. */
export function fishTry(w: NativeCivilization, p: NativePerson, r: () => number): number | undefined {
  if (!FISH.on) return undefined; const e = w.eco?.sites[p.siteId]; if (!e) return undefined; const wa = waterAt(w, p.siteId); if (wa.cap <= 0.02) return undefined;
  const ret = p.ret ?? { sea: 0.5, land: 0.5 }, pull = 2 * ret.sea / Math.max(0.05, ret.sea + ret.land); // she goes where food has come: the sea in proportion to what it has brought her against the land
  if (r() >= c01(FISH.SHARE * wa.share * 4 * (0.6 + 0.8 * express(w, p, 'manipulation')) * Math.min(1.6, Math.max(0.15, pull)))) return undefined;
  const mz = marineAt(w, p.siteId), boat = kitOf(w, p, 'boat') >= 0.25 ? 0.9 : 0, wt = { fish: mz.fish.length * (wa.shore + wa.deep * Math.max(boat, 0.3)), shell: mz.shell.length * wa.shore * 0.8, weed: mz.weed.length * wa.shore * 0.6 }, tot = wt.fish + wt.shell + wt.weed; if (tot <= 0) return undefined;
  let x = r() * tot; const role = (x -= wt.fish) < 0 ? 'fish' : (x -= wt.shell) < 0 ? 'shell' : 'weed', k = pickTarget(w, p, role); if (!k) return undefined;
  const ks = (e.fishk ??= {}), cap = capK(w, p.siteId, k, wa); ks[k] ??= FISH.START * cap; const rel = ks[k]! / Math.max(0.02, cap), q = quarryOf(w, k), mine = sapSize(w), big = role === 'fish' && q.size > mine * 1.15;
  const kit = role === 'fish' ? (big ? kitAgainst(w, p, 'fish', ['big', 'deep']) : kitAgainst(w, p, 'fish', ['deep', 'swift', 'wary'])) : role === 'shell' ? kitAgainst(w, p, 'fish', ['cling']) : kitOf(w, p, 'gather');
  const access = role === 'fish' ? c01(wa.shore + wa.deep * Math.max(boat, 0.08 + 0.5 * kit)) : wa.shore;
  LAST = true; FSTATS.tries++; FSTATS.byRole[role + (big ? ':big' : '')] = (FSTATS.byRole[role + (big ? ':big' : '')] ?? 0) + 1;
  const pHit = role === 'fish' ? c01(0.1 + 0.75 * kit) * c01(0.25 + 0.9 * rel) * (0.3 + 0.7 * access) * (1 - 0.4 * q.mobility * (1 - kit)) * (big ? 0.5 + 0.5 * kit : 1) : c01(0.35 + 0.5 * kit) * c01(0.25 + 0.9 * rel) * (0.3 + 0.7 * access), hit = r() < pHit;
  noteFish(w, p.siteId, !hit, big ? 'big' : role === 'shell' ? 'cling' : ''); tried(w, p, k, hit, hit);
  if (big && r() < FISH.BIGHURT * (q.size / Math.max(0.1, mine)) * (1 - 0.7 * kit) * (1 - 0.5 * boat)) { FSTATS.hurts++; p.health = c01((p.health ?? 1) - 0.25); }
  else if (role === 'fish' && !big && boat > 0 && r() < FISH.HURT * wa.deep * (1 - express(w, p, 'flexibility'))) { FSTATS.hurts++; p.health = c01((p.health ?? 1) - 0.1); }
  if (!hit) return 0.05; FSTATS.catches++; FSTATS.caught[k] = (FSTATS.caught[k] ?? 0) + 1; ks[k] = Math.max(0, ks[k]! - FISH.TAKE * cap * (big ? 2 : 1));
  const rot = role === 'weed' ? 0 : c01((wa.temp - 0.35) * 1.6) * 0.6 * (1 - 0.85 * kit), size = role === 'fish' ? 0.6 + 0.8 * Math.min(1.5, q.size / Math.max(0.1, mine)) : role === 'shell' ? 0.5 : 0.4;
  return (0.2 + 0.9 * rel) * size * (1 - rot);
}
let LAST = false;
/** What this contact brought home, remembered by kind of work: a running average of the food each of the sea and the land has given her. */
export function noteReturn(p: NativePerson, v: number) { if (!FISH.on) return; const r = (p.ret ??= { sea: 0.5, land: 0.5 }), k = LAST ? 'sea' : 'land'; r[k] += 0.1 * (v - r[k]); LAST = false; }
/** What lives in the water comes back toward what the water there can carry. */
export function stepFish(w: NativeCivilization, tick: number) {
  if (!FISH.on || tick % 40 || !w.eco) return; for (const s of w.sites) { const e = w.eco.sites[s.id]; if (!e?.fishk) continue; const wa = waterAt(w, s.id); const days = 40 / Math.max(1, w.people.filter(p => p.diedAt === undefined).length), g = 1 - Math.pow(1 - FISH.RECOVER, days); for (const k of Object.keys(e.fishk)) { const c = capK(w, s.id, k, wa); e.fishk[k] = e.fishk[k]! + g * (c - e.fishk[k]!); } FSTATS.stock[s.id] = +fishRel(w, s.id).toFixed(2); }
}

/** How much more the world can hold because of its seas: the sea's size and richness at its sites, times how much of the stock is still there. Overfished water holds less, so a people that has grown past what its sea can feed shrinks the room it grew into. */
export function seaHeadroom(w: NativeCivilization): number {
  if (!FISH.on || FISH.HEADROOM <= 0) return 0; let t = 0, n = 0; for (const s of w.sites) { const wa = waterAt(w, s.id); t += Math.min(1, wa.cap * 1.5) * fishRel(w, s.id); n++; } return n ? FISH.HEADROOM * t / n : 0;
}
