// Colloquy: residents hold real multi-turn conversations with one another. Each opening line is
// built from the speaker's actual world (the listener's trade, a real neighbour, their own belief,
// need or tale); the listener answers through the same dialogue engine the player meets. Every
// exchange is scored (turns sustained, how the listener received the phrasing, whether the answer
// engaged rather than balked), and speakers reinforce the strategies that worked. Linguistically
// adept speakers (cunning + plasticity) earn heavily multiplied rewards, gather fluency, and are
// imitated by neighbours. Conversations continue every era of active time, so speech keeps evolving.
// Pure and deterministic, derived on demand; nothing is saved, so old books load unchanged.
import type { AmnesiacState, CharacterCard } from './amnesiac';
import { answerDialogue } from './dialogue';
import { hash } from './library';
import { lifeOf } from './livelihood';
import { mindOf } from './mind';
import { capacitiesOf } from './niche';
import { RECEPTION, registerOf, temperOf } from './pragmatics';

export const STRATEGIES = ['ask-work', 'gossip', 'belief', 'need', 'offer', 'demand', 'tale', 'jest'] as const;
export type Strategy = (typeof STRATEGIES)[number];
/** Active ticks per conversational era; prehistory supplies the first eras. */
export const ERA_TICKS = 120;
export const BASE_ERAS = 4;
const WINDOW = 8;
const MAX_TURNS = 3;

export interface Talker { id: string; weights: Record<Strategy, number>; fluency: number; talks: number; wins: number; best: Strategy; teacherId?: string; adept: number }
export interface Exchange { era: number; speakerId: string; listenerId: string; strategy: Strategy; lines: { by: string; text: string }[]; success: boolean; reward: number }
export interface Colloquy { talkers: Record<string, Talker>; exchanges: Exchange[]; era: number; masterId?: string }

const nameOf = (c: CharacterCard) => [...c.entries].reverse().find(e => e.field === 'Name')?.value ?? 'neighbour';
const first = (c: CharacterCard) => nameOf(c).split(/\s+/)[0]!;
const tradeOf = (c: CharacterCard) => ([...c.entries].reverse().find(e => e.field === 'Occupation')?.value ?? 'neighbour').toLowerCase();
const at = <T,>(xs: readonly T[], seed: string) => xs[(hash(seed) >>> 0) % xs.length]!;
/** Linguistic aptitude: 0 (plain tongue) to 4 (born talker). */
export const aptitudeOf = (c: CharacterCard) => { const k = capacitiesOf(c); return Math.max(0, Math.min(4, k.cunning + k.plasticity + 1)); };

/** An opening line built from what the speaker actually knows of the listener and the settlement. */
export function openingLine(s: AmnesiacState, a: CharacterCard, b: CharacterCard, st: Strategy, seed: string): string {
  const other = s.characters.find(x => x.id !== a.id && x.id !== b.id && x.communityId === a.communityId);
  const m = mindOf(s, a), bt = tradeOf(b), life = lifeOf(a);
  switch (st) {
    case 'ask-work': return at([`Good day, ${first(b)}. How goes the ${bt}'s work?`, `${first(b)}, what did you learn of your craft this season?`], seed);
    case 'gossip': return other ? at([`Have you spoken with ${nameOf(other)} lately?`, `What do you make of ${nameOf(other)}?`], seed) : `Do you remember the old days here?`;
    case 'belief': return `I hold that ${m.beliefs[0]?.statement ?? 'the work must be done right'}. Do you believe it?`;
    case 'need': return life.food <= 1 ? `Do you have food to spare? My store is bare.` : `What do you need, ${first(b)}?`;
    case 'offer': return `I can help you with the ${bt}'s work tomorrow, if you would like.`;
    case 'demand': return at([`Give me a hand with my work now.`, `Tell me what you owe me.`], seed);
    case 'tale': return `Once, long ago, they say the first of us came here. Do you remember the story?`;
    case 'jest': return `Ha — you look like a ${bt} who has lost the way home. Only joking.`;
  }
}

