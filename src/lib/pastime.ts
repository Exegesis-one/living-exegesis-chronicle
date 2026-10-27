// What a resident is doing right now, what they want out of you, the non-work problems on their mind,
// and the board games they learned by playing neighbours through the pregame years. Pure and derived.
import type { AmnesiacState, CharacterCard } from './amnesiac';
import { hash } from './library';
import { capacitiesOf } from './niche';
import { lifeOf } from './livelihood';
import { ledgerOf } from './events';

const at = <T,>(xs: readonly T[], seed: string) => xs[(hash(seed) >>> 0) % xs.length]!;
const tradeOf = (c: CharacterCard) => ([...c.entries].reverse().find(e => e.field === 'Occupation')?.value ?? 'neighbour').toLowerCase();
const nameOf = (c?: CharacterCard) => c ? ([...c.entries].reverse().find(e => e.field === 'Name')?.value ?? 'a neighbour') : 'a neighbour';

export interface Game { id: string; name: string; rule: string; tip: string }
export const GAMES: Game[] = [
  { id: 'chess', name: 'chess', rule: 'kings, counsellors and footmen on sixty-four squares; trap the king and it is done', tip: 'hold the middle of the board and never trade a counsellor cheaply' },
  { id: 'pente', name: 'pente', rule: 'stones on the crossings; five in a row wins, or capture five pairs', tip: 'watch for the open three — leave one and you have lost' },
  { id: 'morris', name: "nine men's morris", rule: 'nine pieces each; make a mill of three in a line and take one of theirs', tip: 'keep a piece able to slide in and out of a mill' },
  { id: 'draughts', name: 'draughts', rule: 'jump diagonally, and a piece that reaches the far row is crowned', tip: 'keep your back row home as long as you can' },
  { id: 'fox', name: 'fox and geese', rule: 'one fox against thirteen geese; the geese pen him, or he eats them', tip: 'as geese, move as a wall and never leave a gap behind' },
  { id: 'knucklebones', name: 'knucklebones', rule: 'toss one bone, scoop the others before it lands', tip: 'it is all in the wrist and a low throw' },
  { id: 'dice', name: 'hazard', rule: 'call a main, throw two dice, and pray the nick comes before the out', tip: 'never call seven when you are drunk' },
];

export interface GameSkill { game: Game; played: number; won: number; rival?: string | undefined; best: boolean }
const cache = new WeakMap<AmnesiacState, Map<string, GameSkill[]>>();

/** Three or four games each, with records from rounds played against neighbours in the pregame years. */
export function gamesOf(s: AmnesiacState, c: CharacterCard): GameSkill[] {
  const bucket = cache.get(s) ?? new Map<string, GameSkill[]>(); const hit = bucket.get(c.id); if (hit) return hit;
  const k = capacitiesOf(c);
  const known = [...GAMES].sort((a, b) => (hash(`${c.id}:${a.id}`) >>> 0) - (hash(`${c.id}:${b.id}`) >>> 0)).slice(0, 3 + ((hash(`${c.id}:n`) >>> 0) % 2));
  const neighbours = s.characters.filter(x => x.id !== c.id && x.communityId && x.communityId === c.communityId);
  const out = known.map(game => {
    let played = 0, won = 0; const tally = new Map<string, number>();
    for (const n of neighbours.slice(0, 12)) {
      const kn = capacitiesOf(n);
      const rounds = 3 + ((hash(`${c.id}:${n.id}:${game.id}`) >>> 0) % 6);
      for (let r = 0; r < rounds; r++) {
        const luck = ((hash(`${c.id}:${n.id}:${game.id}:${r}`) >>> 0) % 100) / 100;
        const skill = game.id === 'knucklebones' ? k.dexterity - kn.dexterity : game.id === 'dice' ? 0 : k.cunning - kn.cunning + (k.plasticity - kn.plasticity) * 0.5;
        played++; if (luck + skill * 0.15 > 0.5) won++; else tally.set(n.id, (tally.get(n.id) ?? 0) + 1);
      }
    }
    const rivalId = [...tally].sort((a, b) => b[1] - a[1])[0]?.[0];
    return { game, played, won, rival: rivalId ? nameOf(s.characters.find(x => x.id === rivalId)) : undefined, best: false };
  });
  const top = [...out].sort((a, b) => b.won / Math.max(1, b.played) - a.won / Math.max(1, a.played))[0]; if (top) top.best = true;
  bucket.set(c.id, out); cache.set(s, bucket); return out;
}

