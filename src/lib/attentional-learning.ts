// Bounded social attention, not per-tick sentence simulation. Folk explanations never enter history.
import type { AmnesiacState, CharacterCard, Citation, Community } from './amnesiac';
import { hash } from './library';
import { capacitiesOf } from './niche';
import type { Lens } from './dialogue-gloss';
import { rationalizePractice, practiceClause, type Rationalization } from './schemas';

export const ATTENTION_EVERY = 40;
export const MAX_FOLK_BELIEFS = 8;
export const MAX_ATTENTION_EPISODES = 6;
export type LearningOccasion = 'family' | 'apprenticeship' | 'instruction' | 'trade' | 'gossip';
export interface FolkBelief {
  id: string; originId: string; parentId?: string; fromId?: string; communityId: string;
  practice: string; question: string; citation: Citation; rationalization: Rationalization;
  tick: number; generation: number; status: 'private' | 'received'; certainty: 'interpretation';
}
export interface AttentionEpisode {
  tick: number; otherId: string; occasion: LearningOccasion; fragment: string; question: string;
  beliefId: string; outcome: 'kept' | 'reframed' | 'open';
  /** Same 5W1H lens the player uses; optional so old saves load unchanged. */
  lens?: Lens; asked?: string;
}
export interface ResidentAttention { lastTick: number; beliefs: FolkBelief[]; episodes: AttentionEpisode[] }
const trade = (c: CharacterCard) => [...c.entries].reverse().find(e => e.field === 'Occupation')?.value.toLowerCase() ?? '';

/** Only observable ties select a partner; no access to another person's private model. */
export function learningOccasion(a: CharacterCard, b: CharacterCard): LearningOccasion {
  if (a.kin?.parents?.includes(b.id) || b.kin?.parents?.includes(a.id) || a.kin?.spouseId === b.id) return 'family';
  if (a.taught?.some(t => t.fromId === b.id) || b.taught?.some(t => t.fromId === a.id)) return 'instruction';
  if (trade(a) && trade(a) === trade(b)) return a.kin?.bornYear !== undefined || b.kin?.bornYear !== undefined ? 'apprenticeship' : 'trade';
  return 'gossip';
}

/** Select an existing practice through work, individual motifs and temperament, never a transcript. */
export function attendedPractice(c: CharacterCard, g: Community, tick: number) {
  const cap = capacitiesOf(c), work = trade(c).split(/\W+/).filter(w => w.length > 3);
  return g.customs.map(custom => {
    const t = custom.text.toLowerCase();
    const motif = Object.entries(c.motifVector ?? {}).reduce((n, [word, weight]) => n + (t.includes(word) ? Math.min(4, weight) : 0), 0);
    const interest = /water|basin|tool|store|token/.test(t) ? cap.cunning : /absent|dead|name|neighbour/.test(t) ? cap.scruple : cap.plasticity;
    const score = motif + work.filter(w => t.includes(w)).length * 3 + interest + (hash(`${c.id}:${custom.text}:${tick}`) >>> 0) / 4294967296;
    return { custom, score };
  }).sort((a, b) => b.score - a.score || a.custom.text.localeCompare(b.custom.text))[0]?.custom;
}

/** Canonical shared key, while the actual selected fragment stays verbatim in the episode. */
export function customQuestion(text: string): string {
  const clause = text.replace(/[.!?]+$/, '').replace(/^Each household /i, '').replace(/^At supper each neighbour /i, '').replace(/^Neighbours /i, '')
    .replace(/^leaves /i, 'leave ').replace(/^recalls /i, 'recall ').replace(/^A lamp is lit /i, 'light a lamp ').replace(/^Tools belonging to the dead are lent, never sold$/i, 'lend the tools of the dead instead of selling them')
    .replace(/^The keeper of the storehouse changes /i, 'change the keeper of the storehouse ');
  return `Why do we ${clause.replace(/^./, x => x.toLowerCase())}?`;
}

function remember(c: CharacterCard, belief: FolkBelief | undefined, episode: AttentionEpisode): CharacterCard {
  const old = c.attentional;
  return { ...c, attentional: { lastTick: episode.tick,
    beliefs: belief ? [...(old?.beliefs ?? []).filter(b => b.practice !== belief.practice), belief].slice(-MAX_FOLK_BELIEFS) : old?.beliefs ?? [],
    episodes: [...(old?.episodes ?? []), episode].slice(-MAX_ATTENTION_EPISODES) } };
}

