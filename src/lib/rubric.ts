// Encounter rubric: a resident answers the player's own words from what they actually have, know and believe.
// Pure and deterministic; keyword intents, no AI.
import { hash } from './library';
import type { AmnesiacState, CharacterCard } from './amnesiac';
import { creedOf, DRIVE_LABEL, FOODS, lifeOf, moodOf, type Material } from './livelihood';
import { philosophyLine } from './philosophy';
import { composeReply, mindsetOf, reflect } from './mythos';
import { lifeAnswer, lifeQuestionOf } from './biography';

export type Intent = 'need' | 'lore' | 'story' | 'people' | 'wellbeing' | 'belongings' | 'origin' | 'doubt' | 'thanks' | 'threat' | 'open';
const CUES: [Intent, RegExp][] = [
  ['doubt', /\b(never happened|didn'?t happen|not true|lie|lying|false|impossible|don'?t believe|are you sure|prove|proof|nonsense|made up)\b/i],
  ['threat', /\b(hurt you|kill|hit you|strike|fight|beat|burn|steal|rob|or else)\b/i],
  ['thanks', /\b(thanks|thank you|thx|appreciated|grateful)\b/i],
  ['need', /\b(need|lack|want|short|help|missing|require|can i)\b/i],
  ['belongings', /\b(own|have|carry|item|tool|possess|made|make|trade|barter|sell)\b/i],
  ['story', /\b(story|stories|tale|believe|myth|legend|custom|faith|god|true)\b/i],
  ['people', /\b(who|trust|friend|neighbou?r|enemy|rival|quarrel|wrong)\b/i],
  ['wellbeing', /\b(how are|feel|fare|well|hungry|tired|eat)\b/i],
  ['origin', /\b(why|remember|past|before|came|born|reason)\b/i],
  ['lore', /\b(work|taught|learn|craft|job|trade|skill|teach|lesson)\b/i],
];
/** First matching intent wins; a follow-up with no cue continues the last topic. */
export function intentOf(asked: string, last?: Intent): Intent {
  const hit = CUES.find(([, re]) => re.test(asked))?.[0];
  if (hit) return hit;
  // Only a bare follow-up ("and then?", "why?") continues the last topic; anything else is fresh.
  return last && /^\s*(and|so|then|why|how|really|go on|more)\b.{0,12}\??\s*$/i.test(asked) ? last : 'open';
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
const loreOf = (trade: string, id: string, n = 0) => { const pool = TRADE_LORE[trade] ?? ['Do the work in front of you, and do it before dark.', 'Tools kept clean keep you fed.']; return pool[(hash(id) + n) % pool.length]!; };
const nameOf = (c?: CharacterCard) => c ? [...c.entries].reverse().find(e => e.field === 'Name')?.value ?? 'A neighbour' : 'A neighbour';
const lower = (t: string) => t.replace(/^./, m => m.toLowerCase()).replace(/[.]$/, '');
/** What a trade needs to work, to name a real lack. */
const INPUTS: [RegExp, Material][] = [[/net|fish|harbour/, 'timber'], [/smith|charcoal|potter/, 'timber'], [/weaver/, 'fleece'], [/tanner/, 'pelt'], [/mason/, 'stone'], [/baker|miller|provision/, 'grain'], [/heal|forag/, 'herbs'], [/potter|clay/, 'clay']];

/** Composes a reply: tone from bond and temper, substance from the intent, and a hook for what to do next. */
export function rubricReply(s: AmnesiacState, c: CharacterCard, asked: string, last?: Intent): { intent: Intent; reply: string } {
  const lq = lifeQuestionOf(asked);
  if (lq) { const n = (c.recollections ?? []).filter(r => r.withId === PLAYER).length; return { intent: 'origin', reply: `${nameOf(c)} ${(c.bonds?.[PLAYER] ?? 0) < 0 ? 'answers coolly.' : 'thinks back.'} ${lifeAnswer(s, c, lq, n)}` }; }
  const intent = intentOf(asked, last);
  const trade = (c.entries.find(e => e.field === 'Occupation')?.value ?? 'neighbour').toLowerCase();
  const life = lifeOf(c), mood = moodOf(c), trust = c.bonds?.[PLAYER] ?? 0;
  const times = (c.recollections ?? []).filter(r => r.withId === PLAYER && r.stance === 'asked').length;
  const items = (s.items ?? []).filter(i => i.owner.kind === 'character' && i.owner.id === c.id).map(i => i.name);
  const owned = [...items, ...(life.possessions ?? [])];
  const food = FOODS.reduce((n, f) => n + (life.stores[f] ?? 0), 0);
  const rival = Object.entries(c.bonds ?? {}).filter(([id, v]) => v < 0 && id !== PLAYER).sort((a, b) => a[1] - b[1])[0];
  const friend = Object.entries(c.bonds ?? {}).filter(([id, v]) => v > 0 && id !== PLAYER).sort((a, b) => b[1] - a[1])[0];
  const event = [...life.log].reverse().find(e => e.kind !== 'tale');
  const creed = creedOf(c);
  const tone = reflect(asked).tone === 'hostile' ? (trust > 0 ? 'looks hurt, then answers.' : 'bristles.') : mood.temper === 'desperate' ? 'speaks quickly, eyes on the empty racks.' : trust < 0 ? 'answers coolly.' : trust > 0 ? 'answers readily.' : mood.temper === 'aggrieved' ? 'answers with an edge.' : 'considers your question.';
  let body: string;
  switch (intent) {
    case 'need': {
      const input = INPUTS.find(([re]) => re.test(trade))?.[1];
      body = food <= 1 ? `“Food, plainly. ${food ? 'One measure' : 'Nothing'} is left in my stores. Fish or grain would keep me from begging at the common store.”`
        : input && (life.stores[input] ?? 0) < 2 ? `“${input[0]!.toUpperCase()}${input.slice(1)}. I cannot do a ${trade}'s work without it, and I have ${life.stores[input] ?? 'none'}.”`
        : `“My bins are sound. What I want is ${DRIVE_LABEL[life.drive]}.”`;
      break;
    }
    case 'lore': body = `“${loreOf(trade, c.id, times)}”${event ? ` Lately it proved itself: ${lower(event.text)}.` : ''}`; break;
    case 'story': { const m = mindsetOf(s, c); if (m && (times % 2 === 1 || !creed)) { body = `“The old telling is this: ${m.myth.telling}” ${composeReply(s, c, asked, times, loreOf(trade, c.id, times))}`; break; } }
      body = creed ? `“They say ${lower(creed.text)}.” ${creed.held === 'believes' ? `“I believe it. ${creed.tenet.replace(/^./, m => m.toUpperCase())}.”` : `“Some of it. I hold that ${lower(creed.tenet)}; the rest is fireside talk.”`}`
      : life.stories?.length ? `“I have heard that ${lower(life.stories.at(-1)!.text)}, but I do not believe it.”` : c.memory ? `“I know only my own: ${lower(c.memory.text)}.”` : '“Nobody has told me anything worth repeating.”'; break;
    case 'people': body = rival ? `“Ask ${nameOf(s.characters.find(x => x.id === rival[0]))} and you will hear a different account; we have not agreed on much.”${friend ? ` “${nameOf(s.characters.find(x => x.id === friend[0]))} has stood by me.”` : ''}`
      : friend ? `“${nameOf(s.characters.find(x => x.id === friend[0]))} has stood by me. I would do the same.”` : '“I keep to my work; nobody here owes me, and I owe nobody.”'; break;
    case 'wellbeing': body = `“${mood.sustenance === 'famished' ? 'Hungry.' : mood.sustenance === 'straitened' ? 'Thin, but managing.' : 'Fed well enough.'} ${mood.morale === 'distressed' || mood.morale === 'weary' ? 'And tired of it all.' : 'And the work goes on.'}”${event ? ` “Not long ago: ${lower(event.text)}.”` : ''}`; break;
    case 'belongings': body = owned.length ? `“I have ${owned.slice(-3).join(', ')}.${life.stores && Object.keys(life.stores).length ? ` I could part with ${Object.entries(life.stores).filter(([, n]) => (n ?? 0) >= 2).map(([m]) => m)[0] ?? 'little'} for the right trade.` : ''}”` : `“Only my ${trade}'s tools, and they stay with me.”`; break;
    case 'origin': body = c.memory
      ? times > 0
        ? `“${philosophyLine(c, 'pressed', times)}”`
        : `“Because I remember ${lower(c.memory.text)}.”`
      : '“I have forgotten more than I can tell you.”'; break;
    case 'doubt': body = times === 0 ? `“${philosophyLine(c, 'doubt', times)}”${c.memory ? ` Still — I remember ${lower(c.memory.text)}.` : ''}` : composeReply(s, c, asked, times, philosophyLine(c, 'doubt', times)); break;
    case 'thanks': body = trust > 0 ? '“You are welcome. Come back when the work allows.”' : '“Well. That is something.”'; break;
    case 'threat': body = mood.temper === 'desperate' || trust < -1
      ? `“${philosophyLine(c, 'pressed', 1)}” They step back from you.`
      : `“${philosophyLine(c, 'doubt', 1)}” They watch your hands.`; break;
    default: body = reflect(asked).focus || times > 0 || reflect(asked).tone !== 'neutral' ? composeReply(s, c, asked, times, loreOf(trade, c.id, times)) : `“${loreOf(trade, c.id, times)}”`;
  }
  const hook = mood.sustenance === 'famished' && intent !== 'need' ? ' They glance at your pack as if wondering what you carry.' : '';
  return { intent, reply: `${nameOf(c)} ${tone} ${body}${hook}` };
}
const PLAYER = 'player';
