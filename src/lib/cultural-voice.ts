import { type CulturalFragment } from './cultural-ecology';
import { type PhraseRegime } from './phrase-regimes';

/** A speech plan, not authored folklore, and never historical evidence. */
export function culturalVoice(fragment: CulturalFragment, audienceRegime: PhraseRegime) {
  const canExplain = fragment.reasonStrength >= 0.12 && fragment.knowledge !== 'form-only';
  return {
    carrierId: fragment.carrierId, fragmentId: fragment.id, subjectIds: Object.values(fragment.binding.roles),
    intent: fragment.regime, reception: audienceRegime, dislocated: fragment.regime !== audienceRegime,
    knowledge: canExplain ? fragment.knowledge : 'form-only' as const,
    originStatus: canExplain ? fragment.knowledge === 'witnessed' ? 'remembered' as const : 'attributed' as const : 'unknown' as const,
    availableOriginIds: canExplain ? [...fragment.originEventIds] : [],
    archivalOriginIds: [...fragment.originEventIds], arrow: fragment.arrow, modality: fragment.modality,
    relationSourceIds: canExplain ? [...fragment.relationSourceIds] : [],
    inferentialRole: canExplain ? 'reason' as const : fragment.medium === 'song' || fragment.medium === 'lullaby' ? 'signal' as const : 'fossil' as const,
    participatesInReasoning: canExplain,
  };
}
export function interpretiveDrift(ancestor: CulturalFragment, descendant: CulturalFragment) {
  if (ancestor.seedId !== descendant.seedId) return undefined;
  return { arrowChanged: ancestor.arrow !== descendant.arrow, modalityChanged: ancestor.modality !== descendant.modality,
    regimeChanged: ancestor.regime !== descendant.regime,
    referentsChanged: JSON.stringify(ancestor.binding.roles) !== JSON.stringify(descendant.binding.roles) };
}