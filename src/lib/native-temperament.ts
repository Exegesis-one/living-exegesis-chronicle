// Dispositions of a native person: contingent, not assigned. A person has a GENOME (six loci) and a
// history that bends it. The founders' genomes are drawn around the evolved sapient lineage's own
// traits (so they descend from the same biology and so from the IAS); a child's is recombined from
// two parents, or copied from the one parent of a clone with a rare mutation (so "identical at
// first"). Over a life, PLASTICITY shifts each locus's expression: injury, scarcity, warmth and
// hard seasons lean on it, most strongly in early life, and it slowly relaxes. A child also starts
// with a trace of its parents' state at its birth. What a person is disposed to at any moment is
// genome + plasticity; mood and everything downstream (native-kinship.ts) is read through it.
// Loci, the trait each founder mean is drawn from, every rate here: engine posits, not research.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { hash } from './library';

export const LOCI = ['sociability', 'resilience', 'vigor', 'appetite', 'volatility', 'boldness'] as const;
export type Locus = typeof LOCI[number];
const L = { sociability: 0, resilience: 1, vigor: 2, appetite: 3, volatility: 4, boldness: 5 } as const;
const clamp = (x: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
const u = (tag: string) => (hash(tag) % 100000) / 100000;

/** Where founders' loci centre: the sapient lineage's traits (descended), else the middle. */
export function speciesMeans(w: NativeCivilization): number[] {
  const rad = w.descent.radiation, node = rad.nodes.find(n => n.id === rad.sapientId);
  const t = node?.traits;
  if (!t) return LOCI.map(() => 0.5);
  return [t.cohesion, t.flexibility, t.mobility, (t.harvest + t.ingestion) / 2, t.sensing, 1 - t.memory * 0.5].map(x => clamp(x, 0.15, 0.85));
}

/** Founders' genome, drawn once from their id; later people carry theirs from birth. */
export function ensureGenome(w: NativeCivilization, p: NativePerson) {
  if (!p.genes) { const m = speciesMeans(w); p.genes = LOCI.map((_, i) => clamp((m[i] ?? 0.5) + (u(`${w.descent.seed}:gene:${p.id}:${i}`) - 0.5) * 0.5)); }
  p.plastic ??= LOCI.map(() => 0);
  return p as NativePerson & { genes: number[]; plastic: number[] };
}
/** The disposition at a locus now: genome as expressed after this life so far. */
export const disposition = (p: { genes?: number[]; plastic?: number[] }, locus: Locus) => clamp((p.genes?.[L[locus]] ?? 0.5) + (p.plastic?.[L[locus]] ?? 0));

/** Genome of a child: recombined from two parents, or a copy of the one (a clone), each with a rare small drift. */
export function inheritGenome(w: NativeCivilization, parents: NativePerson[], childId: string, mutate: boolean): number[] {
  const gs = parents.map(p => ensureGenome(w, p).genes);
  if (gs.length === 1) {
    const g = [...(gs[0] ?? [])]; // identical at first; a mutation changes exactly one locus
    if (mutate) { const i = hash(`${childId}:locus`) % g.length; g[i] = clamp((g[i] ?? 0.5) + (u(`${childId}:shift`) - 0.5) * 0.4); }
    return g;
  }
  return LOCI.map((_, i) => clamp((gs[hash(`${childId}:from:${i}`) % gs.length]?.[i] ?? 0.5) + (u(`${childId}:drift:${i}`) - 0.5) * 0.08));
}
/** A child starts with a trace of how its parents were doing: the early environment, carried. */
export function inheritPlasticity(parents: NativePerson[]): number[] {
  const n = Math.max(1, parents.length);
  const base = LOCI.map((_, i) => 0.3 * parents.reduce((a, p) => a + (p.plastic?.[i] ?? 0), 0) / n);
  const mood = parents.reduce((a, p) => a + (p.mood ?? 0), 0) / n, health = parents.reduce((a, p) => a + (p.health ?? 1), 0) / n;
  base[L.volatility] = (base[L.volatility] ?? 0) + (mood < 0 ? 0.05 : -0.02); base[L.resilience] = (base[L.resilience] ?? 0) + (health < 0.6 ? -0.04 : 0.02);
  return base;
}
/** Lean on a locus; the young are far more open to it. */
export function lean(w: NativeCivilization, p: NativePerson, locus: Locus, amount: number) {
  const q = ensureGenome(w, p), young = p.bornAt !== undefined && w.ticks - p.bornAt < 400 ? 2.5 : 1;
  q.plastic[L[locus]] = clamp((q.plastic[L[locus]] ?? 0) + amount * young, -0.3, 0.3);
}
export function relax(p: NativePerson) { if (p.plastic) p.plastic = p.plastic.map(x => x * 0.99); }
/** A readable account of one person's dispositions and what has bent them. */
export const temperamentText = (p: NativePerson) => LOCI.map(l => `${l} ${disposition(p, l).toFixed(2)}${p.plastic && Math.abs(p.plastic[L[l]] ?? 0) > 0.03 ? ((p.plastic[L[l]] ?? 0) > 0 ? ' (raised by life)' : ' (lowered by life)') : ''}`).join(', ');
