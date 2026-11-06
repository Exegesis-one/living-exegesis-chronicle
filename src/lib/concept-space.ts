// Layer 2 concept space: a frozen eight-axis ontological basis. Pure, deterministic, nothing saved.
// Each axis tracks one generating pressure (audited for independence); poles are -1 and +1.
// No vectors for any particular language or culture are authored here: callers supply them.

export const CONCEPT_DIMENSIONS = [
  'agency_locus',            // -1 distributed/stigmergic … +1 individual/focal
  'temporal_orientation',    // -1 cyclical/metabolic … +1 linear/punctual
  'relational_embeddedness', // -1 constitutive/non-severable … +1 alienable/severable
  'normative_ground',        // -1 attunement/debt-of-being … +1 rule liability
  'epistemic_warrant',       // -1 performed/oral … +1 inscribed/codified
  'ontological_boundary',    // -1 porous/animic … +1 mechanistic/inanimate substrate
  'spatial_scope',           // -1 indexical/site-bound … +1 abstract/universal
  'culpability_restitution', // -1 restorative rebalancing … +1 punitive retribution
] as const;
export type ConceptDimension = (typeof CONCEPT_DIMENSIONS)[number];
export type ConceptVector = Readonly<Record<ConceptDimension, number>>;
export type DimensionWeights = Partial<Record<ConceptDimension, number>>;

/** |value| at or above this is an articulated distinction; below NEUTRAL the axis is unmarked. */
export const ARTICULATED = 0.5, NEUTRAL = 0.2;

const clamp = (n: number) => (Number.isFinite(n) ? Math.max(-1, Math.min(1, n)) : 0);
export function conceptVector(values: Partial<Record<ConceptDimension, number>>): ConceptVector {
  const out = {} as Record<ConceptDimension, number>;
  for (const d of CONCEPT_DIMENSIONS) out[d] = clamp(values[d] ?? 0);
  return out;
}

/** Weighted RMS distance normalised to 0..1 (max per-axis gap is 2). */
export function categoryStrain(a: ConceptVector, b: ConceptVector, w: DimensionWeights = {}): number {
  let sum = 0, total = 0;
  for (const d of CONCEPT_DIMENSIONS) {
    const k = Math.max(0, w[d] ?? 1); total += k;
    sum += k * ((a[d] - b[d]) / 2) ** 2;
  }
  return total ? Math.sqrt(sum / total) : 0;
}

export interface ConceptCollision {
  strain: number;
  /** Native distinctions the gloss erases or inverts. */
  lost: ConceptDimension[];
  /** Distinctions the gloss forces onto an axis the native concept leaves unmarked. */
  invented: ConceptDimension[];
  /** Per-axis signed gap (contact − native). */
  gaps: ConceptVector;
}
export function collide(native: ConceptVector, contact: ConceptVector, w?: DimensionWeights): ConceptCollision {
  const lost: ConceptDimension[] = [], invented: ConceptDimension[] = [];
  const gaps = {} as Record<ConceptDimension, number>;
  for (const d of CONCEPT_DIMENSIONS) {
    const n = native[d], c = contact[d];
    gaps[d] = c - n;
    if (Math.abs(n) >= ARTICULATED && (Math.abs(c) < NEUTRAL || Math.sign(c) !== Math.sign(n))) lost.push(d);
    else if (Math.abs(n) < NEUTRAL && Math.abs(c) >= ARTICULATED) invented.push(d);
  }
  return { strain: categoryStrain(native, contact, w), lost, invented, gaps };
}

/** Nearest caller-supplied gloss; ties break by id so results never depend on input order. */
export function nearestGloss<T extends { id: string; vector: ConceptVector }>(native: ConceptVector, glosses: readonly T[], w?: DimensionWeights): { gloss: T; collision: ConceptCollision } | undefined {
  let best: { gloss: T; collision: ConceptCollision } | undefined;
  for (const g of glosses) {
    const collision = collide(native, g.vector, w);
    if (!best || collision.strain < best.collision.strain || (collision.strain === best.collision.strain && g.id < best.gloss.id)) best = { gloss: g, collision };
  }
  return best;
}
