// Greed and what it takes (default off, `GREED.on`). A want for goods that is never filled, in a place where those with more kin and more in hand can take from those with less, is how
// some come to keep others working for them. Each pass, in a place with enough people, the strongest (more kin here, more in store) whose own want for goods is high levy a share of
// what the weakest (few kin to stand with them, little in store, not their kin) hold: the more she wants, the more she takes; the more kin the weak one has here, the less. The weak
// resent it (a grudge, colder warmth). Nothing is named a master or a slave: `boundOf` reads it afterwards, as one whose recent losses are large and go chiefly to one other. Whether
// that frees the holders from getting their own food, and what they do with the freedom, is left to the ordinary working of the rest (DAYS occupation from need).
import type { NativeCivilization, NativePerson } from './native-civilization';
import { desiresOf } from './native-desire';
import { grudgeOf } from './native-grievance';
import { noteAct } from './native-works';

/** One note of it now and then, so a run of small levies does not drown the rest of what she does. */
export function ringOnce(p: NativePerson, t: number, kind: string, withId: string) { const r = (p.dayRing ??= []); if (r.some(x => x.kind === kind && t - x.t < 400)) return; r.push({ t, kind, with: withId }); if (r.length > 8) r.shift(); }
export const GREED = { on: false, LEVY: 0.25, HOLD: 12, EVERY: 8, MIN: 4, SHIELD: 0.3, FADE: 0.99, BOUND: 0.35, SHARE: 0.6 };
export const GSTATS = { levies: 0, taken: 0, holders: new Set<string>(), series: [] as { tick: number; bound: number; holders: number; gini: number }[] };
const c01 = (x: number) => Math.max(0, Math.min(1, x));
const kinHere = (p: NativePerson, here: NativePerson[]) => here.filter(q => q.id !== p.id && (q.parentIds?.includes(p.id) || p.parentIds?.includes(q.id) || (p.parentIds ?? []).some(id => q.parentIds?.includes(id)))).length;
const isKin = (p: NativePerson, q: NativePerson) => !!(q.parentIds?.includes(p.id) || p.parentIds?.includes(q.id) || (p.parentIds ?? []).some(id => q.parentIds?.includes(id)));

export function stepGreed(w: NativeCivilization, tick: number) {
  if (!GREED.on || tick % GREED.EVERY) return;
  const by = new Map<string, NativePerson[]>(); for (const p of w.people) if (p.diedAt === undefined) (by.get(p.siteId) ?? by.set(p.siteId, []).get(p.siteId)!).push(p);
  for (const p of w.people) if (p.taken) p.taken *= GREED.FADE;
  for (const p of w.people) if (p.levied) { for (const k of Object.keys(p.levied)) { p.levied[k] = p.levied[k]! * GREED.FADE; if (p.levied[k]! < 0.01) delete p.levied[k]; } }
  for (const here of by.values()) {
    if (here.length < GREED.MIN) continue; const adults = here.filter(p => (p as { born?: number }).born === undefined || tick - (p as { born?: number }).born! > 2000);
    const might = (p: NativePerson) => (p.store ?? 0) + 0.5 * kinHere(p, here), order = [...adults].sort((a, b) => might(b) - might(a)), holders = order.slice(0, Math.max(1, Math.floor(order.length / GREED.HOLD))).filter(s => desiresOf(w, s, here, adults).goods >= 0.25);
    // Each weak person falls to the one holder with most hold on her (their might, and any warmth she has for them), not to all of them: that is what lets her be bound to one.
    for (const v of adults) {
      if ((v.store ?? 0) < 0.1) continue; const reach = holders.filter(s => s.id !== v.id && !isKin(s, v) && might(v) <= 0.5 * might(s)); if (!reach.length) continue;
      const s = reach.reduce((b, c) => (might(c) + 2 * Math.max(0, (w.affinity ?? {})[`${v.id}>${c.id}`] ?? 0) > might(b) + 2 * Math.max(0, (w.affinity ?? {})[`${v.id}>${b.id}`] ?? 0) ? c : b)), g = desiresOf(w, s, here, adults).goods;
      const take = GREED.LEVY * g * (v.store ?? 0) * (1 - Math.min(0.9, GREED.SHIELD * kinHere(v, here))); if (take < 0.005) continue;
      v.store = (v.store ?? 0) - take; s.store = (s.store ?? 0) + take; s.taken = (s.taken ?? 0) + take; noteAct(s, 'collect', 0.5); v.levied = { ...(v.levied ?? {}), [s.id]: ((v.levied ?? {})[s.id] ?? 0) + take }; ringOnce(s, w.ticks, 'levy', v.id); ringOnce(v, w.ticks, 'levied', s.id); GSTATS.levies++; GSTATS.taken += take; GSTATS.holders.add(s.id);
      v.grudge = { ...(v.grudge ?? {}), [s.id]: c01(grudgeOf(v, s.id) + 0.05 * take) }; const aff = (w.affinity ??= {}); aff[`${v.id}>${s.id}`] = (aff[`${v.id}>${s.id}`] ?? 0) - 0.02 * take;
    }
  }
}
/** Read afterwards, never set: one whose recent losses are large and go chiefly to one other is bound to that other. */
export function boundOf(p: NativePerson): string | undefined {
  const L = p.levied; if (!L) return undefined; let tot = 0, top = '', tv = 0; for (const [k, v] of Object.entries(L)) { tot += v; if (v > tv) { tv = v; top = k; } }
  return tot >= GREED.BOUND && tv / tot >= GREED.SHARE ? top : undefined;
}
