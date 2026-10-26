// Visiting a resident: pure follow-up actions that change how they regard the player.
import type { AmnesiacState, CharacterCard } from './amnesiac';
import { PLAYER_ID } from './dispute';
import { hash } from './library';
import { capacitiesOf } from './niche';
import { lifeOf, moodOf } from './livelihood';
import { ownedItems, type ItemCard } from './inventory';
import type { ConversationTransaction } from './conversation-actions';

const nameOf = (c: CharacterCard) => [...c.entries].reverse().find(e => e.field === 'Name')?.value ?? 'The neighbour';
const tradeOf = (c: CharacterCard) => ([...c.entries].reverse().find(e => e.field === 'Occupation')?.value ?? 'neighbour').toLowerCase();
/** The player's own figure: the first character without a community. */
export const heroOf = (s: AmnesiacState) => s.characters.find(c => !c.communityId && c.diedAt === undefined) ?? s.characters[0];

function remember(s: AmnesiacState, c: CharacterCard, heading: string, reply: string, bond: number, stance: 'favoured' | 'denied' | 'asked', note: string, transaction?: ConversationTransaction): AmnesiacState {
  const tick = s.world?.ticks ?? 0, cite = c.entries[0]?.citation;
  const previous = [...(c.recollections ?? [])].reverse().find(r => r.withId === PLAYER_ID && r.conversation)?.conversation;
  const conversation = transaction ? { ...previous, asked: '', reply, turns: previous?.turns ?? 0, recent: previous?.recent ?? [], social: undefined, thread: undefined, reading: undefined, fact: undefined, transaction } : undefined;
  const characters = s.characters.map(x => x.id === c.id ? { ...x, bonds: { ...(x.bonds ?? {}), [PLAYER_ID]: (x.bonds?.[PLAYER_ID] ?? 0) + bond },
    recollections: [...(x.recollections ?? []), { withId: PLAYER_ID, tick, cite: cite?.cite ?? '', stance, text: note, ...(conversation ? { conversation } : {}) }].slice(-12) } : x);
  return { ...s, characters, journal: [...s.journal, { chapter: s.chapter, phase: s.phase, heading, text: reply, citation: cite ? { ...cite, note: reply } : null, tick }] };
}

/** Helping with the day's work earns a little trust, and the resident remembers who helped. */
export function lendAHand(s: AmnesiacState, residentId: string): { state: AmnesiacState; reply: string } {
  const c = s.characters.find(x => x.id === residentId);
  if (!c) return { state: s, reply: '' };
  const name = nameOf(c);
  const reply = `You work beside ${name} until the task is done. ${(c.bonds?.[PLAYER_ID] ?? 0) < 0 ? '“That does not undo the past,” they say, “but it helps.”' : '“Few strangers would bother,” they say.'}`;
  return { state: remember(s, c, `You help ${name}`, reply, 1, 'favoured', `The stranger helped me with the ${tradeOf(c)}'s work.`), reply };
}

const KIND_VALUE: Record<ItemCard['kind'], number> = { weapon: 3, armor: 3, tool: 2, relic: 2, provision: 1 };
/** What an item is worth to this person: their own trade's tools and, when hungry, food count for more. */
export function itemWorth(c: CharacterCard, item: ItemCard): number {
  const hungry = lifeOf(c).food <= 1;
  const own = new RegExp(tradeOf(c).split(/\s+/)[0] ?? '^$', 'i').test(`${item.name} ${item.description} ${item.use}`);
  return KIND_VALUE[item.kind] + (hungry && item.kind === 'provision' ? 2 : 0) + (own ? 1 : 0);
}

/**
 * A bilateral exchange of item cards. The resident weighs what they get against what they lose,
 * shaded by trust and temperament. Ownership moves only when they accept — never on speech alone.
 */
