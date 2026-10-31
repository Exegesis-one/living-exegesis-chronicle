// Phrase regimes describe standards of judgment, NOT the four dialogue retrieval scopes.
export type PhraseRegime = 'causal' | 'covenant' | 'civic' | 'mythic' | 'elegiac' | 'exchange';
export type GroundKind = 'observation' | 'mechanism' | 'agreement' | 'enactment' | 'participation' | 'consequence' | 'lineage' | 'observance' | 'loss' | 'testimony' | 'offer' | 'receipt';
export type InferentialRole = 'reason' | 'justification' | 'warning' | 'ritual' | 'signal' | 'contagion' | 'fossil';
export type Modality = 'possible' | 'probable' | 'actual' | 'necessary' | 'obligatory' | 'sacred';
export const PHRASE_REGIMES: Readonly<Record<PhraseRegime, { readonly grounds: readonly GroundKind[]; readonly defeaters: readonly GroundKind[] }>> = {
  causal: { grounds: ['observation', 'mechanism'], defeaters: ['observation', 'mechanism'] },
  covenant: { grounds: ['agreement', 'enactment'], defeaters: ['agreement', 'enactment'] },
  civic: { grounds: ['participation', 'consequence'], defeaters: ['participation', 'consequence'] },
  mythic: { grounds: ['lineage', 'observance'], defeaters: ['lineage', 'observance'] },
  elegiac: { grounds: ['loss', 'testimony'], defeaters: ['loss', 'testimony'] },
  exchange: { grounds: ['offer', 'receipt', 'agreement'], defeaters: ['receipt', 'agreement'] },
};
export interface Utterance {
  readonly id: string;
  readonly form: string;
  readonly speakerId: string;
  readonly subjectId: string;
  /** Exact relation being evaluated; a shared topic alone is not shared evidence. */
  readonly claimId: string;
  readonly intent: PhraseRegime;
  readonly reception?: PhraseRegime;
  readonly inferentialRole: InferentialRole;
  readonly participatesInReasoning: boolean;
  readonly modality: Modality;
}
export interface PhraseGround {
  readonly id: string;
  readonly claimId: string;
  readonly subjectId: string;
  readonly kind: GroundKind;
  readonly stance: 'supports' | 'defeats';
  readonly sourceId: string;
  readonly provenance: 'recorded' | 'witnessed' | 'reported';
}
/** No noun guessing: identical forms can be warnings, mourning or ritual. */
export function phraseMatch(utterance: Utterance, regime: PhraseRegime): boolean {
  return utterance.intent === regime;
}
export type WarrantVerdict = 'supported' | 'defeated' | 'contested' | 'unknown' | 'not-inferential';
export function evaluatePhrase(utterance: Utterance, grounds: readonly PhraseGround[]): {
  verdict: WarrantVerdict; supports: readonly PhraseGround[]; defeaters: readonly PhraseGround[];
} {
  if (!utterance.participatesInReasoning) return { verdict: 'not-inferential', supports: [], defeaters: [] };
  const rules = PHRASE_REGIMES[utterance.intent];
  const relevant = grounds.filter(g => g.claimId === utterance.claimId && g.subjectId === utterance.subjectId && g.sourceId.trim().length > 0);
  const supports = relevant.filter(g => g.stance === 'supports' && rules.grounds.includes(g.kind));
  const defeaters = relevant.filter(g => g.stance === 'defeats' && rules.defeaters.includes(g.kind));
  return { verdict: supports.length && defeaters.length ? 'contested' : defeaters.length ? 'defeated' : supports.length ? 'supported' : 'unknown', supports, defeaters };
}
export interface JudgmentForum {
  readonly regime: PhraseRegime;
  readonly exclusive: boolean;
  /** Explicit exclusion of a party's grounds, not merely different vocabulary. */
  readonly rejectedGroundIds: readonly string[];
}
export interface PhraseConflict {
  readonly kind: 'different-subjects' | 'ordinary-disagreement' | 'plural-registers' | 'differend';
  readonly excludedSpeakerIds: readonly string[];
  readonly dislocatedSpeakerIds: readonly string[];
}
export function detectPhraseConflict(a: Utterance, b: Utterance, grounds: readonly PhraseGround[], forum?: JudgmentForum): PhraseConflict {
  const utterances = [a, b];
  const dislocatedSpeakerIds = [...new Set(utterances.filter(u => u.reception !== undefined && u.reception !== u.intent).map(u => u.speakerId))];
  if (a.subjectId !== b.subjectId) return { kind: 'different-subjects', excludedSpeakerIds: [], dislocatedSpeakerIds };
  const excludedSpeakerIds = forum?.exclusive ? [...new Set(utterances.filter(u => u.intent !== forum.regime && grounds.some(g =>
    g.claimId === u.claimId && g.subjectId === u.subjectId && g.sourceId.trim().length > 0 &&
    PHRASE_REGIMES[u.intent].grounds.includes(g.kind) && forum.rejectedGroundIds.includes(g.id)
  )).map(u => u.speakerId))] : [];
  return {
    kind: excludedSpeakerIds.length ? 'differend' : a.intent === b.intent && a.claimId === b.claimId ? 'ordinary-disagreement' : 'plural-registers',
    excludedSpeakerIds, dislocatedSpeakerIds,
  };
}