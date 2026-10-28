import type { AmnesiacState, Citation } from './amnesiac';
import { calculateIntelligibility, playerCommunity, type IntelligibilityResult, type SemanticConflict } from './community-text';
import { recordWorldEvent } from './events';
import { conversationRecord, recordConversation } from './conversation-archive';
import type { WorldEvent } from './events';
export interface TextInteraction { communities: [string, string]; score: number; degreeLabel: string; conflicts: SemanticConflict[]; unstable: boolean; contact?: boolean }
export function interactionBetween(s: AmnesiacState, a?: string, b?: string): IntelligibilityResult | undefined {
  if (!a || !b || a === b) return undefined;
  const A = s.world?.communities.find(g => g.id === a), B = s.world?.communities.find(g => g.id === b);
  return A && B ? calculateIntelligibility(A, B) : undefined;
}
export function recordTextInteraction(s: AmnesiacState, a: string, b: string, id: string, text: string, citation: Citation, witnesses: string[] = [], resolution = false): AmnesiacState {
  const result = interactionBetween(s, a, b); if (!result || !s.world) return s;
  const conflicts = result.semanticFalseMatches.filter(c => c.dangerLevel === 'dangerous');
  // Detect rather than assume translation: naming a word AND both meanings is an explicit clarification.
  const explained = conflicts.every(c => text.toLowerCase().includes(c.word.toLowerCase()) && text.toLowerCase().includes(c.meaningInA.toLowerCase()) && text.toLowerCase().includes(c.meaningInB.toLowerCase()));
  const unstable = resolution && conflicts.length > 0 && !explained;
  const event: WorldEvent = { id: `text-${id}`, tick: s.world.ticks, year: Math.floor(s.world.ticks / 12) + 1, kind: resolution ? 'ruling' : 'trade', text,
    citation, motifs: ['memory'], settlementId: a, witnesses,
    textInteraction: { communities: [a, b], score: result.score, degreeLabel: result.degreeLabel, conflicts, unstable, contact: false } };
  return resolution ? recordWorldEvent(s, event) : recordConversation(s, conversationRecord(event));
}
export function recordVisitInteraction(s: AmnesiacState, communityId: string, text: string, citation: Citation, residentId: string): AmnesiacState {
  const home = playerCommunity(s), id = `visit-${residentId}-${s.journal.length}-${s.conversationArchive?.length ?? 0}`;
  const witnesses = [s.characters[0]?.id ?? 'player', residentId];
  if (home && home.id !== communityId) return recordTextInteraction(s, home.id, communityId, id, text, citation, witnesses);
  if (!s.world) return s;
  return recordConversation(s, conversationRecord({ id: `text-${id}`, tick: s.world.ticks, year: Math.floor(s.world.ticks / 12) + 1, kind: 'trade', text, citation, motifs: ['memory'], settlementId: communityId, witnesses }));
}