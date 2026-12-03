import type { NativeCivilization } from './native-civilization';

/** The player's notebook is separate from the world's history. An entry is
 * created only from a statement actually shown or an object actually inspected. */
export interface PlayNote {
  id: string;
  kind: 'person' | 'object';
  subjectId: string;
  speakerId?: string;
  title: string;
  text: string;
  tick: number;
  sourceIds: string[];
}

export interface PlayLead {
  id: string;
  eventId: string;
  targetId: string;
  targetName: string;
  question: string;
}

export interface PlayRapportEntry { openness: number; topics: Record<string, number> }
export type PlayRapport = Record<string, PlayRapportEntry>;
export type PlayDisclosure = 'open' | 'measured' | 'guarded';

const bounded = (value: number) => Math.max(-1, Math.min(1, value));

/** Player-side impressions are separate from recorded world history. */
export function parsePlayRapport(raw: string | null): PlayRapport {
  if (!raw) return {};
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
    return Object.fromEntries(Object.entries(value).flatMap(([personId, entry]) => {
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return [];
      const old = entry as Record<string, unknown>, rawTopics = old['topics'];
      const topics = rawTopics && typeof rawTopics === 'object' && !Array.isArray(rawTopics)
        ? Object.fromEntries(Object.entries(rawTopics).filter((x): x is [string, number] => typeof x[1] === 'number' && Number.isFinite(x[1])).map(([id, n]) => [id, bounded(n)]))
        : {};
      return [[personId, { openness: typeof old['openness'] === 'number' && Number.isFinite(old['openness']) ? bounded(old['openness']) : 0, topics }]];
    }));
  } catch { return {}; }
}

/** Record only the player's actual follow-up and the NPC's resulting disclosure level. */
export function rememberPlayRapport(rapport: PlayRapport, personId: string, topicId: string, level: PlayDisclosure): PlayRapport {
  const old = rapport[personId] ?? { openness: 0, topics: {} };
  const change = level === 'open' ? 0.12 : level === 'measured' ? 0.05 : -0.1;
  const topicChange = level === 'open' ? 0.16 : level === 'measured' ? 0.08 : -0.15;
  const topics = { ...old.topics };
  delete topics[topicId];
  topics[topicId] = bounded((old.topics[topicId] ?? 0) + topicChange);
  const boundedTopics = Object.fromEntries(Object.entries(topics).slice(-32));
  return { ...rapport, [personId]: { openness: bounded(old.openness + change), topics: boundedTopics } };
}

/** Offer a follow-up only to another living participant in an event cited by the note. */
export function leadsFromNote(world: NativeCivilization, note: PlayNote): PlayLead[] {
  if (note.kind !== 'person' || !note.speakerId) return [];
  const leads: PlayLead[] = [];
  const seen = new Set<string>();
  for (const sourceId of note.sourceIds) {
    const event = world.episodes.find(e => e.id === sourceId);
    if (!event || (event.actor !== note.speakerId && event.listener !== note.speakerId)) continue;
    const targetId = event.actor === note.speakerId ? event.listener : event.actor;
    if (seen.has(targetId)) continue;
    const target = world.people.find(p => p.id === targetId && p.diedAt === undefined);
    if (!target) continue;
    seen.add(targetId);
    leads.push({
      id: `${note.id}:${event.id}:${target.id}`,
      eventId: event.id,
      targetId: target.id,
      targetName: target.name,
      question: `Ask ${target.name} what they remember about this encounter.`,
    });
    if (leads.length === 3) break;
  }
  return leads;
}

/** Same observation at the same recorded tick is one entry, not a growing pile
 * of duplicates when a player asks the same thing again. */
export function rememberPlayNote(notes: readonly PlayNote[], note: PlayNote): PlayNote[] {
  if (!note.text.trim()) return [...notes];
  const at = notes.findIndex(n => n.id === note.id);
  if (at < 0) return [...notes, note];
  if (notes[at]?.text === note.text) return [...notes];
  return notes.map((n, i) => i === at ? note : n);
}

/** Tolerate the small notebook written by the first play-shell prototype, and
 * reject malformed or unobserved storage rather than presenting it as knowledge. */
export function parsePlayNotes(raw: string | null): PlayNote[] {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    return value.flatMap((entry, index): PlayNote[] => {
      if (!entry || typeof entry !== 'object') return [];
      const old = entry as Record<string, unknown>;
      if (typeof old['id'] === 'string' && typeof old['who'] === 'string' && typeof old['line'] === 'string') {
        return [{ id: `legacy:${old['id']}`, kind: 'person', subjectId: old['id'], speakerId: old['id'], title: old['who'], text: old['line'], tick: 0, sourceIds: [] }];
      }
      if (typeof old['id'] !== 'string' || typeof old['text'] !== 'string' || !old['text'].trim() || typeof old['title'] !== 'string' || typeof old['subjectId'] !== 'string') return [];
      if (old['kind'] !== 'person' && old['kind'] !== 'object') return [];
      return [{
        id: old['id'], kind: old['kind'], subjectId: old['subjectId'], title: old['title'], text: old['text'],
        tick: typeof old['tick'] === 'number' && Number.isFinite(old['tick']) ? old['tick'] : 0,
        sourceIds: Array.isArray(old['sourceIds']) ? old['sourceIds'].filter((x): x is string => typeof x === 'string') : [],
        ...(typeof old['speakerId'] === 'string' ? { speakerId: old['speakerId'] } : {}),
      }];
    }).filter((note, index, all) => all.findIndex(n => n.id === note.id) === index || index === 0);
  } catch { return []; }
}

export const playNotebookKey = (seed: number) => `exegesis:notebook:${seed}`;
export const playRapportKey = (seed: number) => `exegesis:rapport:${seed}`;
