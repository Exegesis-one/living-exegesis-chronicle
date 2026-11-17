// What each person has been through with each thing, kept as she went: how often it was there where she was, when she
// first and last was near it, where, when it was the food in the place while she worked and ate, and when she worked on
// it itself. Everyone at a place where a contact happens senses what is there; nothing is assigned, and the record is
// the only source of what she can later say of a word (native-account.ts). No random draws. Derived from the contact
// stream, so it is not part of the fold and does not touch any rng stream.
import type { NativeCivilization, NativePerson, NativeReceipt } from './native-civilization';

export interface Seen { n: number; t0: number; t1: number; at: Record<string, number>; fed: number; work: number; ok: number }
export const ledgerOf = (p: NativePerson) => (p.ledger ??= {});
export const cloneLedger = (l: Record<string, Seen> | undefined) => l && Object.fromEntries(Object.entries(l).map(([k, s]) => [k, { ...s, at: { ...s.at } }]));

/** One contact at `site`: everyone there senses what is present (not what is gone); those who took part also take note of what fed them and of what they worked on. */
export function sense(w: NativeCivilization, site: string, env: readonly string[], gone: readonly string[], fare: readonly string[], e: NativeReceipt) {
  const here = (p: NativePerson) => p.diedAt === undefined && (p.siteId === site || p.id === e.actor || p.id === e.listener), goneSet = new Set(gone), fareSet = new Set(fare), fed = e.success && e.outcome > 0;
  for (const p of w.people) {
    if (!here(p)) continue; const led = ledgerOf(p), took = p.id === e.actor || p.id === e.listener;
    for (const k of env) {
      if (goneSet.has(k)) continue; const s = (led[k] ??= { n: 0, t0: w.ticks, t1: w.ticks, at: {}, fed: 0, work: 0, ok: 0 });
      s.n++; s.t1 = w.ticks; s.at[site] = (s.at[site] ?? 0) + 1;
      if (took) { if (fed && fareSet.has(k)) s.fed++; if (k === e.referent) { s.work++; if (e.success) s.ok++; } }
    }
  }
}
