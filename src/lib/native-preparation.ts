// What is gathered or killed is not always fit to eat as it is. Each kind carries what it is like to eat: a toxin of some
// kind (one that heat would break, one that water would carry off, one that sits in the skin, or one nothing she can do
// reaches), tough fibre, and how fast it spoils. These are read from the kind's own body (a small, unsheltered plant is
// the one that defends itself chemically, the same shelter that selected size in the radiation; a large body spoils
// slowly; the particular chemistry is a draw from the lineage), not given. A person eats it raw or prepares it, and the
// ways she can prepare it are only those her world's tools and places allow (water that runs or a vessel for leaching; an
// edge for pounding and peeling; a rack for drying; a vessel or soil for burying; a heat source for cooking, which no
// world has until one is recorded). She tries a way, is made sick or is not, and keeps what she learned for that kind;
// she leans toward what has worked for her and, less, toward what her neighbours do with the same kind, and sometimes
// tries something new. The sickness is a harm with its cause, so it can be told. Rates are bounded engine posits.
import { phenotypeOf } from './organism-phenotype';
import { varietyOf } from './organism-population';
import { hash, rng } from './library';
import type { NativeCivilization, NativePerson } from './native-civilization';
import { guardOf } from './native-expect';
import { hasEffect } from './native-ecology';
import { effectOf, take } from './native-intoxicant';
import { quarryOf, roleOf } from './native-foraging';

