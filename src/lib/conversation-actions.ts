// Shared action grounding: UI exchanges become observed conversation facts, never promises.
import type { AmnesiacState, CharacterCard } from './amnesiac';
import type { ConversationMemory } from './dialogue';
import type { ItemCard } from './inventory';
import { lifeOf } from './livelihood';

export interface ConversationTransaction {
  kind: 'gift' | 'barter'; tick: number;
  received: ItemCard[]; given: ItemCard[];
}
export const purposeQuestion = (text: string) => /\b(?:what do you (?:want|wish for|hope for)(?: out of| from| in)? (?:life|your future)|what (?:are your|is your) (?:goals?|dreams?|purpose|ambition)|what matters (?:most )?to you)\b/i.test(text);
export const completedExchangeClaim = (text: string) => /\b(?:i (?:gave|paid|gifted|offered|handed)|you (?:took|accepted|received)|we (?:traded|made a deal)|it (?:was|is) a gift)\b/i.test(text);
export const itemFollowup = (text: string) => /\b(?:do you (?:like|want|enjoy|value)|what do you think (?:of|about)|is .+ useful|will you use|what will you do with)\b/i.test(text);
export function lastTransaction(c: CharacterCard): ConversationTransaction | undefined {
  return [...(c.recollections ?? [])].reverse().find(r => r.withId === 'player' && r.conversation?.transaction)?.conversation?.transaction;
}
export function actionReply(s: AmnesiacState, c: CharacterCard, text: string, prior?: ConversationMemory): { body: string; transaction?: ConversationTransaction; claim: string } | undefined {
  const transaction = prior?.transaction ?? lastTransaction(c);
  // Describing the terms of a pending offer is not claiming a completed handover.
  const giftTerms = /\bit (?:was|is) a gift\b/i.test(text) && prior?.social && !/\b(?:gave|paid|received|accepted|took)\b/i.test(text);
  if (giftTerms) return undefined;
  const past = completedExchangeClaim(text);
  const follow = itemFollowup(text);
  if (!past && !follow) return undefined;
  if (!transaction) return past ? { body: 'I have no completed exchange with you to remember. An offer is not the same as handing something over.', claim: 'No completed exchange is recorded' } : undefined;
  const received = transaction.received;
  const named = received.find(i => text.toLowerCase().includes(i.name.toLowerCase()));
  const pronoun = /\b(it|this|that|them|those)\b/i.test(text);
  if (follow && !named && !pronoun) return undefined;
  const item = named ?? received[0];
  if (follow && !item) return { body: 'In that exchange I gave you something; I did not receive an item to judge. Which thing do you mean?', transaction, claim: 'The resident received no item' };
  if (follow && received.length > 1 && !named && !/\b(them|those)\b/i.test(text)) return { body: `You gave me ${received.map(i => i.name).join(', ')}. Which one do you mean?`, transaction, claim: 'Several received items remain possible referents' };
  if (follow && item) {
    const trade = ([...c.entries].reverse().find(e => e.field === 'Occupation')?.value ?? 'neighbour').toLowerCase();
    const useful = trade.split(/\s+/).some(w => w.length > 3 && `${item.description} ${item.use} ${item.name}`.toLowerCase().includes(w));
    const value = item.kind === 'provision' ? lifeOf(c).food <= 1 ? 'Food matters more to me than ornament. My household has been short of it.' : 'A supply for a meal or a journey is worth keeping.'
      : item.kind === 'tool' ? useful ? `It fits my work as a ${trade}; that makes it worth keeping.` : `It is a working tool, though not one I know from my ${trade}'s work. I can keep it for another task or trade it.`
      : item.kind === 'relic' ? 'A keepsake has a story as well as a price. I would like to know why you carried it.'
      : item.kind === 'weapon' ? 'A weapon may be useful for defence, though receiving one does not oblige me to fight for you.' : 'Protection is worth having, even when I hope not to need it.';
    const stillOwned = s.items?.some(i => i.id === item.id && i.owner.kind === 'character' && i.owner.id === c.id);
    return { body: `${item.name}? ${value}${stillOwned ? '' : ' I remember receiving it, but I no longer carry it.'}`, transaction, claim: `I received ${item.name}` };
  }
  const goods = received.map(i => i.name).join(', ');
  const body = transaction.kind === 'gift' ? `Yes, you gave me ${goods} and asked for nothing in that exchange. I remember the gift. Thank you; it does not go unnoticed.`
    : `Yes, we traded. ${received.length ? `I received ${goods}.` : 'I received nothing.'} ${transaction.given.length ? `You received ${transaction.given.map(i => i.name).join(', ')} in return.` : ''}${/gift/i.test(text) ? ' I understood it as a bargain, not a gift.' : ''} That exchange is finished; any further help is a separate agreement.`;
  return { body, transaction, claim: transaction.kind === 'gift' ? `You gave me ${goods}` : 'Our exchange was completed' };
}