// Spoken episodes are saved, but are never evidence in the world's objective history.
import type { AmnesiacState } from './amnesiac';
import type { EventKind, WorldEvent } from './events';

export type ConversationRecord = Omit<WorldEvent, 'kind'> & {
  recordType: 'conversation';
  originalKind: EventKind;
};

/** Old text-resolution records are real rulings; only non-resolving speech moves drawers. */
export function isConversationEvent(event: WorldEvent): boolean {
  return event.id.startsWith('text-visit-') || event.id.startsWith('visit-')
    || (event.id.startsWith('text-') && event.kind !== 'ruling' && !event.arbitration);
}

export function conversationRecord(event: WorldEvent): ConversationRecord {
  const { kind, ...rest } = event;
  return { ...rest, recordType: 'conversation', originalKind: kind };
}

/** Lossless, idempotent migration; unchanged books keep their original identity. */
const cleanLedgers = new WeakSet<WorldEvent[]>();
export function separateConversationHistory(s: AmnesiacState): AmnesiacState {
  const old = s.world?.events;
  if (!s.world || !old || cleanLedgers.has(old)) return s;
  if (!old.some(isConversationEvent)) { cleanLedgers.add(old); return s; }
  const archive = [...(s.conversationArchive ?? [])];
  const ids = new Set(archive.map(record => record.id));
  for (const event of old.filter(isConversationEvent)) {
    if (!ids.has(event.id)) { archive.push(conversationRecord(event)); ids.add(event.id); }
  }
  return { ...s, conversationArchive: archive, world: { ...s.world, events: old.filter(e => !isConversationEvent(e)) } };
}

export function recordConversation(s: AmnesiacState, record: ConversationRecord): AmnesiacState {
  const clean = separateConversationHistory(s);
  if (clean.conversationArchive?.some(r => r.id === record.id)) return clean;
  return { ...clean, conversationArchive: [...(clean.conversationArchive ?? []), record] };
}