const blank = (): Record<Strategy, number> => Object.fromEntries(STRATEGIES.map(x => [x, 1])) as Record<Strategy, number>;
const choose = (w: Record<Strategy, number>, seed: string): Strategy => {
  const total = STRATEGIES.reduce((n, k) => n + Math.max(0.1, w[k]), 0);
  let r = ((hash(seed) >>> 0) % 10000) / 10000 * total;
  for (const k of STRATEGIES) { r -= Math.max(0.1, w[k]); if (r <= 0) return k; }
  return STRATEGIES[0];
};
const BALK = /(riddles|another way|you've lost me|don't follow|means nothing|no time for it|not playing|say it plainer|plainly|I don't know the word|Enough\.)/i;

/** One real exchange: speaker opens, listener answers through the dialogue engine, up to three turns. */
function converse(s: AmnesiacState, a: CharacterCard, b: CharacterCard, st: Strategy, key: string) {
  const lines: { by: string; text: string }[] = [];
  const tb = temperOf(b);
  let said = openingLine(s, a, b, st, key), memory, score = 0, turns = 0;
  for (let t = 0; t < MAX_TURNS; t++) {
    const reply = answerDialogue(s, b, said, '', memory);
    memory = reply.memory;
    lines.push({ by: a.id, text: said }, { by: b.id, text: reply.body.replace(/^“|”$/g, '') });
    const received = RECEPTION[tb][registerOf(said)] + (((hash(`${key}:${t}`) >>> 0) % 3) - 1);
    const engaged = !BALK.test(reply.body) && !['insult', 'threat'].includes(reply.intent);
    const hostile = /^(insult|challenge|threat)$/.test(reply.intent) || /Enough|watch your/i.test(reply.body);
    score += (engaged ? 1 : -1) + Math.sign(received) - (hostile ? 2 : 0);
    turns++;
    if (score < 0 || hostile) break;
    // The speaker carries the thread forward from what was just said, as people do.
    said = at([`Why do you say that?`, `And what happened then?`, `Tell me more of it.`, `Is that so? How do you know?`], `${key}:follow:${t}`);
  }
  return { lines, success: score > 0, score, turns };
}

const cache = new Map<string, Colloquy>();

/** All conversations of a settlement up to the current era; deterministic in residents and active time. */
export function colloquyOf(s: AmnesiacState, communityId: string): Colloquy | undefined {
  const g = s.world?.communities.find(x => x.id === communityId);
  if (!g) return undefined;
  const people = g.residents.map(id => s.characters.find(c => c.id === id)).filter((c): c is CharacterCard => !!c && c.diedAt === undefined);
  const era = BASE_ERAS + Math.floor((s.world?.ticks ?? 0) / ERA_TICKS);
  const key = `${communityId}|${people.map(p => p.id).join(',')}|${era}`;
  const hit = cache.get(key);
  if (hit) return hit;
  computing = true;
  try {
  const talkers: Talker[] = people.map(p => ({ id: p.id, weights: blank(), fluency: 0, talks: 0, wins: 0, best: 'ask-work', adept: aptitudeOf(p) }));
  const exchanges: Exchange[] = [];
  const n = people.length;
  for (let e = Math.max(0, era - WINDOW); n > 1 && e < era; e++) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1 + (hash(`${key}:pair:${e}:${i}`) >>> 0) % (n - 1)) % n;
      const me = talkers[i]!, st = choose(me.weights, `${communityId}:${e}:${i}:pick`);
      const r = converse(s, people[i]!, people[j]!, st, `${communityId}:${e}:${i}`);
      // Reward: turns sustained, multiplied steeply by aptitude — the gifted gain most from success.
      const reward = r.success ? r.turns * (1 + me.adept * 1.5) : -1;
      me.weights[st] = Math.max(0.1, me.weights[st] + reward);
      me.talks++; if (r.success) { me.wins++; me.fluency += reward; }
      exchanges.push({ era: e, speakerId: me.id, listenerId: people[j]!.id, strategy: st, lines: r.lines, success: r.success, reward });
    }
    // Imitation: those who failed this era copy the favourite strategy of a more fluent neighbour.
    for (let i = 0; i < n; i++) {
      const me = talkers[i]!, last = exchanges.at(-(n - i));
      if (last?.success) continue;
      const model = [1, 2].map(d => talkers[(i + d * (e + 1)) % n]!).filter(x => x.id !== me.id).sort((a, b) => b.fluency - a.fluency)[0];
      const k = capacitiesOf(people[i]!).plasticity;
      if (model && model.fluency > me.fluency && k + ((hash(`${key}:copy:${e}:${i}`) >>> 0) % 4) >= 2) {
        const fav = STRATEGIES.reduce((x, y) => model.weights[y] > model.weights[x] ? y : x, STRATEGIES[0]);
        me.weights[fav] += 2; me.teacherId = model.id;
      }
    }
  }
  for (const t of talkers) t.best = STRATEGIES.reduce((x, y) => t.weights[y] > t.weights[x] ? y : x, STRATEGIES[0]);
  const master = [...talkers].filter(t => t.wins).sort((a, b) => b.fluency - a.fluency || a.id.localeCompare(b.id))[0];
  const out: Colloquy = { talkers: Object.fromEntries(talkers.map(t => [t.id, t])), exchanges: exchanges.slice(-n * 3), era, ...(master ? { masterId: master.id } : {}) };
  if (cache.size > 64) cache.clear();
  cache.set(key, out);
  return out;
  } finally { computing = false; }
}

