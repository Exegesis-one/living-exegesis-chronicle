// Trails (engine posits, default off: `TRAILS.on`; needs the map). A visit between two sites is a leg with hazards the people's own
// bodies meet: what lies along the straight line between the sites is read from the map (cliff, river and open water, steep ground,
// thicket, and the reach of large eaters), and each hazard weighs by how poorly the traveller's gait copes (native-travel.ts).
//  - Walk: each visit risks harm in proportion to the leg's hazard; a person remembers what the leg cost them and what it was that hurt.
//  - Tell: people who meet trade what they remember of legs. A teller passes on more than they suffered when it earns them a hearing
//    (BOAST of the harm, drawn from the pair's own stream) and a listener takes the told harm over their own for a leg they have not made;
//    each retelling can add to it, up to MONSTER times the truth.
//  - Warn: a leg told to be harmful makes the visit less likely, so an exaggeration does the work of a warning.
//  - Read: `tales(w)` is a read-time classifier: legs whose told harm stands well above the harm actually suffered, and the hazard that
//    leg's story is about. Nothing is named or assigned here; the hazards are the map's and the traveller's body's.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { mapOf } from './native-map';
import { peopleGait } from './native-travel';
import { crossBoat } from './native-technique';
import { hash } from './library';
import { ACCLAIM, STATS, driveOf, addFame, acclaimTo } from './native-acclaim';

