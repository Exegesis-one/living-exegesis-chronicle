// Real, deterministic resident exchanges, bootstrapped by cited book pedagogy.
// Learning replays every era from the stable founding seed; only displayed transcripts are bounded.
import type { AmnesiacState, CharacterCard } from './amnesiac';
import { answerDialogue, type ConversationMemory } from './dialogue';
import { hash } from './library';
import { lifeOf } from './livelihood';
import { mindOf } from './mind';
import { capacitiesOf } from './niche';
import { RECEPTION, registerOf, temperOf } from './pragmatics';
import { exemplarFor, freshLearning, learnConversation, preferredForm, type ConversationLearning, type ConversationForm, type ConversationOutcome } from './conversation-learning';
import type { Precedent } from './corpus-reasoning';

export const STRATEGIES = ['ask-work', 'gossip', 'belief', 'need', 'offer', 'demand', 'tale', 'jest'] as const;
export type Strategy = (typeof STRATEGIES)[number];
export const ERA_TICKS = 120;
export const BASE_ERAS = 4;
const MAX_TURNS = 3;
export interface Talker { id: string; weights: Record<Strategy, number>; fluency: number; talks: number; wins: number; best: Strategy; teacherId?: string; adept: number; learning: ConversationLearning }
export interface Exchange { era: number; speakerId: string; listenerId: string; strategy: Strategy; lines: { by: string; text: string }[]; success: boolean; reward: number; utility: ConversationOutcome; form: ConversationForm; exemplar?: Precedent }
export interface Colloquy { talkers: Record<string, Talker>; exchanges: Exchange[]; era: number; masterId?: string }
const nameOf = (c: CharacterCard) => [...c.entries].reverse().find(e => e.field === 'Name')?.value ?? 'neighbour';
const first = (c: CharacterCard) => nameOf(c).split(/\s+/)[0] ?? 'neighbour';
const tradeOf = (c: CharacterCard) => ([...c.entries].reverse().find(e => e.field === 'Occupation')?.value ?? 'neighbour').toLowerCase();
const at = <T,>(xs: readonly T[], seed: string): T | undefined => xs[(hash(seed) >>> 0) % Math.max(1, xs.length)];
export const aptitudeOf = (c: CharacterCard) => { const k = capacitiesOf(c); return Math.max(0, Math.min(4, k.cunning + k.plasticity + 1)); };
export function openingLine(s: AmnesiacState, a: CharacterCard, b: CharacterCard, st: Strategy, seed: string): string {
  const other = s.characters.find(x => x.id !== a.id && x.id !== b.id && x.communityId === a.communityId);
  const m = mindOf(s, a), bt = tradeOf(b), life = lifeOf(a);
  switch (st) {
    case 'ask-work': return at([`Good day, ${first(b)}. How goes the ${bt}'s work?`, `${first(b)}, what did you learn of your craft this season?`], seed) ?? 'What have you learned?';
    case 'gossip': return other ? `What do you make of ${nameOf(other)}?` : 'Do you remember the old days here?';
    case 'belief': return `I hold that ${m.beliefs[0]?.statement ?? 'the work must be done right'}. Do you believe it?`;
    case 'need': return life.food <= 1 ? 'Do you have food to spare? My store is bare.' : `What do you need, ${first(b)}?`;
    case 'offer': return `I can help you with the ${bt}'s work tomorrow, if you would like.`;
    case 'demand': return at(['Give me a hand with my work now.', 'Tell me what you owe me.'], seed) ?? 'Give me a hand now.';
    case 'tale': return 'Once, long ago, they say the first of us came here. Do you remember the story?';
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
const BALK = /(riddles|another way|you've lost me|don't follow|means nothing|no time for it|not playing|say it plainer|I don't know the word|Enough\.)/i;
let computing = false;

function converse(s: AmnesiacState, a: CharacterCard, b: CharacterCard, st: Strategy, form: ConversationForm, key: string, profiles: Map<string, ConversationLearning>, exemplarIndex?: number) {
  const lesson = exemplarIndex === undefined ? undefined : exemplarFor(a, exemplarIndex);
  const lines: Exchange['lines'] = [];
  // Separate working memories for the two interlocutors; never inherit the player's visit.
  const memories = new Map<string, ConversationMemory>();
  const utility: ConversationOutcome = { turns: 0, grounded: 0, reciprocal: 0, repairs: 0, repetition: 0, hostile: false };
  let said = lesson?.question ?? openingLine(s, a, b, st, key);
  let speaker = a, listener = b;
  const seen = new Set<string>();
  for (let t = 0; t < MAX_TURNS; t++) {
    const profile = profiles.get(listener.id);
    const reply = answerDialogue(s, listener, said, `I learned the ${tradeOf(listener)}'s work by practice.`, memories.get(listener.id), { kind: 'ambient' }, { simulation: true, speakerId: speaker.id, ...(profile ? { learning: profile } : {}) });
    memories.set(listener.id, reply.memory);
    const pedagogy = lesson && t === 0 ? exemplarFor(listener, exemplarIndex ?? 0).reading : undefined;
    const text = `${reply.body.replace(/^“|”$/g, '')}${pedagogy ? ` My reading of ${pedagogy.label}: ${pedagogy.maxim}` : ''}`;
    if (pedagogy) memories.set(listener.id, { ...reply.memory, fact: { topic: 'interpretation', claim: pedagogy.maxim, source: 'interpretation', cite: pedagogy.citation?.cite } });
    lines.push({ by: speaker.id, text: said }, { by: listener.id, text });
    utility.turns++;
    const hostile = ['insult', 'threat'].includes(reply.intent) || /Enough|watch your/i.test(text);
    const engaged = !BALK.test(text) && !hostile;
    const repeated = seen.has(text); seen.add(text);
    if (repeated) utility.repetition++;
    if (engaged && !repeated && (pedagogy || reply.memory.fact || ['reasoned', 'origin', 'lore', 'preference', 'need', 'belongings', 'story'].includes(reply.intent))) utility.grounded++;
    if (engaged && /\?/.test(text)) utility.reciprocal++;
    if (t > 0 && engaged && /what do you mean|what have you seen|why do you say/i.test(said)) utility.repairs++;
    if (hostile) { utility.hostile = true; break; }
    const reception = RECEPTION[temperOf(listener)][registerOf(said)];
    if (!engaged && reception < 0 && form === 'boundary') break;
    said = lesson?.followups[t] ?? (engaged ? form === 'explain' ? 'What would change your mind?' : 'Why do you say that?' : 'What do you mean? What have you seen yourself?');
    // Both residents speak and listen; passing the answer as the next question would be an echo.
    [speaker, listener] = [listener, speaker];
  }
  return { lines, utility, lesson };
}
const cache = new WeakMap<AmnesiacState, Map<string, Colloquy>>();
export function colloquyOf(s: AmnesiacState, communityId: string): Colloquy | undefined {
  if (computing) return undefined;
  const g = s.world?.communities.find(x => x.id === communityId);
  if (!g) return undefined;
  const people = g.residents.map(id => s.characters.find(c => c.id === id)).filter((c): c is CharacterCard => !!c && c.diedAt === undefined);
  const era = BASE_ERAS + Math.floor((s.world?.ticks ?? 0) / ERA_TICKS);
  const key = `${communityId}:${era}`;
  const bucket = cache.get(s) ?? new Map<string, Colloquy>();
  const hit = bucket.get(key); if (hit) return hit;
  computing = true;
  try {
    const talkers: Talker[] = people.map(p => ({ id: p.id, weights: blank(), fluency: 0, talks: 0, wins: 0, best: 'ask-work', adept: aptitudeOf(p), learning: freshLearning() }));
    const exchanges: Exchange[] = [];
    const n = people.length;
    const record = (i: number, j: number, e: number, st: Strategy, exemplarIndex?: number) => {
      const me = talkers[i], listener = talkers[j], a = people[i], b = people[j];
      if (!me || !listener || !a || !b) return;
      // Seeded exploration prevents the first winning form from becoming the only form ever tried.
      const explore: ConversationForm[] = ['inquire', 'explain', 'repair', 'boundary'];
      const form = exemplarIndex !== undefined ? 'inquire' : e % 4 === 0
        ? explore[hash(`${communityId}:${e}:${i}:form`) % explore.length] ?? 'inquire'
        : preferredForm(me.learning);
      const r = converse(s, a, b, st, form, `${communityId}:${e}:${i}`, new Map(talkers.map(t => [t.id, t.learning])), exemplarIndex);
      const learned = learnConversation(me.learning, form, r.utility, me.adept);
      me.learning = learned.learning;
      // Listening is educational too, but cannot award the listener another speaker victory.
      listener.learning = learnConversation(listener.learning, form, r.utility, listener.adept).learning;
      const success = learned.reward > 0;
      me.weights[st] = Math.max(0.1, me.weights[st] + learned.reward);
      me.talks++; if (success) { me.wins++; me.fluency += learned.reward; }
      exchanges.push({ era: e, speakerId: a.id, listenerId: b.id, strategy: st, lines: r.lines, success, reward: learned.reward, utility: r.utility, form, ...(r.lesson ? { exemplar: r.lesson.reading } : {}) });
    };
    // Three real, source-grounded inquiry lessons per speaker before competitive practice.
    if (n > 1) for (let i = 0; i < n; i++) for (let lesson = 0; lesson < 3; lesson++) record(i, (i + 1) % n, -1, lesson === 2 ? 'ask-work' : 'belief', lesson);
    for (let e = 0; n > 1 && e < era; e++) {
      for (let i = 0; i < n; i++) {
        const me = talkers[i]; if (!me) continue;
        const j = (i + 1 + (hash(`${communityId}:pair:${e}:${i}`) >>> 0) % (n - 1)) % n;
        record(i, j, e, choose(me.weights, `${communityId}:${e}:${i}:pick`));
      }
      for (let i = 0; i < n; i++) {
        const me = talkers[i], person = people[i]; if (!me || !person) continue;
        const model = [...talkers].filter(t => t.id !== me.id && t.fluency > me.fluency).sort((a, b) => b.fluency - a.fluency || a.id.localeCompare(b.id))[0];
        if (model && capacitiesOf(person).plasticity + (hash(`${communityId}:copy:${e}:${i}`) % 4) >= 2) {
          const fav = STRATEGIES.reduce((a, b) => model.weights[b] > model.weights[a] ? b : a, STRATEGIES[0]);
          me.weights[fav] += 2;
          me.learning.forms[preferredForm(model.learning)] += 2;
          me.teacherId = model.id;
        }
      }
    }
    for (const t of talkers) t.best = STRATEGIES.reduce((a, b) => t.weights[b] > t.weights[a] ? b : a, STRATEGIES[0]);
    const master = [...talkers].filter(t => t.wins).sort((a, b) => b.fluency - a.fluency || a.id.localeCompare(b.id))[0];
    // Preserve exemplar provenance alongside recent practice; weights never reset at a display window.
    const out: Colloquy = { talkers: Object.fromEntries(talkers.map(t => [t.id, t])), exchanges: [...exchanges.filter(x => x.exemplar), ...exchanges.filter(x => !x.exemplar).slice(-n * 3)], era, ...(master ? { masterId: master.id } : {}) };
    bucket.set(key, out); cache.set(s, bucket); return out;
  } finally { computing = false; }
}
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
export function learningOf(s: AmnesiacState, c: CharacterCard): ConversationLearning | undefined {
  return s.world?.civic?.profiles[c.id]?.learning ?? (c.communityId ? colloquyOf(s, c.communityId)?.talkers[c.id]?.learning : undefined);
}
export function colloquialReception(s: AmnesiacState, c: CharacterCard, text: string): number {
  const st = strategyOf(text), col = c.communityId ? colloquyOf(s, c.communityId) : undefined;
  if (!st || !col) return 0;
  const heard = col.exchanges.filter(x => x.listenerId === c.id && x.strategy === st);
  if (!heard.length) return 0;
  const rate = heard.filter(x => x.success).length / heard.length;
  return rate >= 0.6 ? 1 : rate <= 0.25 ? -1 : 0;
}
export function feudsOf(s: AmnesiacState, c: CharacterCard): { otherId: string; clashes: number }[] {
  const col = c.communityId ? colloquyOf(s, c.communityId) : undefined; if (!col) return [];
  const count = new Map<string, number>();
  for (const x of col.exchanges) {
    if (x.success) continue;
    const other = x.speakerId === c.id ? x.listenerId : x.listenerId === c.id ? x.speakerId : undefined;
    if (other) count.set(other, (count.get(other) ?? 0) + 1);
  }
  return [...count].filter(([, n]) => n >= 2).map(([otherId, clashes]) => ({ otherId, clashes }));
}
export function fluencyOf(s: AmnesiacState, c: CharacterCard): number {
  return s.world?.civic?.profiles[c.id]?.reward ?? (c.communityId ? colloquyOf(s, c.communityId)?.talkers[c.id]?.fluency ?? 0 : 0);
}
