// Dispositions of a native person come from the SAME heritable substrate that evolution acted on.
// The genome is the ten OrganismTraits vector of the evolved sapient lineage (harvest, ingestion,
// mobility, branching, cohesion, sensing, memory, manipulation, flexibility, size): the loci that
// radiateClades varied generation by generation. How faithfully they are copied comes from the
// ancestral cell's own core (descent.origin.ancestor.core: the copy fidelity the IAS inheritance
// channel gave the first glob, and the redundancy of its templates): a locus fails to copy with
// chance (1 - fidelity) * (1 - redundancy) + a floor, and a failure shifts it by up to +-0.12, the
// same step the radiation uses. A founder is the lineage's trait vector carried through a number of
// such copy generations (standing variation); a clone is a copy of one parent; a sexual child takes
// each locus from one of two parents (recombination, which the world's recorded exchange origin makes
// meaningful), each with the same copy error. A life then leans on how a trait is EXPRESSED
// (`plastic`, +-0.3): injury, scarcity, warmth and gathering, most strongly in early life, relaxing
// slowly; a child also begins with a trace of its parents' state. Disposition = genome + plasticity.
// What each trait does for a person (native-kinship.ts) and every rate here: engine posits.
import type { NativeCivilization, NativePerson } from './native-civilization';
import type { OrganismTraits } from './descent-types';
import { hash } from './library';