/** Which strategy a player line resembles, so listeners can judge it by what has worked locally. */
export function strategyOf(text: string): Strategy | undefined {
  const t = text.toLowerCase();
  if (/\b(haha|joke|joking|kidding)\b/.test(t)) return 'jest';
  if (/\b(once|long ago|story|tale)\b/.test(t)) return 'tale';
  if (/^(give|tell|bring|do|now)\b|\bnow!?$/.test(t)) return 'demand';
  if (/\bi (can|could|will) help\b|\blet me help\b/.test(t)) return 'offer';
  if (/\b(do you need|what do you need|spare)\b/.test(t)) return 'need';
  if (/\b(i (hold|believe)|do you believe)\b/.test(t)) return 'belief';
  if (/\b(your work|your craft|how goes|trade)\b/.test(t)) return 'ask-work';
  return undefined;
}

/** How a listener weighs the player's approach against local conversational experience (-1..1). */
export function colloquialReception(s: AmnesiacState, c: CharacterCard, text: string): number {
  const st = strategyOf(text), col = c.communityId ? colloquyOf(s, c.communityId) : undefined;
  if (!st || !col) return 0;
  const heard = col.exchanges.filter(x => x.listenerId === c.id && x.strategy === st);
  if (!heard.length) return 0;
  const rate = heard.filter(x => x.success).length / heard.length;
  return rate >= 0.6 ? 1 : rate <= 0.25 ? -1 : 0;
}

let computing = false;

/** Pairs whose exchanges keep failing carry a standing quarrel; derived from the record, never saved. */
export function feudsOf(s: AmnesiacState, c: CharacterCard): { otherId: string; clashes: number }[] {
  // Never rebuild the colloquy from inside one of its own exchanges.
  if (computing) return [];
  const col = c.communityId ? colloquyOf(s, c.communityId) : undefined;
  if (!col) return [];
  const count = new Map<string, number>();
  for (const x of col.exchanges) {
    if (x.success) continue;
    const other = x.speakerId === c.id ? x.listenerId : x.listenerId === c.id ? x.speakerId : undefined;
    if (other) count.set(other, (count.get(other) ?? 0) + 1);
  }
  return [...count].filter(([, n]) => n >= 2).map(([otherId, clashes]) => ({ otherId, clashes }));
}

/** Ranks residents for authority by fluency: talkers who win conversations are trusted to settle them. */
export function fluencyOf(s: AmnesiacState, c: CharacterCard): number {
  return c.communityId ? colloquyOf(s, c.communityId)?.talkers[c.id]?.fluency ?? 0 : 0;
}
