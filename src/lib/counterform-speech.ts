// Speech preserves the form while access to its reason follows real witness/receipt edges.
import { characterName, chronicleYear, type AmnesiacState, type CharacterCard } from './amnesiac';
import { kinAge } from './kinship';
import { adoptedReplicators, type CounterformReplicator } from './replicators';
import { stageOf } from './counterform';
import { parseSpeech } from './speech';
import type { WorldEvent } from './events';

export type GriefVoice = 'young' | 'adult' | 'elder';
export interface GriefSpeech {
  id: string; phrase: string; body: string; voice: GriefVoice;
  knowledge: 'form' | 'reported' | 'remembered'; eventId?: string; sourceId?: string;
}
const SAYINGS = {
  scent: 'What is missing has room in the smoke.',
  sound: 'What is missing has room in the song.',
  aerial: 'What is missing has weight in the flight.',
  inscription: 'What is missing has room in the line.',
  water: 'What is missing has room in the water.',
  mechanical: 'What is missing has room in the movement.',
} as const;
/** A performance grammar, not a claim that an extra ritual/event took place. */
export const griefPhrase = (n: CounterformReplicator) => SAYINGS[n.payload.medium];
export function heldGriefForms(s: AmnesiacState, c: CharacterCard): CounterformReplicator[] {
  return adoptedReplicators(s, c).filter((n): n is CounterformReplicator => n.domain === 'counterform' && n.payload.species === 'grief' && n.communityId === c.communityId);
}
function witnessed(s: AmnesiacState, c: CharacterCard, e: WorldEvent): boolean {
  const ageThen = kinAge(c, s) - (chronicleYear(s.world?.ticks ?? 0) - e.year);
  return !!e.witnesses?.includes(c.id) && ageThen >= 8 && (e.tick === undefined || c.diedAt === undefined || c.diedAt > e.tick);
}
export function griefSpeech(s: AmnesiacState, c: CharacterCard, n: CounterformReplicator, explain = false, evidence = false): GriefSpeech {
  const age = kinAge(c, s), voice: GriefVoice = age < 25 ? 'young' : age < 55 ? 'adult' : 'elder';
  const phrase = griefPhrase(n), e = s.world?.events?.find(e => e.id === n.payload.incidentEventId);
  const position = c.cultural?.positions[n.id];
  const source = s.characters.find(p => p.id === position?.fromId);
  // Receipt must postdate the incident and precede the source's death. A parent alone is not a teacher.
  const received = !!e && !!source && !!position && position.tick <= (s.world?.ticks ?? 0) && witnessed(s, source, e)
    && chronicleYear(position.tick) >= e.year && (source.diedAt === undefined || position.tick < source.diedAt)
    && (c.kin?.bornYear === undefined || c.kin.bornYear <= chronicleYear(position.tick));
  const knowledge = e && witnessed(s, c, e) ? 'remembered' : voice !== 'young' && received ? 'reported' : 'form';
  const stage = stageOf(s, n);
  let reason = stage === 'rite' ? 'We keep it even when nobody can tell us why.' : 'I know the saying; I cannot give you its first reason.';
  if (knowledge === 'remembered' && e) {
    const author = s.characters.find(p => p.id === n.originPersonId);
    const remembered = e.text.replace(characterName(c, 0), 'I').replace(/[.!]+$/, '');
    reason = `I was there in year ${e.year}: ${remembered}.`;
    // Being present at the wound does not prove presence at the later performance.
    if (author?.id === c.id) reason += ' I made the form so we could carry that together.';
    else reason += ' That is what I remember; I cannot speak for every repetition since.';
  } else if (knowledge === 'reported' && source && e) {
    reason = `${characterName(source, 0)} passed it to me. They witnessed the ${e.kind}; I did not. I have that fragment, not their whole memory.`;
  } else if (source) reason = `${characterName(source, 0)} passed me the form. I do not know its first reason.`;
  const body = evidence ? reason : explain || voice !== 'young' ? `${phrase} ${reason}` : `${phrase} That is the saying we keep.`;
  return { id: n.id, phrase, body, voice, knowledge, ...(knowledge !== 'form' && e ? { eventId: e.id } : {}), ...(source ? { sourceId: source.id } : {}) };
}

/** Only cultural questions or a bounded press on the active saying can retrieve its reason. */
export function counterformInquiry(s: AmnesiacState, c: CharacterCard, asked: string, previousId?: string): GriefSpeech | undefined {
  if (['offer', 'threat', 'insult', 'request', 'trade', 'declaration', 'promise', 'confession'].includes(parseSpeech(asked).act)) return undefined;
  const q = asked.toLowerCase().replace(/[“”]/g, '').trim();
  const held = heldGriefForms(s, c);
  const named = held.find(n => q.includes(griefPhrase(n).toLowerCase().replace(/[.!]$/, '')));
  const active = held.find(n => n.id === previousId);
  const follow = !!active && /^(?:why|how do you know(?: that)?|who (?:taught|told|passed).*|where did (?:it|this|that).*|what (?:does (?:it|this|that) mean|was the origin)|tell me more)[?.!]*$/.test(q);
  const explicit = /^(?:what|which|tell me about)\b.*\b(?:sayings?|grief|customs?|traditions?|local practices)\b/.test(q)
    || /^how do (?:you|people here) (?:carry|cope with|remember)\b.*\b(?:loss|grief|dead|hardship)\b/.test(q);
  if (!named && !follow && !explicit) return undefined;
  const node = named ?? (follow ? active : held[0]);
  if (!node) return undefined;
  return griefSpeech(s, c, node, follow || !!named, /how do you know|who (?:taught|told|passed)|where did/.test(q));
}