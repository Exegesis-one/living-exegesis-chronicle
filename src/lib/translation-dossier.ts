// Observational translation-loss report. Pure read-time projection over existing community state;
// nothing is saved and no simulation system reads it. Native vectors come from the community's own
// schema weights; English glosses are fixed contact references, not authored local culture.
import type { AmnesiacState, Community } from './amnesiac';
import { CONCEPT_DIMENSIONS, conceptVector, nearestGloss, type ConceptDimension, type ConceptVector } from './concept-space';
import { schemaWeights, SCHEMA_KINDS, type SchemaKind } from './schemas';
import { livingTales } from './etiology';

/** Which way each schema pushes each axis; weights centred on an even split (0.25). */
const PUSH: Record<SchemaKind, Partial<Record<ConceptDimension, number>>> = {
  ecological: { agency_locus: -1, relational_embeddedness: -1, ontological_boundary: -1, temporal_orientation: -1, normative_ground: -1 },
  contractual: { agency_locus: 1, normative_ground: 1, epistemic_warrant: 1, relational_embeddedness: 1, culpability_restitution: 1 },
  purifying: { ontological_boundary: -1, culpability_restitution: -1, spatial_scope: -1 },
  lineage: { temporal_orientation: -1, relational_embeddedness: -1, spatial_scope: -1, epistemic_warrant: -1 },
};
const GAIN = 6;
export function nativeProfile(s: AmnesiacState, g: Community): ConceptVector {
  const w = schemaWeights(s, g), out: Partial<Record<ConceptDimension, number>> = {};
  for (const k of SCHEMA_KINDS) for (const [d, sign] of Object.entries(PUSH[k]) as [ConceptDimension, number][])
    out[d] = (out[d] ?? 0) + (w[k] - 0.25) * sign * GAIN;
  return conceptVector(out);
}

/** English everyday glosses a reader reaches for; contact references only. */
export const ENGLISH_GLOSSES = [
  { id: 'commodity', label: 'a thing one owns and may sell', vector: conceptVector({ agency_locus: 0.6, temporal_orientation: 0.4, relational_embeddedness: 0.8, normative_ground: 0.5, epistemic_warrant: 0.4, ontological_boundary: 0.8, spatial_scope: 0.5, culpability_restitution: 0.3 }) },
  { id: 'property', label: 'a building held by title', vector: conceptVector({ agency_locus: 0.5, temporal_orientation: 0.5, relational_embeddedness: 0.7, normative_ground: 0.7, epistemic_warrant: 0.8, ontological_boundary: 0.7, spatial_scope: 0.3, culpability_restitution: 0.5 }) },
  { id: 'word', label: 'a plain dictionary word', vector: conceptVector({ agency_locus: 0.3, temporal_orientation: 0.3, relational_embeddedness: 0.4, normative_ground: 0.3, epistemic_warrant: 0.9, ontological_boundary: 0.5, spatial_scope: 0.9, culpability_restitution: 0 }) },
] as const;

export const DIMENSION_LABEL: Record<ConceptDimension, string> = {
  agency_locus: 'who acts (shared vs one person)', temporal_orientation: 'time (returning vs one-way)', relational_embeddedness: 'ties (unbreakable vs severable)',
  normative_ground: 'what binds (attunement vs rules)', epistemic_warrant: 'how it is known (told vs written)', ontological_boundary: 'what is alive (porous vs inert)',
  spatial_scope: 'reach (this ground vs anywhere)', culpability_restitution: 'repairing harm (rebalancing vs punishment)',
};

export interface TranslationDossier { gloss: string; strain: number; lost: ConceptDimension[]; invented: ConceptDimension[]; native: ConceptVector; stories: { title: string; text: string; provenance: string }[] }
export function translationDossier(s: AmnesiacState, g: Community, prefer?: 'commodity' | 'property' | 'word'): TranslationDossier | undefined {
  const native = nativeProfile(s, g);
  const pool = prefer ? ENGLISH_GLOSSES.filter(x => x.id === prefer) : ENGLISH_GLOSSES;
  const hit = nearestGloss(native, pool); if (!hit) return undefined;
  const stories = livingTales(s, g).slice(0, 3).map(t => ({ title: `Why ${t.phenomenon.what} ${t.phenomenon.verb}`, text: t.current.split(/(?<=\.)\s/)[0] ?? t.current, provenance: `Living tale of ${g.name} · ${t.versions.length} recorded version${t.versions.length === 1 ? '' : 's'} · not established cause` }));
  return { gloss: hit.gloss.label, strain: hit.collision.strain, lost: hit.collision.lost, invented: hit.collision.invented, native, stories };
}
export { CONCEPT_DIMENSIONS };

/** The vernacular sound-word at the front of a generated name ("JarGlazed Glazed jar" → "JarGlazed"). */
export function vernacularOf(name: string): string | undefined {
  const [head, ...rest] = name.trim().split(/\s+/);
  if (!head || !rest.length || !/^[A-Z][a-z]+(?:[A-Z][a-z]+)?$/.test(head)) return undefined;
  if (rest.some(w => w.toLowerCase() === head.toLowerCase())) return undefined;
  return head.length > 2 ? head : undefined;
}
