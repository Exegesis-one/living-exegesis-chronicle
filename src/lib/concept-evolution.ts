// Three-vector concept drift: Bedrock (pre-contact), Contact (the imported gloss), Current (lived use).
// Pure and deterministic; callers own persistence and must supply real contact events as steps.
import { CONCEPT_DIMENSIONS, conceptVector, type ConceptDimension, type ConceptVector } from './concept-space';

/** Per-axis resistance in 0..1: 1 never moves, 0 adopts the other side's value fully per unit exposure. */
export type TranslationResistance = Readonly<Record<ConceptDimension, number>>;
export function resistance(values: Partial<Record<ConceptDimension, number>>, fallback = 0.5): TranslationResistance {
  const out = {} as Record<ConceptDimension, number>;
  for (const d of CONCEPT_DIMENSIONS) { const v = values[d] ?? fallback; out[d] = Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : fallback; }
  return out;
}

export interface ConceptEvolution { bedrock: ConceptVector; contact: ConceptVector; current: ConceptVector }

/**
 * One exposure of strength `exposure` (0..1). Drift is symmetric: native use moves toward the gloss
 * through its own resistance, and the gloss as locally used moves back toward native use through
 * `contactResistance`, so the imported word is also reshaped. Bedrock never changes.
 */
export function driftStep(e: ConceptEvolution, exposure: number, native: TranslationResistance, contactResistance: TranslationResistance): ConceptEvolution {
  const x = Number.isFinite(exposure) ? Math.max(0, Math.min(1, exposure)) : 0;
  const cur: Partial<Record<ConceptDimension, number>> = {}, con: Partial<Record<ConceptDimension, number>> = {};
  for (const d of CONCEPT_DIMENSIONS) {
    const a = e.current[d], b = e.contact[d];
    cur[d] = a + x * (1 - native[d]) * (b - a);
    con[d] = b + x * (1 - contactResistance[d]) * (a - b);
  }
  return { bedrock: e.bedrock, contact: conceptVector(con), current: conceptVector(cur) };
}

/** Pairs whose joint articulation supports an institution neither pole sustains alone. */
export const COMPLEMENTARY_PAIRS: readonly (readonly [ConceptDimension, ConceptDimension])[] = [
  ['agency_locus', 'relational_embeddedness'],
  ['temporal_orientation', 'epistemic_warrant'],
  ['normative_ground', 'culpability_restitution'],
  ['ontological_boundary', 'spatial_scope'],
];
/** Institutional capacity 0..1: mean articulation of complementary pairs, rewarding held tension (opposite signs). */
export function institutionalCapacity(v: ConceptVector): number {
  let sum = 0;
  for (const [a, b] of COMPLEMENTARY_PAIRS) sum += Math.abs(v[a] - v[b]) / 2 * Math.min(1, (Math.abs(v[a]) + Math.abs(v[b])));
  return sum / COMPLEMENTARY_PAIRS.length;
}
/** Current capacity minus the stronger parent's; positive means the hybrid supports something new. */
export function innovationSurplus(e: ConceptEvolution): number {
  return institutionalCapacity(e.current) - Math.max(institutionalCapacity(e.bedrock), institutionalCapacity(e.contact));
}
