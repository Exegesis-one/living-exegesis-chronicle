// Capability probes (IAS framework): posited beings used as diagnostic instruments, never as species a world contains.
// A probe is a profile of capabilities, each 0..1, each costing energy. A world affords a probe when its food surplus covers the cost
// AND every capability the probe carries is paid for by something the world's record shows (a recurring pattern, evidence spread over
// places, a medium that outlasts a life...). A capability the world does not pay for is dead weight; the worst such gap is the binding constraint.
// Read-only, derived from a finished world and its fingerprint; stores nothing. Prices and thresholds are engine posits, stated here.
import type { NativeCivilization } from './native-civilization';
import { fingerprintOf, type Fingerprint } from './native-fingerprint';

export const CAPS = ['range', 'memory', 'lifespan', 'learning', 'bandwidth', 'manipulation', 'storage'] as const;
export type Cap = typeof CAPS[number];
export interface Probe { id: string; label: string; caps: Record<Cap, number> }
/** Energy price of a full level of each capability, as a share of one person's surplus (a posit; the brain and a long life are dear, a voice is cheap). */
export const PRICE: Record<Cap, number> = { range: 0.15, memory: 0.35, lifespan: 0.2, learning: 0.15, bandwidth: 0.08, manipulation: 0.15, storage: 0.07 };
/** A capability is paid for when the world's support for it reaches this share of the level carried. */
export const PAID = 0.6;
export const PROBES: Probe[] = [
  { id: 'archivist', label: 'long-lived archivist: low bandwidth, large external storage', caps: { range: .3, memory: .4, lifespan: .9, learning: .4, bandwidth: .2, manipulation: .6, storage: .9 } },
  { id: 'swarm', label: 'short-lived swarm: high bandwidth, almost no memory', caps: { range: .3, memory: .1, lifespan: .1, learning: .8, bandwidth: .9, manipulation: .3, storage: .1 } },
  { id: 'navigator', label: 'far-ranging navigator: small memory', caps: { range: .95, memory: .3, lifespan: .5, learning: .5, bandwidth: .4, manipulation: .4, storage: .3 } },
  { id: 'settled', label: 'settled thinker: large private memory, no storage', caps: { range: .1, memory: .9, lifespan: .6, learning: .6, bandwidth: .3, manipulation: .5, storage: 0 } },
];
const c01 = (x: number) => Math.max(0, Math.min(1, x));
/** Craft that outlives its maker without any text: the share of techniques held by the living that were learned from someone now dead (native-technique.ts, `from` is the teacher). Worlds baked without TECH record none, so they score 0 here. */
export function oralPersistence(w: NativeCivilization): number {
  const gone = new Set(w.people.filter(p => p.diedAt !== undefined).map(p => p.id)); let live = 0, thru = 0;
  for (const p of w.people) if (p.diedAt === undefined) for (const t of p.tech ?? []) { live++; if (t.from && gone.has(t.from)) thru++; }
  return live ? thru / live : 0;
}
/** What the world pays each capability, 0..1, and the surplus it has to spend. */
export function affordances(w: NativeCivilization, f: Fingerprint = fingerprintOf(w)) {
  const live = w.people.filter(p => p.diedAt === undefined), n = Math.max(1, live.length);
  const surplus = live.reduce((a, p) => a + (p.store ?? 0) * (p.health ?? 1), 0) / n; // what the living hold in store beyond the day, by their health
  const ev = w.lifeEvents ?? [], warn = ev.filter(e => e.kind === 'warn').length, wound = ev.filter(e => e.kind === 'wound').length;
  const keepLife = f.half.keep; // nominal life of a keeping, in worlds' spans; >1 means it outlasts the world so far
  const support: Record<Cap, number> = {
    range: c01(f.where * Math.min(1, f.sites / 6)),
    memory: c01((1 - f.drift.churn) * (1 - f.cost.broken) * 1.3),
    lifespan: c01(Math.max(Math.min(1, keepLife) * (1 - f.half.stale), oralPersistence(w) * 2)),
    learning: c01(f.drift.churn * 1.4 + f.drift.fire * 0.2),
    bandwidth: c01(warn / Math.max(1, warn + wound) * 2),
    manipulation: c01(f.acts.ways / 10 * 0.6 + Math.min(1, f.acts.crafts / 2) * 0.4),
    storage: c01(Math.min(1, f.acts.kept / 12) * Math.min(1, keepLife)),
  };
  return { surplus, support };
}
export interface Verdict { probe: string; ok: boolean; cost: number; afford: boolean; unpaid: Cap[]; binding: Cap | 'surplus' | null }
export function probeVerdict(p: Probe, a: ReturnType<typeof affordances>, scale: number): Verdict {
  const cost = CAPS.reduce((s, k) => s + PRICE[k] * p.caps[k], 0), afford = a.surplus / scale >= cost;
  const gaps = CAPS.map(k => ({ k, gap: p.caps[k] * PAID - a.support[k] })).filter(x => x.gap > 0).sort((x, y) => y.gap - x.gap);
  return { probe: p.id, ok: afford && !gaps.length, cost: +cost.toFixed(2), afford, unpaid: gaps.map(x => x.k), binding: !afford ? 'surplus' : gaps[0]?.k ?? null };
}