export const TRAILS = { on: false, RISK: 0.08, LOSS: 0.4, KEEP: 0.8, TELL: 0.5, BOAST: 0.35, MONSTER: 3 };
export type Hazard = 'cliff' | 'river' | 'water' | 'steep' | 'thicket' | 'beasts';
export interface Leg { /** harm actually suffered, running mean */ seen: number; /** harm as told */ told: number; /** trips made */ n: number; /** the hazard it was about */ kind: Hazard }
export const legKey = (a: string, b: string) => a < b ? `${a}>${b}` : `${b}>${a}`;
const clamp = (x: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
const memo = new WeakMap<object, Map<string, Record<Hazard, number>>>();

/** What lies along the leg between two sites and how much each hazard weighs for the people's gait (0 none .. ~1 severe). */
export function hazardsOf(w: NativeCivilization, a: string, b: string): Record<Hazard, number> {
  const m = mapOf(w), c = memo.get(m) ?? memo.set(m, new Map()).get(m)!, key = legKey(a, b), hit = c.get(key); if (hit) return hit;
  const A = m.sites.find(s => s.id === a), B = m.sites.find(s => s.id === b), g = peopleGait(w), out: Record<Hazard, number> = { cliff: 0, river: 0, water: 0, steep: 0, thicket: 0, beasts: 0 };
  if (!A || !B || !g) { c.set(key, out); return out; }
  const n = Math.max(2, Math.ceil(Math.hypot(A.tx - B.tx, A.ty - B.ty))), f = w.flora, ids = f ? Object.keys(f.ab) : [], eaters = m.kinds.filter(k => k.niche === 'ingestor' && k.id !== w.descent.radiation.sapientId);
  let prev = m.height[A.ty * m.w + A.tx]!;
  for (let k = 0; k <= n; k++) {
    const x = Math.round(A.tx + (B.tx - A.tx) * k / n), y = Math.round(A.ty + (B.ty - A.ty) * k / n), i = y * m.w + x;
    if (m.sea[i]) out.water += (1 - g.swim) / n; else { if (m.cliff[i]) out.cliff += (1 - g.climb) / n; if (m.river[i]) out.river += (1 - g.swim) / n; }
    out.steep += Math.min(1, Math.abs(m.height[i]! - prev) * 12) * (1 - 0.5 * g.climb) / n; prev = m.height[i]!;
    if (f) { let cv = 0; for (const id of ids) cv += f.ab[id]![i]!; out.thicket += Math.min(1, cv) * (1 - (g.flex ?? 0.5)) * 0.5 / n; }
    for (const e of eaters) { const d2 = (x - e.tx) ** 2 + (y - e.ty) ** 2; if (d2 < 100) out.beasts += Math.exp(-d2 / 32) * 0.25 / n; }
  }
  for (const k of Object.keys(out) as Hazard[]) out[k] = +clamp(out[k], 0, 1.5).toFixed(3);
  c.set(key, out); return out;
}
const total = (h: Record<Hazard, number>) => Object.values(h).reduce((a, b) => a + b, 0);
const worst = (h: Record<Hazard, number>) => (Object.entries(h).sort((x, y) => y[1] - x[1] || (x[0] < y[0] ? -1 : 1))[0]![0]) as Hazard;

/** A visit from `from` to `to`: risk the leg's harm (a draw from the actor's own stream), and remember what it cost and what it was. */
export function walkLeg(w: NativeCivilization, p: NativePerson, from: string, to: string, r: () => number) {
  if (!TRAILS.on || from === to) return;
  const h = { ...hazardsOf(w, from, to) }, swim = h.water + h.river, tick = w.ticks, sail = swim > 0 ? crossBoat(w, p, from, to, swim, r, tick) : undefined; if (sail) { h.water = 0; h.river = 0; } const t = total(h), key = legKey(from, to), legs = (p.legs ??= {});
  const hurt = r() < clamp(TRAILS.RISK * t) ? TRAILS.LOSS * clamp(t / 1.5) * (0.5 + r()) : 0;
  if (hurt > 0) p.health = Math.max(0, (p.health ?? 1) - hurt); if (sail && sail.harm) p.health = Math.max(0, (p.health ?? 1) - sail.harm);
  const l = legs[key] ?? (legs[key] = { seen: 0, told: 0, n: 0, kind: worst(h) });
  if (ACCLAIM.on) { const dv = driveOf(p); STATS.walks++; STATS.driveSum += dv; STATS.driveMax = Math.max(STATS.driveMax, dv); if (dv > 0.05) STATS.driven++; addFame(w, p, ACCLAIM.FAME * clamp(t / 1.5) * (hurt > 0 ? 0.5 : 1) * 0.05); }
  l.n++; l.seen = l.seen * TRAILS.KEEP + hurt * (1 - TRAILS.KEEP) * 10; l.told = Math.max(l.told * TRAILS.KEEP, l.seen); l.kind = worst(h);
}
/** Two people who meet trade what they remember of legs; a teller who has told it before tells it larger, and a listener takes the larger. */
export function tellLegs(w: NativeCivilization, a: NativePerson, b: NativePerson) {
  if (!TRAILS.on) return;
  const la = (a.legs ??= {}), lb = (b.legs ??= {}), u = (k: string, x: NativePerson, y: NativePerson) => (hash(`${w.descent.seed}:tell:${w.ticks}:${x.id}:${y.id}:${k}`) % 1000) / 1000;
  for (const k of new Set([...Object.keys(la), ...Object.keys(lb)])) {
    for (const [from, to] of [[la, lb], [lb, la]] as const) {
      const src = from[k]; if (!src || src.told <= 0) continue;
      const teller = from === la ? a : b, dare = ACCLAIM.on ? 1 + ACCLAIM.K * driveOf(teller) : 1;
      const told = Math.min(TRAILS.MONSTER * dare * Math.max(src.seen, 0.05), src.told * (1 + TRAILS.BOAST * dare * u(k, teller, from === la ? b : a)));
      if (ACCLAIM.on) { STATS.tells++; STATS.boastSum += dare; if (dare > 1.05) STATS.drivenTells++; if (src.n > 0) { const hearer = teller === a ? b : a; acclaimTo(w, hearer, teller, ACCLAIM.FAME * clamp(told) * 0.02); } }
      const dst = to[k] ?? (to[k] = { seen: 0, told: 0, n: 0, kind: src.kind });
      dst.told = dst.n > 0 ? Math.max(dst.told, dst.told + (told - dst.told) * TRAILS.TELL) : told; dst.kind = src.kind;
    }
  }
}
/** How much what the actor has heard or suffered on the leg puts them off the visit (1 = not at all). */
export const deterrence = (p: NativePerson, from: string, to: string) => { const l = p.legs?.[legKey(from, to)]; const d = l ? 1 / (1 + 4 * l.told) : 1; return ACCLAIM.on ? 1 - (1 - d) * (1 - clamp(ACCLAIM.DARE * driveOf(p))) : d; };

/** Read-time: legs whose told harm stands well above what anyone suffered on them, and what the story is about. */
export function tales(w: NativeCivilization) {
  const by = new Map<string, { seen: number[]; told: number[]; kind: Hazard }>();
  for (const p of w.people) if (p.diedAt === undefined && p.legs) for (const [k, l] of Object.entries(p.legs)) { const e = by.get(k) ?? { seen: [], told: [], kind: l.kind }; if (l.n > 0) e.seen.push(l.seen); e.told.push(l.told); by.set(k, e); }
  const mean = (x: number[]) => x.length ? x.reduce((a, b) => a + b, 0) / x.length : 0;
  return [...by.entries()].map(([leg, e]) => ({ leg, kind: e.kind, tellers: e.told.length, walkers: e.seen.length, seen: +mean(e.seen).toFixed(3), told: +mean(e.told).toFixed(3), ratio: +(mean(e.told) / Math.max(0.02, mean(e.seen))).toFixed(2) }))
    .sort((a, b) => b.ratio - a.ratio || (a.leg < b.leg ? -1 : 1));
}
