import type { AmnesiacState } from './amnesiac';
import type { Dispute } from './dispute';
import { speakersOf, type Council } from './council';
import { adoptedReplicators } from './replicators';
import { relevantEvents } from './objections';
import { culturalAccount } from './cultural-apparatus';
import { detectPhraseConflict, type PhraseRegime, type Utterance, type JudgmentForum } from './phrase-regimes';

/** The council inspects relevant held interpretations, not topic-matched folklore or universal truth scores. */
export function councilJurisdictions(s: AmnesiacState, d: Dispute) {
  return speakersOf(d).flatMap(id => {
    const c = s.characters.find(c => c.id === id);
    if (!c) return [];
    const events = new Set(relevantEvents(s, c, d.question.text).map(e => e.id));
    return adoptedReplicators(s, c).filter(n => n.origin.kind === 'event' && events.has(n.origin.eventId))
      .flatMap(n => { const a = culturalAccount(s, c, n.id); return a ? [a] : []; });
  });
}
export function councilRegisterConflict(s: AmnesiacState, d: Dispute, forum?: JudgmentForum) {
  const accounts = councilJurisdictions(s, d);
  const pairs = accounts.flatMap((a, i) => accounts.slice(i + 1).filter(b => a.residentId !== b.residentId && a.familyId === b.familyId)
    .map(b => detectPhraseConflict(a.utterance, b.utterance, [...a.warrant.supports, ...a.warrant.defeaters, ...b.warrant.supports, ...b.warrant.defeaters], forum)));
  return pairs;
}
/** Demarcation records a question's scope; it never discards speakers, adds a pledge or changes a ruling. */
export function demarcateCouncil(council: Council, regime: PhraseRegime, question: string): Council {
  if (council.jurisdiction?.regime === regime && council.jurisdiction.question === question) return council;
  return { ...council, jurisdiction: { regime, question, exclusive: false } };
}
export function inspectCouncilPhrase(utterance: Utterance, regime: PhraseRegime) {
  return { intent: utterance.intent, reception: regime, dislocated: utterance.intent !== regime };
}