/** Temperament picks the lens: curious ask how/why, wary ask who/what, elders ask when/where. */
export function residentLens(c: CharacterCard, tick: number): Lens {
  const cap = capacitiesOf(c), elder = c.kin?.bornYear !== undefined && c.kin.bornYear < -40;
  const pair: [Lens, Lens] = elder ? ['when', 'where'] : cap.scruple > cap.plasticity + cap.cunning / 2 ? ['who', 'what'] : ['how', 'why'];
  return pair[(hash(`${c.id}:lens:${tick}`) >>> 0) % 2] ?? 'why';
}
export function lensQuestion(lens: Lens, why: string): string {
  const clause = why.replace(/^Why do we /, '').replace(/\?$/, '');
  return ({ why, how: `How did we come to ${clause}?`, who: `Who first began to ${clause}?`, what: `What is it we do when we ${clause}?`,
    when: `When did we start to ${clause}?`, where: `Where was it first done, to ${clause}?` } as const)[lens];
}

/** One actual local exchange per community per cadence; repeated application is idempotent. */
export function growAttentionalLearning(s: AmnesiacState): AmnesiacState {
  const tick = s.world?.ticks ?? 0;
  if (!tick || tick % ATTENTION_EVERY !== 0) return s;
  return attentionRound(s, tick);
}

/** Pre-game training: the same exchange run for a few seeded rounds before the protagonist wakes. */
export const TRAINING_ROUNDS = 3;
export function trainResidents(s: AmnesiacState, rounds = TRAINING_ROUNDS): AmnesiacState {
  for (let i = 1; i <= rounds; i++) s = attentionRound(s, -i);
  return s;
}

function attentionRound(s: AmnesiacState, tick: number): AmnesiacState {
  if (!s.world) return s;
  let characters = s.characters;
  for (const g of s.world.communities) {
    const locals = characters.filter(c => c.communityId === g.id && c.diedAt === undefined && g.residents.includes(c.id));
    if (locals.length < 2 || !g.customs.length || locals.some(c => c.attentional?.lastTick === tick)) continue;
    const a = locals[(hash(`${g.id}:attention:${tick}`) >>> 0) % locals.length];
    if (!a) continue;
    const peers = locals.filter(b => b.id !== a.id && (a.bonds?.[b.id] ?? 0) >= 0).sort((x, y) => {
      const rank = (b: CharacterCard) => ({ family: 4, instruction: 3, apprenticeship: 2, trade: 1, gossip: 0 })[learningOccasion(a, b)];
      return rank(y) - rank(x) || (hash(`${a.id}:${x.id}:${tick}`) >>> 0) - (hash(`${a.id}:${y.id}:${tick}`) >>> 0);
    });
    const b = peers[0], custom = attendedPractice(a, g, tick);
    if (!b || !custom) continue;
    const question = customQuestion(custom.text), practice = practiceClause(question);
    // A material/event warrant must never be replaced by a folk account.
    if (s.world.events?.some(e => e.settlementId === g.id && e.text.toLowerCase().includes(practice))) continue;
    const source = a.attentional?.beliefs.find(belief => belief.practice === practice);
    const rationalization = source?.rationalization ?? rationalizePractice(s, a, question, true);
    if (!rationalization) continue;
    const id = `${a.id}:folk:${tick}`;
    const own: FolkBelief = source ?? { id, originId: id, communityId: g.id, practice, question, citation: custom.citation, rationalization, tick, generation: 0, status: 'private', certainty: 'interpretation' };
    const occasion = learningOccasion(a, b), cap = capacitiesOf(b);
    const trust = b.bonds?.[a.id] ?? 0;
    const receptive = !!source && trust >= 0 && cap.plasticity + trust + (occasion === 'family' || occasion === 'instruction' ? 2 : 0) >= -1;
    const reframe = receptive && cap.cunning + cap.plasticity > cap.scruple + 1;
    const variant = reframe ? rationalizePractice(s, b, question, true) : rationalization;
    const received: FolkBelief | undefined = receptive && variant ? { ...own, id: `${b.id}:folk:${tick}`, fromId: a.id, parentId: own.id,
      rationalization: variant, tick, generation: own.generation + 1, status: 'received' } : undefined;
    const lens = residentLens(a, tick);
    const episode = { tick, occasion, fragment: custom.text, question, beliefId: own.id, lens, asked: lensQuestion(lens, question) };
    characters = characters.map(c => c.id === a.id ? remember(c, own, { ...episode, otherId: b.id, outcome: 'kept' })
      : c.id === b.id ? remember(c, received, { ...episode, otherId: a.id, outcome: !received ? 'open' : reframe ? 'reframed' : 'kept' }) : c);
  }
  return characters === s.characters ? s : { ...s, characters };
}

export function heldFolkExplanation(c: CharacterCard, question: string): FolkBelief | undefined {
  const practice = practiceClause(question);
  return c.attentional?.beliefs.find(b => b.practice === practice);
}