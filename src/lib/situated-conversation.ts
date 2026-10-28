// Language as a move in a shared activity, not an association between isolated words.
import type { AmnesiacState, CharacterCard } from './amnesiac';
import type { ConversationMemory } from './dialogue';
import type { Mind } from './mind';
import { activityOf, type Activity } from './pastime';
import { workMethod } from './work-method';

export type PresenceMove = 'permission' | 'accept' | 'reason' | 'next' | 'leave' | 'hand' | 'company' | 'craftwhy' | 'invite' | 'purpose' | 'free';
/** prompt: the open choice the resident last put to the player, so a short answer resolves it. */
export interface SharedPresence { activity: Activity; allowed: boolean; accepted: boolean; prompt?: 'hand-or-company' | undefined; helping?: boolean | undefined; invitation?: string | undefined; purpose?: string; freely?: boolean }
const normal = (text: string) => text.toLowerCase().replace(/[’‘]/g, "'").replace(/[.!?]+$/, '').trim();
const invitation = (t: string) => t.match(/\b(?:would you like|do you want|will you|could we|shall we|let's)\s+(?:to\s+)?(?:go\s+)?(hunting|fishing|foraging|gathering|walking|hunt|fish|forage|gather|walk)\b/)?.[1];

/** Direction matters: joining you is not recruiting you to join me. */
export function presenceMove(text: string, shared?: SharedPresence): PresenceMove | undefined {
  const t = normal(text);
  if (invitation(t)) return 'invite';
  if (shared?.invitation) {
    if (/^(?:i want to|i hope to|to|because i want to)\s+(?:increase|improve|help|replenish|fill|build up|add to)\b/.test(t)) return 'purpose';
    if (/^(?:nothing(?: in return)?|no(?:thing| payment| debt| charge)|for free|freely|it's a gift)$/.test(t)) return 'free';
  }
  if (shared) {
    // Answers to the open "a hand, or company?" choice, and help offers once presence exists.
    if (/^(?:(?:i(?:'m| am| was)? )?(?:offering )?a hand|(?:to )?help(?: you)?|(?:can|could|may|shall|let) (?:i|me) (?:help|lend a hand|give you a hand)(?: you)?(?: with (?:this|that|it|your work))?|i(?:'d| would) like to help(?: you)?|i(?:'ll| will) help(?: you)?|i want to help(?: you)?|both)$/.test(t)) return 'hand';
    if (/^(?:(?:just |only )?(?:company|for company|wanting company|keep you company|to (?:watch|sit|talk))|(?:i'll |i will |i'd rather )?just (?:watch|sit|listen))$/.test(t) && shared.prompt === 'hand-or-company') return 'company';
    if (shared.activity.working && /^why (?:do|did|must|should) you (?:do (?:it|that|this)|work)(?: (?:that|this|like that) way| like that| so)?$|^why (?:that|this) way$|^why like that$|^why do it (?:that|this) way$/.test(t)) return 'craftwhy';
  }
  if (/^(?:(?:can|could|may|might) i|would you mind (?:if i|me)|is it (?:all right|okay|ok) (?:if i|to)|let me)\s+(?:join you|sit (?:here|with you|beside you)|stand (?:here|with you|beside you)|stay (?:here|with you)|keep you company|watch(?: you)?|walk (?:along|with you)|help(?: you)?(?: with (?:this|that|your work))?)$/.test(t)
    || /^would you mind me (?:joining you|sitting (?:here|with you)|keeping you company|watching you)$/.test(t)
    || /^(?:could|can|shall) we (?:spend some time together|sit together|walk together)$/.test(t)
    || /^(?:mind if i|do you mind if i) (?:join you|sit here|stay here|watch)$/.test(t)
    || /^(?:i'd like to|i would like to) (?:join you|keep you company|sit with you)$/.test(t)) return 'permission';
  if (!shared) return undefined;
  if (/^(?:why|why not|why is that|why can't i|why can i|why do you say that)$/.test(t)) return 'reason';
  if (/^(?:what now|now what|what (?:shall|should|can) (?:i|we) do(?: next)?|how can i help|what are we doing)$/.test(t)) return 'next';
  if (/^(?:no(?: thanks)?|not now|i'll leave|i will leave|i'm leaving|bye|goodbye|farewell)$/.test(t)) return 'leave';
  if (/^(?:yes|yes please|okay|ok|sure|all right|alright|i will|i'll stay|i will stay|i'll join you|i sit down|i stand beside you)$/.test(t)) return 'accept';
  return undefined;
}

export function presenceReply(s: AmnesiacState, c: CharacterCard, m: Mind, text: string, prior?: ConversationMemory): { body: string; shared?: SharedPresence } | undefined {
  const saved = prior?.presence;
  const move = presenceMove(text, saved);
  if (!move) return undefined;
  if (move === 'leave') return { body: saved?.accepted ? 'Go safely. I’ll stay here a while.' : 'All right. Another time, perhaps.' };
  const proposed = move === 'invite' ? invitation(normal(text)) : saved?.invitation;
  const activity = move === 'invite' && proposed ? { place: 'the surrounding ground', doing: proposed, working: true } : saved?.activity ?? activityOf(s, c);
  const allowed = saved?.allowed ?? ((c.bonds?.['player'] ?? 0) + (prior?.mood ?? 0) >= 0 && m.temperament !== 'irritable');
  const shared: SharedPresence = { ...saved, activity, allowed, accepted: move === 'invite' ? false : saved?.accepted ?? false, invitation: proposed };
  const working = activity.working;
  const trade = (c.entries.find(e => e.field === 'Occupation')?.value ?? '').toLowerCase();
  const w = workMethod(trade);
  if (move === 'invite') return { body: allowed ? `You mean ${proposed} together, not giving me something you already have? I could consider it. What do you hope we will bring back?` : `Not today. I cannot leave what I am doing for ${proposed}.`, shared };
  if (move === 'purpose') return { body: allowed ? 'More supplies would help. We would still have to find them; talking has not filled either of our stores. Would you expect a share, or are you offering your time freely?' : 'I understand your aim, but I have not agreed to go.', shared: { ...shared, purpose: text } };
  if (move === 'free') return { body: allowed ? 'Thank you. Your time, then, not a gift of goods. We can discuss where to look before deciding to set out.' : 'Thank you for offering, but my answer is still no.', shared: { ...shared, freely: true } };
  if (shared.invitation && (move === 'next' || move === 'accept')) return { body: allowed ? `We can plan ${shared.invitation}, but I cannot promise a catch. What ground do you have in mind? We have not set out yet.` : 'I have not agreed to leave. Another time.', shared: { ...shared, accepted: allowed } };
  if (move === 'craftwhy') return { body: working ? `Because ${w.failure}. So I ${w.action}; it wants ${w.condition}. If you doubt me, ${w.test}.` : 'I am not at the work just now — ask me when I am.', shared: { ...shared, prompt: undefined } };
  if (move === 'hand') return { body: !allowed ? 'Kind of you, but not today.' : working ? `Then take hold here. I ${w.action}; you keep the stock sorted and tell me if you see a fault. ${w.condition[0]?.toUpperCase()}${w.condition.slice(1)} matters most.` : `There is nothing to carry just now — sit, and that is help enough.`, shared: { ...shared, accepted: allowed, helping: allowed && working, prompt: undefined } };
  if (move === 'company') return { body: allowed ? `Company, then. Sit where you can see; I'll talk while I work.` : 'Another time.', shared: { ...shared, accepted: allowed, prompt: undefined } };
  if (move === 'reason') return { body: allowed ? working ? 'You can keep me company, but I need room to work. Watching is safer until you know the tools.' : 'I’m taking a little time here. Company need not cost either of us anything.' : 'I want some space just now. That is not a bargain or a judgement on you.', shared };
  if (move === 'accept') return { body: allowed ? working ? 'Stay where you can see, clear of the tools. What would you like me to explain?' : `Then stay with me by ${activity.place}. We can talk, or just take a quiet moment.` : 'I asked for space. Please respect that.', shared: { ...shared, accepted: allowed } };
  if (move === 'next') return { body: !allowed ? 'For now, give me some space.' : working ? 'Watch first. Ask about a step you do not understand; we can decide what you could help with.' : `I’m ${activity.doing}. There is no task you have to perform to stay. What brings you here?`, shared };
  return { body: !allowed ? 'Not just now. I would rather be on my own.' : working ? 'You can stay and watch, but keep clear of the tools. Were you offering a hand, or wanting company?' : `Yes, there’s room by ${activity.place}. I’m ${activity.doing}; you needn’t do anything to join me.`, shared: { ...shared, prompt: allowed && working ? 'hand-or-company' : undefined } };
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