// A concept as a constellation: not a relation between two things but the focal thing with whatever keeps turning up around it in this
// person's own scenes (the form of the table, people sitting there, food on it). Members are optional and fuzzy: none is required, each
// has a weight, and a kind of member (food, person, place) is a slot filled by whatever has filled it, so the table is a table without a
// turkey. What the thing is for is not assigned; it shows in what recurs. Her lens shapes it: a flexible mind takes a looser association
// as belonging, a sceptical one needs a firmer one, a retentive one keeps old scenes longer, and what she felt in the scene colours the
// whole. Read-time only, from her own contacts; nothing is saved and no history invented. Thresholds are bounded engine hypotheses.
import type { NativeCivilization, NativePerson, NativeReceipt } from './native-civilization';
import { nativeConcepts } from './native-civilization';
import { lensOf } from './native-inner';

export const CONSTELLATION = { SCENE_GAP: 90, MIN_N: 2, LIFT: 1.6, LIFT_OPEN: 0.5, LIFT_SKEPTIC: 0.6, MAX_MEMBERS: 6, MIN_SCENES: 4, HALF_LIFE: 6000 };
export interface Member { ref: string; kind: string; n: number; lift: number; weight: number; last: number }
export interface Constellation { focal: string; scenes: number; members: Member[]; /** the kinds that recur, with how many scenes held each: what the focal thing is, as she knows it */ slots: Record<string, number> }
interface Scene { site: string; tick: number; members: Set<string> }

/** Her scenes: runs of her own contacts at one place, each holding what was said of, and who was there. */
export function scenesOf(w: NativeCivilization, p: NativePerson): Scene[] {
  const mine = w.episodes.filter((e: NativeReceipt) => (e.actor === p.id || e.listener === p.id)).sort((a, b) => a.tick - b.tick), out: Scene[] = [];
  let cur: Scene | undefined;
  for (const e of mine) {
    const site = e.visitSiteId ?? e.siteId ?? w.people.find(x => x.id === e.actor)?.siteId ?? 'unknown';
    if (!cur || cur.site !== site || e.tick - cur.tick > CONSTELLATION.SCENE_GAP) { cur = { site, tick: e.tick, members: new Set([`site:${site}`]) }; out.push(cur); }
    cur.tick = e.tick; cur.members.add(e.referent); cur.members.add(e.actor === p.id ? e.listener : e.actor);
  }
  return out;
}
const kindOfRef = (w: NativeCivilization, ref: string) => ref.startsWith('site:') ? 'place' : w.people.some(x => x.id === ref) ? 'person' : nativeConcepts(w).get(ref)?.kind ?? 'thing';

/** What gathers round `focal` in her scenes: members whose company with it is stronger than chance (lift), recurring, and not older than her memory keeps. */
export function constellationOf(w: NativeCivilization, p: NativePerson, focal: string, scenes: Scene[] = scenesOf(w, p)): Constellation | undefined {
  const lens = lensOf(w, p), C = CONSTELLATION, theta = C.LIFT * (1 - C.LIFT_OPEN * (lens.openness - 0.5)) * (1 + C.LIFT_SKEPTIC * (lens.skepticism - 0.2));
  const N = scenes.length, withF = scenes.filter(s => s.members.has(focal)); if (N < C.MIN_SCENES * 2 || withF.length < C.MIN_SCENES) return undefined;
  const all = new Map<string, number>(), co = new Map<string, { n: number; last: number; w: number }>(), half = C.HALF_LIFE * (0.5 + lens.retention);
  for (const s of scenes) for (const m of s.members) all.set(m, (all.get(m) ?? 0) + 1);
  const now = w.ticks;
  for (const s of withF) for (const m of s.members) if (m !== focal) { const c = co.get(m) ?? { n: 0, last: 0, w: 0 }; c.n++; c.last = Math.max(c.last, s.tick); c.w += 0.5 ** ((now - s.tick) / half); co.set(m, c); }
  const members: Member[] = [];
  for (const [ref, c] of co) { if (c.n < C.MIN_N) continue; const lift = (c.n / withF.length) / ((all.get(ref) ?? 1) / N); if (lift >= theta) members.push({ ref, kind: kindOfRef(w, ref), n: c.n, lift, weight: c.w / withF.length, last: c.last }); }
  members.sort((a, b) => b.weight * Math.log1p(b.lift) - a.weight * Math.log1p(a.lift));
  const top = members.slice(0, C.MAX_MEMBERS), slots: Record<string, number> = {};
  for (const m of top) slots[m.kind] = (slots[m.kind] ?? 0) + m.n;
  return { focal, scenes: withF.length, members: top, slots };
}
