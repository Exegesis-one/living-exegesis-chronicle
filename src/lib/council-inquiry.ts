import type { AmnesiacState, CharacterCard } from './amnesiac';
import type { Dispute } from './dispute';
import type { ConversationMemory } from './dialogue';
import { groundsFor } from './council';
import { contextualAnswer, inquiryOf, shortPress, type ContextAnswer, type ConversationContext, type ExplanationStep } from './conversation-context';
import { ledgerOf } from './events';
import { jurisdictionOf } from './jurisdiction';

/** A hearing's attention is its contested claim, not the speaker's whole autobiography. */
export function councilInquiry(s: AmnesiacState, c: CharacterCard, d: Dispute, text: string, prior?: ConversationMemory): ContextAnswer | undefined {
  const t = text.toLowerCase().trim();
  const selected = jurisdictionOf(text, prior?.attention);
  if (selected?.scope === 'DiscourseEpistemicScope' && selected.operation === 'warrant') return contextualAnswer(s, c, text, prior);
  const caseQuestion = shortPress(t) || /\b(evidence|proof|prove|remember|claim|right|lose|matter|boundary|witness|reason|why|how do you know)\b/.test(t);
  if (!caseQuestion) return undefined;
  const previous = prior?.attention;
  if (previous?.domain === 'case' && shortPress(t)) return contextualAnswer(s, c, text, prior);
  const pool = groundsFor(s, c, d);
  // Only episodes explicitly identified by the dispute, or sharing its concrete subject,
  // are evidence of this case. A broad shared domain is insufficient.
  const stop = new Set(['among', 'holds', 'rightful', 'claim', 'their', 'which', 'would', 'should', 'question', 'about', 'what', 'does', 'from', 'with', 'have', 'been']);
  const words = d.question.text.toLowerCase().match(/[a-z]{4,}/g)?.filter(w => !stop.has(w)) ?? [];
  const events = ledgerOf(s);
  const evidence = pool.find(g => g.eventId && events.some(e => e.id === g.eventId && words.some(w => e.text.toLowerCase().split(/[^a-z]+/).includes(w))));
  const claim = pool.find(g => g.key.startsWith('claim:')) ?? pool.find(g => g.key.startsWith('trade:'));
  const check = pool.find(g => g.key.startsWith('check:'));
  const steps: ExplanationStep[] = [];
  const inquiry = inquiryOf(text, 'meaning');
  const factual = inquiry === 'evidence' || /\bremember|witness\b/.test(t);
  if (!factual && claim) steps.push({ id: claim.key, claim: claim.text, layer: 'personal', certainty: 'interpretation', nextId: evidence?.key ?? check?.key });
  if (evidence) steps.push({ id: evidence.key, claim: evidence.text, layer: 'personal', certainty: events.find(e => e.id === evidence.eventId)?.witnesses?.includes(c.id) ? 'observed' : 'reported', cite: evidence.citation?.cite, eventId: evidence.eventId, nextId: check?.key });
  if (check) steps.push({ id: check.key, claim: check.text, layer: 'material', certainty: 'unknown' });
  const step = steps[0];
  const context: ConversationContext = { subject: d.question.text, object: d.question.text.replace(/[?.!]+$/, ''), entityId: d.questionId, domain: 'case', scope: 'HistoricalCivicScope', inquiry, depth: 0, layer: step?.layer ?? 'material', certainty: factual && !evidence ? 'unknown' : step?.certainty ?? 'unknown', exhausted: factual && !evidence, trail: steps, cursor: 0, question: text };
  return { body: factual && !evidence ? `I have no independent witness or record establishing this particular claim. ${check?.text ?? 'We must establish the facts before deciding.'}` : step?.claim ?? 'I cannot establish this claim from the evidence we have.', context, step, intent: 'case-inquiry' };
}