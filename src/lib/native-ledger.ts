// What each person has been through with each thing, kept as she went: how often it was there where she was, when she
// first and last was near it, where, when it was the food in the place while she worked and ate, and when she worked on
// it itself. Everyone at a place where a contact happens senses what is there; nothing is assigned, and the record is
// the only source of what she can later say of a word (native-account.ts). No random draws. Derived from the contact
// stream, so it is not part of the fold and does not touch any rng stream.
import type { NativeCivilization, NativePerson, NativeReceipt } from './native-civilization';

export interface Seen { n: number; t0: number; t1: number; at: Record<string, number>; fed: number; work: number; ok: number; /** how often it turned on her when she went after it */ turned?: number | undefined }
export const flags = { worth: true };
/** What a thing has come to matter to her, from her own record: how much it has been there, and above all that it fed her and that she worked on it. What matters is what she turns to naming and speaking of first; a thing that never mattered still gets its turn (BASE). */
export const BASE = 0.15, W_SEEN = 0.15, W_FED = 0.8, W_WORK = 0.6;
export const worthOf = (p: NativePerson, ref: string) => { const s = p.ledger?.[ref]; return s ? W_SEEN * Math.log1p(s.n) + W_FED * Math.log1p(s.fed) + W_WORK * Math.log1p(s.work) : 0; };
/** One draw, whatever the list (so the stream is the same as picking evenly). */
export const CURIOUS = { on: true, shift: 0.7, teach: 0.15, novel: 0.12 };
/** How much she is free to wonder about things: settled (secure, open) and fed. Turns attention from what matters to what is familiar and still unnamed. */
export const curiosity = (openness: number, security: number, fed: boolean) => CURIOUS.on ? Math.min(1, Math.max(0, openness * security)) * (fed ? 1 : 0.3) : 0;
export function pickWorthy<T extends string>(xs: readonly T[], p: NativePerson, u: number, cur = 0, prior?: (k: string) => number): T | undefined {
  if (!xs.length) return undefined; if (!flags.worth) return xs[Math.floor(u * xs.length)];
  const ws = xs.map(k => BASE + (1 - CURIOUS.shift * cur) * worthOf(p, k) + CURIOUS.shift * cur * 0.4 * Math.log1p(p.ledger?.[k]?.n ?? 0) + (prior ? prior(k) : 0)); let x = u * ws.reduce((a, b) => a + b, 0);
  for (let i = 0; i < xs.length; i++) { x -= ws[i]!; if (x < 0) return xs[i]; } return xs[xs.length - 1];
}
import { noteFirst } from './native-journey';
export const ledgerOf = (p: NativePerson) => (p.ledger ??= {});
export const cloneLedger = (l: Record<string, Seen> | undefined) => l && Object.fromEntries(Object.entries(l).map(([k, s]) => [k, { ...s, at: { ...s.at } }]));

/** One contact at `site`: everyone there senses what is present (not what is gone); those who took part also take note of what fed them and of what they worked on. */
export function sense(w: NativeCivilization, site: string, env: readonly string[], gone: readonly string[], fare: readonly string[], e: NativeReceipt) {
  const here = (p: NativePerson) => p.diedAt === undefined && (p.siteId === site || p.id === e.actor || p.id === e.listener), goneSet = new Set(gone), fareSet = new Set(fare), fed = e.success && e.outcome > 0;
  for (const p of w.people) {
    if (!here(p)) continue; const led = ledgerOf(p), took = p.id === e.actor || p.id === e.listener;
    for (const k of env) {
      if (goneSet.has(k)) continue; const s = (led[k] ??= { n: 0, t0: w.ticks, t1: w.ticks, at: {}, fed: 0, work: 0, ok: 0 });
      if (s.at[site] === undefined) noteFirst(w, p, site, k);
      s.n++; s.t1 = w.ticks; s.at[site] = (s.at[site] ?? 0) + 1;
      if (took) { if (fed && fareSet.has(k)) s.fed++; if (k === e.referent) { s.work++; if (e.success) s.ok++; } }
    }
  }
}
