// Language as a move in a shared activity, not an association between isolated words.
import type { AmnesiacState, CharacterCard } from './amnesiac';
import type { ConversationMemory } from './dialogue';
import type { Mind } from './mind';
import { activityOf, type Activity } from './pastime';

export type PresenceMove = 'permission' | 'accept' | 'reason' | 'next' | 'leave';
export interface SharedPresence { activity: Activity; allowed: boolean; accepted: boolean }
const normal = (text: string) => text.toLowerCase().replace(/[’‘]/g, "'").replace(/[.!?]+$/, '').trim();

/** Direction matters: joining you is not recruiting you to join me. */
export function presenceMove(text: string, shared?: SharedPresence): PresenceMove | undefined {
  const t = normal(text);
  if (/^(?:(?:can|could|may|might) i|would you mind (?:if i|me)|is it (?:all right|okay|ok) (?:if i|to)|let me)\s+(?:join you|sit (?:here|with you|beside you)|stand (?:here|with you|beside you)|stay (?:here|with you)|keep you company|watch(?: you)?|walk (?:along|with you)|help(?: you)?(?: with (?:this|that|your work))?)$/.test(t)
    || /^would you mind me (?:joining you|sitting (?:here|with you)|keeping you company|watching you)$/.test(t)
    || /^(?:could|can|shall) we (?:spend some time together|sit together|walk together)$/.test(t)
    || /^(?:mind if i|do you mind if i) (?:join you|sit here|stay here|watch)$/.test(t)
    || /^(?:i'd like to|i would like to) (?:join you|keep you company|sit with you)$/.test(t)) return 'permission';
  if (!shared) return undefined;
  if (/^(?:why|why not|why is that|why can't i|why can i|why do you say that)$/.test(t)) return 'reason';
  if (/^(?:what now|now what|what (?:shall|should|can) (?:i|we) do|how can i help|what are we doing)$/.test(t)) return 'next';
  if (/^(?:no(?: thanks)?|not now|i'll leave|i will leave|i'm leaving|bye|goodbye|farewell)$/.test(t)) return 'leave';
  if (/^(?:yes|yes please|okay|ok|sure|all right|alright|i will|i'll stay|i will stay|i'll join you|i sit down|i stand beside you)$/.test(t)) return 'accept';
  return undefined;
}

export function presenceReply(s: AmnesiacState, c: CharacterCard, m: Mind, text: string, prior?: ConversationMemory): { body: string; shared?: SharedPresence } | undefined {
  const saved = prior?.presence;
  const move = presenceMove(text, saved);
  if (!move) return undefined;
  if (move === 'leave') return { body: saved?.accepted ? 'Go safely. I’ll stay here a while.' : 'All right. Another time, perhaps.' };
  const activity = saved?.activity ?? activityOf(s, c);
  const allowed = saved?.allowed ?? ((c.bonds?.['player'] ?? 0) + (prior?.mood ?? 0) >= 0 && m.temperament !== 'irritable');
  const shared: SharedPresence = { activity, allowed, accepted: saved?.accepted ?? false };
  const working = activity.working;
  if (move === 'reason') return { body: allowed ? working ? 'You can keep me company, but I need room to work. Watching is safer until you know the tools.' : 'I’m taking a little time here. Company need not cost either of us anything.' : 'I want some space just now. That is not a bargain or a judgement on you.', shared };
  if (move === 'accept') return { body: allowed ? working ? 'Stay where you can see, clear of the tools. What would you like me to explain?' : `Then stay with me by ${activity.place}. We can talk, or just take a quiet moment.` : 'I asked for space. Please respect that.', shared: { ...shared, accepted: allowed } };
  if (move === 'next') return { body: !allowed ? 'For now, give me some space.' : working ? 'Watch first. Ask about a step you do not understand; we can decide what you could help with.' : `I’m ${activity.doing}. There is no task you have to perform to stay. What brings you here?`, shared };
  return { body: !allowed ? 'Not just now. I would rather be on my own.' : working ? 'You can stay and watch, but keep clear of the tools. Were you offering a hand, or wanting company?' : `Yes, there’s room by ${activity.place}. I’m ${activity.doing}; you needn’t do anything to join me.`, shared };
}

/** Incomplete understanding stays incomplete; don't pretend lexical proximity answers the speaker. */
export function situatedFallback(s: AmnesiacState, c: CharacterCard, m: Mind, asked: string): string[] {
  const a = activityOf(s, c);
  const question = /\?|^(?:who|what|where|when|why|how|can|could|would|will|is|are|do|does)\b/i.test(asked.trim());
  const purpose = question ? 'Are you asking me to do something, or asking what I know?' : 'Are you telling me what happened, or asking something of me?';
  return m.temperament === 'irritable'
    ? [`I’m ${a.doing}. Tell me what you need from me, plainly.`, `I haven’t understood your point. ${purpose}`]
    : [`I haven’t quite understood what you mean. ${purpose}`, `I’m ${a.doing}, but I’m listening. What would you like from me?`];
}