export interface Activity { place: string; doing: string; working: boolean }
/** What they are doing at this hour — work only part of the day. */
export function activityOf(s: AmnesiacState, c: CharacterCard): Activity {
  const hour = Math.floor((s.world?.ticks ?? 0) / 4) % 6, seed = `${c.id}:${hour}`;
  const trade = tradeOf(c), g = gamesOf(s, c)[0];
  const options: Activity[] = [
    { place: `the ${trade}'s bench`, doing: `at the ${trade}'s work`, working: true },
    { place: 'the board', doing: `bent over a game of ${g?.game.name ?? 'draughts'} with a neighbour`, working: false },
    { place: 'the fence', doing: 'leaning on a fence, watching who passes', working: false },
    { place: 'the hearth', doing: 'nursing a cup of cider by the hearth', working: false },
    { place: 'the path', doing: 'walking off a meal and taking the air', working: false },
    { place: 'the well', doing: 'trading gossip at the well', working: false },
  ];
  return hour < 2 ? options[0]! : at(options, seed);
}

export interface Concern { topic: string; text: string; idea: string }
/** Problems they are chewing on that have nothing to do with their trade. */
export function concernsOf(s: AmnesiacState, c: CharacterCard): Concern[] {
  const life = lifeOf(c), k = capacitiesOf(c), out: Concern[] = [];
  const crimes = ledgerOf(s).filter(e => e.kind === 'crime').length;
  if (crimes) out.push({ topic: 'crime', text: `the thieving — ${crimes} times this season someone's lost goods`, idea: k.brawn >= 1 ? 'a night watch, and I would stand it' : 'a lock-house for the common stores, and names written down' });
  if (life.food <= 2) out.push({ topic: 'food', text: 'the fish running thin in the water', idea: 'let the shallows rest a season and set weirs further out' });
  out.push(at([
    { topic: 'pollution', text: 'the muck running from the lime pits into the stream', idea: 'dig a settling pond below the pits' },
    { topic: 'wealth', text: 'how a body gets rich in a place like this', idea: k.cunning >= 1 ? 'buy cheap from the stranger-traders and sell dear at the fair' : 'something nobody here makes yet, and to make it first' },
    { topic: 'roads', text: 'the road washing out every spring', idea: 'a stone culvert, if the elders would pay for it' },
    { topic: 'quarrels', text: 'neighbours who will not speak to each other', idea: 'a feast where nobody may leave until they have spoken' },
    { topic: 'sickness', text: 'the cough going round the young ones', idea: 'boil the water, though they laugh at me for it' },
  ], `${c.id}:concern`));
  return out;
}

export type Angle = 'trade' | 'coin' | 'gossip' | 'sport' | 'mark' | 'help';
/** What they hope to get from talking to the stranger. */
export function angleOf(s: AmnesiacState, c: CharacterCard): { angle: Angle; line: string } {
  const k = capacitiesOf(c), life = lifeOf(c), concern = concernsOf(s, c)[0]!, g = gamesOf(s, c).find(x => x.best);
  const angle: Angle = k.cunning >= 1 && k.scruple <= 0 ? 'mark' : (life.coins ?? 0) < 3 ? 'coin' : at(['trade', 'gossip', 'sport', 'help'] as const, `${c.id}:angle`);
  const line = {
    mark: `You've a soft look about you, stranger. Fancy a wager, or something to buy?`,
    coin: `A stranger with a pack — you'll have coin, or something worth it. What are you carrying?`,
    trade: `You'll be wanting things, and I've things. Let's see what you carry.`,
    gossip: `New face! Sit — tell me where you've come from. Nothing happens here but the same faces.`,
    sport: g ? `Do you play ${g.game.name}? I've beaten most of this place at it, and I'm bored.` : `Do you know any games? I'm dying of boredom.`,
    help: `Maybe you're the one to help with ${concern.text}. I've a task for someone like you, and I'd make it worth your while.`,
  }[angle];
  return { angle, line };
}

export interface Petition { concern: Concern; task: string; offer: string }
/** What they want the stranger to do for them — residents recruit the player as much as the player recruits them. */
export function petitionOf(s: AmnesiacState, c: CharacterCard): Petition {
  const concern = concernsOf(s, c)[0]!, k = capacitiesOf(c), life = lifeOf(c);
  const task = ({
    crime: 'find out who is doing the thieving and bring me a name I can stand behind',
    food: 'speak for resting the shallows when the elders sit — they will hear a stranger',
    pollution: 'help me persuade the pit-men to dig a settling pond',
    wealth: 'go halves with me on a venture — your goods, my knowing who wants them',
    roads: 'gather three neighbours to haul stone for the culvert',
    quarrels: 'carry a word between two households who will not speak',
    sickness: 'tell people boiling water is no foolishness — they laugh at me, not at you',
  } as Record<string, string>)[concern.topic] ?? `help me with ${concern.text}`;
  const offer = (life.coins ?? 0) >= 4 ? 'I would pay you in coin' : k.scruple >= 1 ? 'I would owe you, and I pay my debts' : 'I would follow you a while, if you asked';
  return { concern, task, offer };
}