export const LOCI = ['harvest', 'ingestion', 'mobility', 'branching', 'cohesion', 'sensing', 'memory', 'manipulation', 'flexibility', 'size'] as const satisfies readonly (keyof OrganismTraits)[];
export type Locus = typeof LOCI[number];
const clamp = (x: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
const u = (tag: string) => (hash(tag) % 100000) / 100000;
const idx = (l: Locus) => LOCI.indexOf(l);

/** Chance a locus fails to copy faithfully, from the first cell's core (the IAS inheritance channel's fidelity and its templates' redundancy). */
export function copyError(w: NativeCivilization): number {
  const core = w.descent.origin.ancestor?.core;
  return clamp(((1 - (core?.fidelity ?? 0.9)) * (1 - (core?.redundancy ?? 0)) + 0.01), 0.01, 0.5);
}
const copyLocus = (g: number, tag: string, err: number) => u(`${tag}:fail`) < err ? { v: clamp(g + (u(`${tag}:step`) - 0.5) * 0.24), changed: true } : { v: g, changed: false };

// The sapient node is looked up for every birth and copy; the lineage list is thousands long, so it is found once per list.
const sapientMemo = new WeakMap<object, ReturnType<typeof findSapient>>();
const findSapient = (w: NativeCivilization) => { const rad = w.descent.radiation; return rad.nodes.find(n => n.id === rad.sapientId); };
const sapientOf = (w: NativeCivilization) => { const ns = w.descent.radiation.nodes; if (sapientMemo.has(ns)) return sapientMemo.get(ns); const n = findSapient(w); sapientMemo.set(ns, n); return n; };
/** The lineage's own trait vector: the sapient node radiation produced. */
export function lineageGenome(w: NativeCivilization): number[] {
  const t = sapientOf(w)?.traits;
  return LOCI.map(l => t?.[l] ?? 0.5);
}
/** Copy generations behind a founder: the sapient lineage's own depth in the descent (engine posit: each founder carries that many generations of private copy error, so deeper lineages hold more standing variation). */
export function founderGenerations(w: NativeCivilization): number {
  return Math.max(1, sapientOf(w)?.generation ?? 24);
}
/** Founders: the lineage's vector after standing variation (the lineage's depth in copy generations of its own errors). */
export const FOUNDER_SPREAD = 0.14;
export function ensureGenome(w: NativeCivilization, p: NativePerson) {
  if (!p.genes) { const err = copyError(w), K = founderGenerations(w); p.genes = lineageGenome(w).map((g, i) => { let v = g; for (let k = 0; k < K; k++) v = copyLocus(v, `${w.descent.seed}:founder:${p.id}:${i}:${k}`, err).v; return v; }); }
  if (!p.plastic && p.bornAt === undefined) { const e = w.eco?.sites[p.siteId], stress = e ? Math.min(1, e.pred + e.pain + e.dirt) : 0.3, s = w.descent.seed; p.plastic = LOCI.map((_, i) => +((hash(`${s}:early:${p.id}:${i}`) % 2000 / 1000 - 1) * FOUNDER_SPREAD * (0.3 + stress)).toFixed(3)); } // a founder's early life: what pressed on the place she grew in, and her own luck of it (engine posit: bounded spread)
  p.plastic ??= LOCI.map(() => 0);
  return p as NativePerson & { genes: number[]; plastic: number[] };
}
/** How strongly a trait is expressed in this person now: genome as expressed after this life so far. */
export const disposition = (p: { genes?: number[] | undefined; plastic?: number[] | undefined }, locus: Locus) => clamp((p.genes?.[idx(locus)] ?? 0.5) + (p.plastic?.[idx(locus)] ?? 0));

/** What a trait does in daily life. The evolved lineage is selected to extremes (sapience needs cohesion, sensing, memory, manipulation high), so absolute values would make everyone alike: a person acts on how far they stand from their own lineage's norm (x2.5), over a share of the norm itself, so worlds still differ by what evolved and people by their own copies and lives. Engine posit. */
export function express(w: NativeCivilization, p: NativePerson, locus: Locus) {
  const L = lineageGenome(w)[idx(locus)] ?? 0.5;
  return clamp(0.35 * L + 0.65 * (0.5 + 2.5 * (disposition(p, locus) - L)));
}
/** A child's genome: a copy of the one parent (clone), or each locus from one of two (recombination); every locus may fail to copy. `changed` counts the failures. */
export function inheritGenome(w: NativeCivilization, parents: NativePerson[], childId: string): { genes: number[]; changed: number } {
  const gs = parents.map(p => ensureGenome(w, p).genes), err = copyError(w);
  let changed = 0;
  const genes = LOCI.map((_, i) => { const from = gs[hash(`${childId}:from:${i}`) % gs.length]?.[i] ?? 0.5, c = copyLocus(from, `${childId}:locus:${i}`, err); if (c.changed) changed++; return c.v; });
  return { genes, changed };
}
/** A child starts with a trace of how its parents were doing: the early environment, carried. */
export function inheritPlasticity(parents: NativePerson[]): number[] {
  const n = Math.max(1, parents.length);
  const base = LOCI.map((_, i) => 0.3 * parents.reduce((a, p) => a + (p.plastic?.[i] ?? 0), 0) / n);
  const mood = parents.reduce((a, p) => a + (p.mood ?? 0), 0) / n, health = parents.reduce((a, p) => a + (p.health ?? 1), 0) / n;
  base[idx('sensing')] = (base[idx('sensing')] ?? 0) + (mood < 0 ? 0.05 : -0.02); base[idx('flexibility')] = (base[idx('flexibility')] ?? 0) + (health < 0.6 ? -0.04 : 0.02);
  return base;
}
/** Lean on how a trait is expressed; the young are far more open to it. */
export function lean(w: NativeCivilization, p: NativePerson, locus: Locus, amount: number) {
  const q = ensureGenome(w, p), young = p.bornAt !== undefined && w.ticks - p.bornAt < 400 ? 2.5 : 1;
  q.plastic[idx(locus)] = clamp((q.plastic[idx(locus)] ?? 0) + amount * young, -0.3, 0.3);
}
export function relax(p: NativePerson) { if (p.plastic) p.plastic = p.plastic.map(x => x * 0.99); }
/** A readable account of one person's traits and what has bent them. */
export const temperamentText = (p: NativePerson) => LOCI.map(l => `${l} ${disposition(p, l).toFixed(2)}${p.plastic && Math.abs(p.plastic[idx(l)] ?? 0) > 0.03 ? ((p.plastic[idx(l)] ?? 0) > 0 ? ' (raised by life)' : ' (lowered by life)') : ''}`).join(', ');