export const PREP = { on: false, EXPLORE: 0.12, COPY: 0.6, SICK: 0.12, /** how strongly a lesson learned on one food is tried on another with the same trouble (0: off) */ TRANSFER: 0 };
/** What is hard about a food, read from what it is: what is in it, how tough, how fast it goes, what it takes to get. Largest first. */
export type Trouble = 'bitter' | 'stringy' | 'spoils' | 'hunted';
export function troublesOf(w: NativeCivilization, ref: string): { t: Trouble; v: number }[] {
  const q = qualityOf(w, ref), role = roleOf(w, ref), out: { t: Trouble; v: number }[] = [];
  if (q.toxin >= 0.1) out.push({ t: 'bitter', v: q.toxin * 2 });
  if (q.fiber >= 0.4) out.push({ t: 'stringy', v: q.fiber });
  if (q.spoil >= 0.4) out.push({ t: 'spoils', v: q.spoil });
  if (role === 'game' || role === 'grub') out.push({ t: 'hunted', v: 0.35 });
  return out.sort((a, b) => b.v - a.v || (a.t < b.t ? -1 : 1));
}
/** How much a method answers a trouble in this food, from what each method does (EFFECT). */
export function cures(w: NativeCivilization, ref: string, t: Trouble, m: Method): number { const q = qualityOf(w, ref), e = EFFECT[m]; return t === 'bitter' ? (e.tox[q.type] ?? 0) : t === 'stringy' ? e.fiber : t === 'spoils' ? e.spoil : 0; }
/** A lesson: the way that once took a trouble out of a food, with the food it was learned on and when. Kept one per trouble: the compressed form of many meals. */
export interface Lesson { m: Method; on: string; at: number; n: number }
export type Toxin = 'labile' | 'soluble' | 'surface' | 'stable';
export interface Quality { toxin: number; type: Toxin; fiber: number; spoil: number }
export type Method = 'raw' | 'leach' | 'pound' | 'dry' | 'bury' | 'heat';
export const METHODS: Method[] = ['raw', 'leach', 'pound', 'dry', 'bury', 'heat'];
/** How well each method deals with each toxin, with tough fibre, and with spoiling. */
export const EFFECT: Record<Method, { tox: Partial<Record<Toxin, number>>; fiber: number; spoil: number }> = {
  raw: { tox: {}, fiber: 0, spoil: 0 }, leach: { tox: { soluble: 0.85, surface: 0.2 }, fiber: 0, spoil: 0 }, pound: { tox: { surface: 0.5 }, fiber: 0.6, spoil: 0 },
  dry: { tox: { labile: 0.3 }, fiber: 0, spoil: 0.8 }, bury: { tox: { soluble: 0.5, labile: 0.3 }, fiber: 0.2, spoil: 0.3 }, heat: { tox: { labile: 0.9, soluble: 0.3 }, fiber: 0.6, spoil: 0.6 },
};
const c01 = (x: number) => Math.max(0, Math.min(1, x));
const h01 = (w: NativeCivilization, id: string, k: string) => (hash(`${w.descent.seed}:eat:${id}:${k}`) % 1000) / 1000;
function qualityFrom(w: NativeCivilization, id: string, ph: NonNullable<ReturnType<typeof phenotypeOf>>): Quality {
  const c = ph.chem!, role = roleOf(w, id), hard = ph.s.support === 'mineralised' ? 0.8 : ph.s.support === 'fibrous' ? 0.6 : 0.2, tough = ph.s.surface === 'ridged' || ph.s.surface === 'scaled' || ph.s.surface === 'crusted' ? 0.2 : 0;
  const fiber = c01(0.1 + 0.5 * hard + tough - (ph.s.store === 'root' || ph.s.store === 'stem' ? 0.2 : 0) - (ph.s.fruit === 'fleshy' ? 0.15 : 0)) * (role === 'plant' ? 1 : 0.5);
  return { toxin: c01((c.toxic - 0.35) * 0.9), type: c.toxType, fiber, spoil: c01(0.05 + 0.35 * c.nutrient + 0.3 * c.sweet - 0.2 * hard) };
}
const qCache = new WeakMap<object, Map<string, Quality>>();
export function qualityOf(w: NativeCivilization, id: string, siteId?: string): Quality {
  // Where a site is given, what is in the kind is what the variety tended there is like (organism-population.ts); otherwise the lineage's.
  if (siteId) { const v = varietyOf(w, id, siteId); if (v?.chem) return qualityFrom(w, id, v); }
  let m = qCache.get(w.descent.radiation.nodes); if (!m) { m = new Map(); qCache.set(w.descent.radiation.nodes, m); }
  const hit = m.get(id); if (hit) return hit;
  const n = w.descent.radiation.nodes.find(x => x.id === id), role = roleOf(w, id), size = n?.traits.size ?? 0.5, coh = n?.traits.cohesion ?? 0.5;
  // Where the lineage has a body and a chemistry grown from its genes (organism-phenotype.ts), what is in it is read from those; else the older trait-based draw.
  const ph = phenotypeOf(w, id);
  if (ph?.chem) { const q = qualityFrom(w, id, ph); m.set(id, q); return q; }
  const roll = h01(w, id, 'tox'), t = h01(w, id, 'type');
  const toxin = role === 'plant' ? c01(0.5 * (1 - size) * (0.4 + 0.6 * roll)) : role === 'grub' ? 0.15 * roll : size < 0.3 ? 0.35 * roll : 0.05 * roll;
  const q: Quality = { toxin, type: t < 0.35 ? 'labile' : t < 0.65 ? 'soluble' : t < 0.9 ? 'surface' : 'stable', fiber: role === 'plant' ? c01(size * coh) : role === 'grub' ? 0.2 : 0.1, spoil: role === 'plant' ? 0.15 : c01(0.3 + 0.4 * (1 - size) + 0.2 * roll) };
  m.set(id, q); return q;
}
const yieldOf = (w: NativeCivilization, part: string) => w.descent.tools.find(t => t.process.includes(part))?.values['yield'] ?? 0;
/** The ways of preparing food this world's tools and this place allow. */
export function available(w: NativeCivilization, siteId: string): Method[] {
  const e = w.eco?.sites[siteId], container = yieldOf(w, 'container') >= 0.2;
  const out: Method[] = ['raw'];
  if (container || (e?.surface ?? 0) >= 0.2) out.push('leach');
  if (yieldOf(w, 'separating') >= 0.2) out.push('pound');
  if (yieldOf(w, 'interlaced') >= 0.1) out.push('dry');
  if (container || (e?.soil ?? 0) > 0.3) out.push('bury');
  if (hasEffect(w, siteId, 'warmth')) out.push('heat');
  return out;
}
const key = (kind: string, m: Method) => `${kind}|${m}`;
/** The way she prepares this kind: what has worked for her, what her neighbours do with it, sometimes something new. */
export function choose(w: NativeCivilization, p: NativePerson, kind: string, r: () => number): Method {
  const av = available(w, p.siteId); if (av.length === 1) return 'raw';
  const mates = w.people.filter(x => x.diedAt === undefined && x.id !== p.id && x.siteId === p.siteId && x.prep);
  const hard = PREP.TRANSFER ? troublesOf(w, kind)[0]?.t : undefined, lesson = hard ? p.lessons?.[hard] : undefined;
  const ws = av.map(m => { const s = p.prep?.[key(kind, m)]; let v = s ? 0.2 + 3 * (s.ok + 0.5) / (s.work + 1) : m === 'raw' ? 1 : PREP.EXPLORE;
    // Problem solving by likeness: what took this trouble out of another food is tried here before anything untried.
    if (lesson && lesson.m === m && (!s || s.work < 3)) v += PREP.TRANSFER * Math.min(1, 0.4 + 0.2 * lesson.n);
    if (mates.length) { const good = mates.filter(x => { const t = x.prep![key(kind, m)]; return t && t.work >= 2 && t.ok / t.work >= 0.7; }).length; v += PREP.COPY * good / mates.length * 3; }
    return v; });
  let x = r() * ws.reduce((a, b) => a + b, 0); for (let i = 0; i < av.length; i++) { x -= ws[i]!; if (x < 0) return av[i]!; } return av[av.length - 1]!;
}
export interface Meal { method: Method; sick: boolean; dose: number; mult: number }
/** Prepare and eat what was got. */
export function prepare(w: NativeCivilization, p: NativePerson, kind: string, r: () => number): Meal {
  const q = qualityOf(w, kind, p.siteId), m = choose(w, p, kind, r), ef = EFFECT[m];
  const dose = q.toxin * (1 - (ef.tox[q.type] ?? 0)) + 0.5 * q.spoil * (1 - ef.spoil) * 0.5;
  let sick = r() < dose * (1 - 0.8 * guardOf(p, `food:${kind}`)) * (PREP.SICK / 0.2);
  // At a mild dose of something that changes how one feels, the sickness that would have come is a high instead.
  const fx = sick || p.use?.[kind] ? effectOf(w, kind, q.toxin) : undefined; if (fx && (sick || r() < 0.5)) sick = !take(w, p, kind, fx);
  const s = ((p.prep ??= {})[key(kind, m)] ??= { work: 0, ok: 0 }); s.work++; if (!sick) s.ok++;
  // A meal that went well, prepared a way that answers what is hard about this food, teaches the lesson (or strengthens it).
  if (PREP.TRANSFER && !sick && m !== 'raw') for (const { t } of troublesOf(w, kind)) if (cures(w, kind, t, m) >= 0.5) { const L = (p.lessons ??= {}), l = L[t]; if (!l) L[t] = { m, on: kind, at: w.ticks, n: 1 }; else if (l.m === m) l.n++; else if (l.n <= 1) L[t] = { m, on: kind, at: w.ticks, n: 1 }; }
  (p.lastMeal ??= {})[kind] = { tick: w.ticks, method: m, sick, mult: 1 - 0.4 * q.fiber * (1 - ef.fiber), spoil: q.spoil * (1 - ef.spoil) };
  return { method: m, sick, dose, mult: 1 - 0.4 * q.fiber * (1 - ef.fiber) };
}
export const preparationReport = (w: NativeCivilization) => {
  const out: Record<string, { work: number; ok: number }> = {}; let people = 0;
  for (const p of w.people) { if (p.diedAt !== undefined || !p.prep) continue; people++; for (const [k, s] of Object.entries(p.prep)) { const m = k.split('|')[1]!; (out[m] ??= { work: 0, ok: 0 }); out[m]!.work += s.work; out[m]!.ok += s.ok; } }
  return { people, byMethod: out };
};
void rng; void quarryOf;