/** Answers about current doings, games and non-work problems; undefined when the question is elsewhere. */
export function pastimeReply(s: AmnesiacState, c: CharacterCard, asked: string): string | undefined {
  const t = asked.toLowerCase();
  if (/\b(how (can|could|may) i help|what (can|could) i do for you|do you need (help|anything)|need (my|a) hand|what do you need( from me)?|any work for me|is there (something|anything) i can do)\b/.test(t)) {
    const p = petitionOf(s, c);
    return `Since you ask — ${p.concern.text} gnaws at me. I need someone to ${p.task}. Do it, and ${p.offer}.`;
  }
  if (/\b(i('ll| will) (do it|help)|i accept|i'?ll take (it|the job))\b/.test(t)) {
    const p = petitionOf(s, c);
    return `Good. Then it's agreed: you'll ${p.task}. Come back to me when it's done — I don't forget who keeps their word.`;
  }
  const games = gamesOf(s, c);
  const named = GAMES.find(g => t.includes(g.id) || t.includes(g.name) || (g.id === 'dice' && /\bdice\b/.test(t)) || (g.id === 'draughts' && /\bcheckers\b/.test(t)) || (g.id === 'morris' && /\bmorris\b/.test(t)));
  if (named) {
    const mine = games.find(x => x.game.id === named.id);
    if (!mine) return `${named.name[0]!.toUpperCase() + named.name.slice(1)}? I never learned it. I play ${games.map(x => x.game.name).join(', ')} — pick one of those.`;
    const rate = Math.round(100 * mine.won / Math.max(1, mine.played));
    if (/\b(play|game|round|match|wager|bet)\b/.test(t) && /\b(want|will you|shall|let'?s|fancy|care to|how about)\b/.test(t))
      return `A round of ${named.name}? Gladly. ${rate >= 55 ? `Fair warning — I've won ${mine.won} of ${mine.played} against the folk here.` : `I lose more than I win, mind.`} Put something on it and it's more fun.`;
    return `${named.name[0]!.toUpperCase() + named.name.slice(1)} — ${named.rule}. I've played ${mine.played} rounds with the neighbours and won ${mine.won}.${mine.rival ? ` ${mine.rival} beats me more than anyone.` : ''} The trick is to ${named.tip}.`;
  }
  if (/\b(games?|play anything|for fun|pastimes?|leisure|free time|bored)\b/.test(t)) {
    const best = games.find(x => x.best)!;
    return `When the work's done? ${games.map(x => x.game.name).join(', ')}. ${best.game.name[0]!.toUpperCase() + best.game.name.slice(1)}'s my game — ${best.won} wins in ${best.played} rounds.${best.rival ? ` Only ${best.rival} gives me trouble.` : ''} You play?`;
  }
  if (/\bwhat (are|were) you (doing|up to)\b|\bwhat'?s (going on|happening)\b|\bbusy\b/.test(t)) {
    const a = activityOf(s, c);
    return a.working ? `Work, for now. But I'll stop for a stranger — ${angleOf(s, c).line}` : `Me? ${a.doing[0]!.toUpperCase() + a.doing.slice(1)}. Nothing that can't wait. ${angleOf(s, c).line}`;
  }
  if (/\b(problems?|troubles?|worr(y|ies|ied)|on your mind|concerns?|wrong (here|with)|fix|crime|thie(f|ves|ving)|pollution|shortage|get rich|money|wealth)\b/.test(t)) {
    const cs = concernsOf(s, c);
    const pick = cs.find(x => t.includes(x.topic) || (x.topic === 'wealth' && /\b(rich|money)\b/.test(t)) || (x.topic === 'crime' && /\bthie/.test(t)) || (x.topic === 'food' && /\b(fish|shortage)\b/.test(t))) ?? cs[0]!;
    return `What's on my mind is ${pick.text}. My notion is ${pick.idea}.${cs.length > 1 && pick !== cs[0] ? '' : cs[1] ? ` And then there's ${cs[1].text}.` : ''} What would you do about it?`;
  }
  return undefined;
}
