// A gloss selects a fragment of speech, not a new fact or a replacement retrieval engine.
import { characterName, type AmnesiacState, type CharacterCard } from './amnesiac';
import type { ConversationMemory } from './dialogue';
import { dictionaryEntry } from './dictionary';
import { legalEscalation } from './jurisdiction';
import { tradeKit } from './resident-items';

export interface DialogueSpan { start: number; end: number; text: string; kind: 'person' | 'place' | 'thread' | 'word'; entityId?: string | undefined }
export interface GlossQuestion { id: string; label: string; question: string }
const lower = (s: string) => s.toLocaleLowerCase();
const wordChar = (s: string) => /[\p{L}\p{N}]/u.test(s);

/** Offsets always address the actual displayed reply, including repeated words. */
export function selectedSpan(reply: string, start: number, end: number): DialogueSpan | undefined {
  if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end > reply.length || start >= end) return undefined;
  while (start < end && /\s/.test(reply[start] ?? '')) start++;
  while (end > start && /\s/.test(reply[end - 1] ?? '')) end--;
  const text = reply.slice(start, end);
  if (!text || !/[\p{L}\p{N}]/u.test(text) || text.length > 160) return undefined;
  return { start, end, text, kind: 'word' };
}

export function dialogueSpans(s: AmnesiacState, c: CharacterCard, reply: string, memory?: ConversationMemory): DialogueSpan[] {
  const candidates: DialogueSpan[] = [];
  const mention = (text: string, kind: DialogueSpan['kind'], entityId?: string) => {
    if (text.length < 3) return;
    let at = lower(reply).indexOf(lower(text));
    while (at >= 0) {
      const end = at + text.length;
      if (!(at > 0 && wordChar(reply[at - 1] ?? '')) && !(end < reply.length && wordChar(reply[end] ?? ''))) candidates.push({ start: at, end, text: reply.slice(at, end), kind, entityId });
      at = lower(reply).indexOf(lower(text), at + text.length);
    }
  };
  for (const person of s.characters) mention(characterName(person, 0), 'person', person.id);
  for (const place of s.world?.communities ?? []) mention(place.name, 'place', place.id);
  const a = memory?.attention;
  if (a && memory?.reply === reply) {
    mention(a.object, 'thread', a.entityId);
    if (a.domain === 'work') {
      mention(a.subject, 'thread');
      for (const tool of tradeKit(a.subject).split(/,|\band\b/).map(x => x.trim()).filter(Boolean)) mention(tool, 'thread');
    }
  }
  for (const match of reply.matchAll(/\b[A-Za-z][A-Za-z'-]{2,}\b/g)) {
    if (match.index === undefined) continue;
    const entry = dictionaryEntry(match[0]);
    if (entry?.category && !['family', 'occupations'].includes(entry.category)) candidates.push({ start: match.index, end: match.index + match[0].length, text: match[0], kind: 'word' });
  }
  const priority = { person: 0, place: 1, thread: 2, word: 3 };
  candidates.sort((a, b) => priority[a.kind] - priority[b.kind] || (b.end - b.start) - (a.end - a.start) || a.start - b.start);
  const out: DialogueSpan[] = [];
  for (const span of candidates) {
    if (out.length >= 8) break;
    if (!out.some(x => span.start < x.end && span.end > x.start)) out.push(span);
  }
  return out.sort((a, b) => a.start - b.start);
}

export function glossQuestions(reply: string, span: DialogueSpan, memory?: ConversationMemory): GlossQuestion[] {
  if (reply.slice(span.start, span.end) !== span.text || !selectedSpan(reply, span.start, span.end)) return [];
  const phrase = span.text.replace(/[“”"\r\n]/g, ' ').replace(/\s+/g, ' ').trim();
  const out: GlossQuestion[] = [{ id: 'meaning', label: 'What do you mean?', question: `What do you mean by “${phrase}”?` }];
  if (span.kind === 'person' || span.kind === 'place') out.unshift({ id: 'where', label: span.kind === 'person' ? 'Where are they?' : 'Where is it?', question: `Where is ${phrase}?` });
  // Only the active evidence pointer may be pressed. A highlighted noun cannot pick a myth.
  const a = memory?.reply === reply ? memory.attention : undefined;
  const step = a?.trail[a.cursor];
  const anchored = a && step && [step.claim, step.ground ?? '', a.object, a.subject].some(t => lower(t).includes(lower(span.text)));
  if (anchored) {
    out.push({ id: 'evidence', label: 'How do you know?', question: 'How do you know that?' });
    const next = a.trail.find(n => n.id === step.nextId);
    if (!a.exhausted && next && legalEscalation(a.layer, next.layer)) out.push({ id: 'reason', label: 'Follow the reason', question: 'Why?' });
    if (a.domain === 'work') out.push({ id: 'origin', label: 'Who taught you?', question: 'Who taught you your work?' });
  }
  return out.slice(0, 4);
}