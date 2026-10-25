// Encounter rubric: a resident answers the player's own words from what they actually have, know and believe.
// Pure and deterministic; keyword intents, no AI.
import { hash } from './library';
import type { AmnesiacState, CharacterCard } from './amnesiac';
import { answerDialogue, parseSpeech, type ConversationMemory, type DialogueContext } from './dialogue';

export type Intent = 'need' | 'lore' | 'story' | 'people' | 'wellbeing' | 'belongings' | 'origin' | 'doubt' | 'thanks' | 'threat' | 'open';
/** Compatibility classification uses the same normalization as the conversation planner. */
export function intentOf(asked: string, last?: Intent): Intent {
  const { text, act } = parseSpeech(asked);
  if (act === 'proof' || act === 'contradict') return 'doubt';
  if (text && parseSpeech(asked).topic === 'food' && ['request', 'question'].includes(act) || /\b(need|lack|want|help|missing)\b/.test(text)) return 'need';
  if (act === 'thanks') return 'thanks';
  if (/\b(kill|fight|strike|hurt you)\b/.test(text)) return 'threat';
  if (/\b(work|taught|learn|craft|job|skill|teach)\b/.test(text)) return 'lore';
  if (/\b(story|stories|myth|legend|customs?|faith|god|believe)\b/.test(text)) return 'story';
  if (/\b(own|carry|possess|trade|sell|barter)\b/.test(text)) return 'belongings';
  if (/\b(how are|feel|hungry|tired|eat)\b/.test(text)) return 'wellbeing';
  if (/\b(who|trust|friend|enemy|rival)\b/.test(text)) return 'people';
  if (/\b(remember|past|born|before)\b/.test(text)) return 'origin';
  return last && /^(and then|why|how|go on|more)[?\s]*$/.test(text) ? last : 'open';
}

/** What each craft has taught: concrete, practical wisdom (several per trade, picked by person). */
export const TRADE_LORE: Record<string, string[]> = {
  'net mender': ['A knot drawn too tight rots before it gives; hemp must have room to drink the salt.', 'Mend the small tear today, or the sea makes it a hole tomorrow.'],
  fisher: ['The fish keep their own calendar; a fisher who keeps another goes hungry.', 'Never count the catch until the boat is drawn up.'],
  forager: ['The wood gives twice to the one who leaves the roots.', 'What looks like a mushroom and smells of nothing will kill you.'],
  'well digger': ['Water is always lower than you hope and nearer than you fear.', 'Line the shaft before you celebrate the spring.'],
  woodcutter: ['Green ash splits straight; bog oak breaks three wedges first.', 'Read the lean of a tree before you read the sky.'],
  'clay gatherer': ['Good clay is cold in the hand and slow to dry.', 'Take from the bank the river is already eating.'],
  'charcoal burner': ['A clamp burned too fast gives ash, not coal. Patience is the fuel.', 'Watch the smoke: blue is ready, white is wasted.'],
  carpenter: ['Measure from one edge only, or two truths will fight in the joint.', 'Wood moves with the seasons; leave it room.'],
  woodworker: ['Measure from one edge only, or two truths will fight in the joint.', 'Wood moves with the seasons; leave it room.'],
  mason: ['A wall stands on what nobody sees.', 'Every stone has a face; turn it until you find it.'],
  potter: ['A pot remembers every hurry of the wheel in the kiln.', 'Wet clay forgives; fired clay never does.'],
  weaver: ['One slack thread shows in every row after it.', 'The pattern is decided before the shuttle moves.'],
  tanner: ['Hide that is rushed cracks in the first frost.', 'The stink is the work; get used to it or get out.'],
  baker: ['Dough tells you when it is ready; the hour does not.', 'Keep back a little of every batch to start the next.'],
  'provision keeper': ['A full granary makes people careless; an empty one makes them bitter.', 'Count twice and lend once.'],
  smith: ['Cold iron never forgets an unmeasured blow.', 'The colour tells the heat; the heat tells the temper.'],
  herdsman: ['A flock follows the first sheep, not the shepherd.', 'Count them at dusk, not at dawn.'],
  herder: ['A flock follows the first sheep, not the shepherd.', 'Count them at dusk, not at dawn.'],
  copyist: ['Every copy loses something; the work is choosing what.', 'Ink outlasts the hand, so the hand must be careful.'],
  reeve: ['A boundary is only as firm as the people who remember it.', 'Hear both sides before supper, or hunger decides.'],
  'toll warden': ['Whoever waives one toll has set a new one.', 'People forgive a high toll sooner than a crooked one.'],
  healer: ['Most fevers want rest more than remedy.', 'Ask what they ate before you ask what hurts.'],
  miller: ['The stones must never touch, or the flour tastes of grit.', 'The race decides the day, not the miller.'],
  chronicler: ['What no one writes down becomes whatever the loudest one says.', 'Date everything; memory will not.'],
  chandler: ['Tallow kept cool burns long; tallow kept close is stolen.', 'Light is sold by the hour, whatever the price says.'],
  'harbour master': ['The tide does not care who has right of way.', 'Moor the poorest boat first; it has the least to lose and the most to break.'],
  bailiff: ['A debt unspoken grows faster than one that is shouted.', 'Take the goods, never the tools; a man with tools can pay.'],
  gardener: ['Weed when the ground is wet and the weeds are small.', 'What you plant in spite you harvest in sorrow.'],
};
const loreOf = (trade: string, id: string, n = 0) => {
  const pool = TRADE_LORE[trade] ?? ['Do the work in front of you, and do it before dark.', 'Tools kept clean keep you fed.'];
  return pool[(hash(id) + n) % pool.length] ?? pool[0] ?? '';
};

/** All speaking surfaces share one contextual planner. */
export function rubricReply(s: AmnesiacState, c: CharacterCard, asked: string, _last?: Intent, previous?: ConversationMemory, context?: DialogueContext) {
  const trade = [...c.entries].reverse().find(e => e.field === 'Occupation')?.value.toLowerCase() ?? 'neighbour';
  const count = previous?.turns ?? [...(c.recollections ?? [])].reverse().find(r => r.conversation)?.conversation?.turns ?? 0;
  const result = answerDialogue(s, c, asked, loreOf(trade, c.id, count), previous, context);
  const who = [...c.entries].reverse().find(e => e.field === 'Name')?.value ?? 'A neighbour';
  return { intent: result.intent, reply: `${who} ${result.body}`, memory: result.memory };
}