export function barter(s: AmnesiacState, residentId: string, giveIds: string[], takeIds: string[]): { state: AmnesiacState; reply: string; accepted: boolean } {
  const c = s.characters.find(x => x.id === residentId), hero = heroOf(s);
  if (!c || !hero || (!giveIds.length && !takeIds.length)) return { state: s, reply: '', accepted: false };
  const mine = ownedItems(s, { kind: 'character', id: hero.id }), theirs = ownedItems(s, { kind: 'character', id: c.id });
  const give = mine.filter(i => giveIds.includes(i.id)), take = theirs.filter(i => takeIds.includes(i.id));
  if (c.id === hero.id || !give.length && !take.length || give.length !== new Set(giveIds).size || take.length !== new Set(takeIds).size) return { state: s, reply: 'Those items are no longer available for this exchange. Choose what each of you actually carries.', accepted: false };
  const got = give.reduce((n, i) => n + itemWorth(c, i), 0), lost = take.reduce((n, i) => n + itemWorth(c, i), 0);
  const cap = capacitiesOf(c), trust = c.bonds?.[PLAYER_ID] ?? 0, temper = moodOf(c).temper;
  const greed = (cap.cunning > 0 ? 1 : 0) + (temper === 'aggrieved' || temper === 'desperate' ? 1 : 0) - (trust >= 3 ? 1 : 0);
  const name = nameOf(c);
  const accepted = got >= lost + greed && (give.length > 0 || trust >= 2);
  if (!accepted) {
    const short = lost + greed - got;
    // When the gap is small, the resident names a counter-offer instead of a flat no.
    const counter = give.length && short <= 2 ? mine.find(i => !giveIds.includes(i.id) && itemWorth(c, i) >= short) : undefined;
    const reply = counter ? `${name} turns the offer over. “Not as it stands. Throw in your ${counter.name} and we have a deal.”`
      : !give.length ? `${name} folds their arms. “You'd have it for nothing? I'm a ${tradeOf(c)}, not a fool.”`
      : cap.scruple <= -1 && cap.cunning > 0 ? `${name} laughs in your face. “That? For this? Come back when you've something worth my time.”`
      : `${name} turns the offer over and shakes their head. “It's ${short > 2 ? 'nowhere near' : 'not quite'} enough. Add something.”`;
    return { state: remember(s, c, `Barter refused by ${name}`, reply, 0, 'asked', 'The stranger tried to bargain with me.'), reply, accepted: false };
  }
  let items = s.items ?? [];
  items = items.map(i => giveIds.includes(i.id) && give.includes(i) ? { ...i, owner: { kind: 'character' as const, id: c.id }, equipped: false }
    : takeIds.includes(i.id) && take.includes(i) ? { ...i, owner: { kind: 'character' as const, id: hero.id }, equipped: false } : i);
  const reply = `${name} ${got > lost + 1 ? 'grins and takes the deal before you can change your mind' : 'nods slowly and shakes on it'}. ${give.length ? `You hand over ${give.map(i => i.name).join(', ')}` : 'You give nothing'}${take.length ? ` and receive ${take.map(i => i.name).join(', ')}` : ''}.`;
  const transaction: ConversationTransaction = { kind: give.length && !take.length ? 'gift' : 'barter', tick: s.world?.ticks ?? 0, received: give, given: take };
  return { state: remember({ ...s, items }, c, `Barter with ${name}`, reply, got > lost ? 1 : 0, 'favoured', `I traded with the stranger${take[0] ? ` and parted with ${take[0].name}` : ''}.`, transaction), reply, accepted: true };
}

export type RecruitOutcome = 'joins' | 'demands' | 'refuses' | 'mocks' | 'acts';
/**
 * Asking someone to follow you. Their answer follows from trust, hunger, temper, ties and capacities:
 * they may join, name a price, refuse for their family, mock you, or act against you.
 */
export function recruit(s: AmnesiacState, residentId: string): { state: AmnesiacState; reply: string; outcome: RecruitOutcome; demand?: string } {
  const c = s.characters.find(x => x.id === residentId), hero = heroOf(s);
  if (!c || !hero) return { state: s, reply: '', outcome: 'refuses' };
  const name = nameOf(c), trade = tradeOf(c);
  if (c.companion) return { state: s, reply: `${name} is already walking with you.`, outcome: 'joins' };
  const cap = capacitiesOf(c), mood = moodOf(c), life = lifeOf(c), trust = c.bonds?.[PLAYER_ID] ?? 0;
  const tied = !!c.kin?.spouseId || !!c.kin?.children?.length;
  const asks = (c.recollections ?? []).filter(r => r.withId === PLAYER_ID && /follow|recruit/.test(r.text)).length;
  const roll = hash(`${c.id}:recruit:${s.world?.ticks ?? 0}:${asks}`) % 6; // 0..5
  const score = trust * 2 + cap.plasticity + roll - 2 - (tied ? 3 : 0) - asks;
  const mine = ownedItems(s, { kind: 'character', id: hero.id });
  if (trust < 0 && cap.scruple <= -1 && cap.cunning >= 0 && mine.length) {
    const stolen = mine[hash(c.id + asks) % mine.length]!;
    const items = (s.items ?? []).map(i => i.id === stolen.id ? { ...i, owner: { kind: 'character' as const, id: c.id }, equipped: false } : i);
    const reply = `${name} leans close as if to agree — and when they step back, your ${stolen.name} is gone with them. “Follow you? I'd sooner follow a gull.”`;
    return { state: remember({ ...s, items }, c, `${name} robs you`, reply, -1, 'denied', `The stranger asked me to follow them; I took ${stolen.name} instead.`), reply, outcome: 'acts' };
  }
  if (trust < 0 || (mood.temper === 'aggrieved' && cap.scruple <= 0)) {
    const reply = [`${name} laughs loud enough for the whole lane to hear. “Follow you? Where — round in circles, like you talk?”`, `${name} spits at your feet. “I remember what you are. Go on.”`, `“A ${trade} doesn't trail after strangers,” ${name} says, and mimics your voice back at you.`][roll % 3]!;
    return { state: remember(s, c, `${name} mocks you`, reply, -1, 'denied', 'The stranger asked me to follow them, and I laughed.'), reply, outcome: 'mocks' };
  }
  if (score >= 4) {
    const characters = s.characters.map(x => x.id === c.id ? { ...x, companion: true } : x);
    const reply = `${name} sets down the ${trade}'s tools. “${cap.plasticity > 0 ? 'I have wanted to see what lies past the border.' : 'You have treated me fairly. I will come.'}” ${name} now walks with you.`;
    return { state: remember({ ...s, characters }, c, `${name} joins you`, reply, 1, 'favoured', 'I agreed to follow the stranger.'), reply, outcome: 'joins' };
  }
  if (life.food <= 1 || mood.sustenance === 'famished' || mood.sustenance === 'straitened' || cap.cunning > 0) {
    const demand = life.food <= 1 ? 'provision' : cap.brawn > 0 ? 'weapon' : 'tool';
    const reply = `${name} considers you. “${life.food <= 1 ? 'My household is hungry.' : 'Nothing is free.'} Bring me a ${demand} of my own to keep, and I will think on it again.”`;
    return { state: remember(s, c, `${name} names a price`, reply, 0, 'asked', `The stranger asked me to follow them; I asked for a ${demand}.`), reply, outcome: 'demands', demand };
  }
  const reply = tied ? `${name} glances back at the house. “I have people here who need me. I won't leave them for a stranger.”` : `${name} shakes their head. “I hardly know you. Help me a while first, and ask me again.”`;
  return { state: remember(s, c, `${name} declines`, reply, 0, 'asked', 'The stranger asked me to follow them; I would not.'), reply, outcome: 'refuses' };
}
