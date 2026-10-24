// Biography: every resident's lived life, derived deterministically from the World Event Ledger.
// Characters store no memories; biographyOf reconstructs what they would remember from the dated,
// cited events they actually lived through, interpreted by their age at the time and their school
// of thought. A belief is always the lesson of a real event, so "why do you believe that?" walks
// back to something that genuinely happened. Pure, offline.
import { hash } from './library';
import { chronicleYear, characterName, type AmnesiacState, type CharacterCard } from './amnesiac';
import { creedOf, lifeOf } from './livelihood';
import { thinkerOf, type Thinker } from './philosophy';
import { mindsetOf } from './mythos';
import { chainFor, distanceTo, recallEvent, worldEvents, type WorldEvent } from './events';

export interface LifeMoment { age: number; year: number; text: string; kind: 'childhood' | 'apprenticeship' | 'turning' | 'recent' }
export interface Biography { age: number; born: number; archive: LifeMoment[]; belief: string; because: string; unless: string }

const trade = (c: CharacterCard) => (c.entries.find(e => e.field === 'Occupation')?.value ?? 'neighbour').toLowerCase();
const lower = (t: string) => t.replace(/^./, m => m.toLowerCase()).replace(/[.]+$/, '');
const pick = <T,>(xs: T[], seed: number) => xs[seed % xs.length]!;

/** Age is fixed by identity (16–78), so it never drifts between reloads. */
export const ageOf = (c: CharacterCard, _s?: AmnesiacState) => 16 + (hash(`${c.id}#age`) % 63);

/** The ledger seed is the founding geography, so every resident of one survey shares one history. */
export const historySeed = (s: AmnesiacState) => s.places.map(p => p.id).join('|') || 'empty-survey';
export const historyOf = (s: AmnesiacState) => worldEvents(historySeed(s), chronicleYear(s.world?.ticks ?? 0));

const UNLESS: Record<Thinker, string> = {
  socrates: 'if you can show me the question I have not asked myself',
  hume: 'if I see it fail with my own eyes, more than once',
  kant: 'if you can show me it would be wrong for everyone to hold it, not just me',
  spinoza: 'if you can show me what causes it, all the way down',
  james: 'if living by it stops working — that is the only test I trust',
  leibniz: 'if you show me a world where it fits better with everything else',
};

/** Reconstructs the life: real events from the ledger, plus apprenticeship and the recent simulated past. */
export function biographyOf(s: AmnesiacState, c: CharacterCard): Biography {
  const h = hash(c.id), age = ageOf(c, s), now = chronicleYear(s.world?.ticks ?? 0), born = now - age;
  const think = thinkerOf(c), job = trade(c), life = lifeOf(c);
  const community = s.world?.communities.find(g => g.id === c.communityId);
  const elders = s.characters.filter(x => x.id !== c.id && x.communityId === c.communityId && trade(x) === job && ageOf(x, s) > age);
  const teacher = elders[0] ? characterName(elders[0], 0) : pick(['an uncle who drank', 'a widow two doors down', 'nobody — they taught themselves from watching', 'a travelling hand who never came back'], h);
  const events = historyOf(s);
  const archive: LifeMoment[] = [];
  // Childhood: the earliest event they were alive for (or the player's inscribed memory for the hero).
  const childhoodEvent = events.find(e => e.kind !== 'founding' && distanceTo(e.year, age, now) === 'childhood');
  if (c.memory) archive.push({ age: Math.min(6 + h % 7, age), year: born + Math.min(6 + h % 7, age), kind: 'childhood', text: `Remembers ${lower(c.memory.text)}.` });
  else if (childhoodEvent) archive.push({ age: age - (now - childhoodEvent.year), year: childhoodEvent.year, kind: 'childhood', text: `${recallEvent(childhoodEvent, age, now, thinker, h).text}.` });
  archive.push({ age: Math.min(13 + h % 4, age), year: born + Math.min(13 + h % 4, age), kind: 'apprenticeship', text: `Learned to work as a ${job} under ${teacher}.` });
  // The formative chain: one real event, the lesson drawn from it, the belief it became.
  const chain = chainFor(events, age, now, thinker, h);
  if (chain && age > 20) {
    const ageThen = Math.max(9, age - (now - chain.event.year));
    archive.push({ age: Math.min(ageThen, age), year: chain.event.year, kind: 'turning', text: `${chain.memory}.` });
  }
  // A handful of other lived years give the archive depth without storing anything.
  const other = events.filter(e => e.kind !== 'founding' && e !== chain?.event && distanceTo(e.year, age, now) === 'witnessed');
  for (const e of other.filter((_, i) => i % Math.max(1, Math.ceil(other.length / 4)) === 0).slice(0, 4)) {
    archive.push({ age: age - (now - e.year), year: e.year, kind: 'recent', text: `${recallEvent(e, age, now, thinker, h + e.year).text}.` });
  }
  for (const e of life.log.filter(e => e.kind !== 'tale').slice(-3)) archive.push({ age, year: chronicleYear(e.tick), kind: 'recent', text: e.text.replace(/\.?$/, '.') });
  for (const r of (c.recollections ?? []).filter(r => r.withId !== 'player').slice(-2)) archive.push({ age, year: now, kind: 'recent', text: r.text.replace(/\.?$/, '.') });
  archive.sort((a, b) => a.year - b.year);
  const creed = creedOf(c), mind = mindsetOf(s, c);
  // Belief bottoms out in the chain: creed or myth as the statement, the event as the reason.
  const statement = creed ? lower(creed.tenet) : mind ? lower(mind.claim) : `a ${job}'s work is worth more than talk about it`;
  const teller = creed?.fromId ? s.characters.find(x => x.id === creed.fromId) : undefined;
  const because = chain
    ? `${chain.memory}${creed && teller ? `, and ${characterName(teller, 0)}'s telling of it at ${community?.name ?? 'home'} is how I came to hold it` : ''}`
    : creed ? `${teller ? `${characterName(teller, 0)} told it to me` : 'I heard it told'}${community ? ` at ${community.name}` : ''}, and it fits what I have seen`
    : 'I have watched it hold every season I have worked';
  return { age, born, archive, belief: statement, because, unless: UNLESS[think] };
}

export type LifeQuestion = 'happened' | 'believe' | 'why' | 'convince' | 'age' | 'teacher' | 'before';
const LIFE_CUES: [LifeQuestion, RegExp][] = [
  ['convince', /\b(convince|change (your|ur) mind|otherwise|prove (you|u) wrong|what would it take)\b/i],
  ['age', /\b(how old|your age|ur age|born)\b/i],
  ['teacher', /\b(who taught|teach you|learn(ed|t)? (it|that|your)|apprentice)\b/i],
  ['before', /\b(before (the|this)|used to be|long ago|in your youth|when you were young|childhood)\b/i],
  ['why', /\bwhy (do|d'?) ?(you|u) (believe|think|hold)\b/i],
  ['believe', /\bwhat (do|d'?) ?(you|u) (believe|hold|think is true)\b/i],
  ['happened', /\b(what happened to (you|u)|your (life|story)|tell me about (yourself|you)|who are (you|u))\b/i],
];
export const lifeQuestionOf = (asked: string) => LIFE_CUES.find(([, re]) => re.test(asked))?.[0] ?? null;

/** Answers the four anchor questions (and a few biographical ones) from the life archive. */
export function lifeAnswer(s: AmnesiacState, c: CharacterCard, q: LifeQuestion, n = 0): string {
  const b = biographyOf(s, c);
  const m = b.archive[(n + (q === 'before' ? 0 : b.archive.length - 1)) % Math.max(1, b.archive.length)];
  switch (q) {
    case 'age': return `“${b.age}, by my reckoning.${b.born < 1 ? ' Born before anyone here kept years.' : ` Born in year ${b.born}.`}”`;
    case 'teacher': return `“${(b.archive.find(x => x.kind === 'apprenticeship')?.text ?? 'Nobody taught me.').replace(/^Learned/, 'I learned')}”`;
    case 'before': { const child = b.archive.find(x => x.kind === 'childhood') ?? m; return child ? `“When I was ${child.age}: ${lower(child.text.replace(/^Remembers /, 'I remember '))}.”` : '“Much as it is now, but quieter.”'; }
    case 'believe': return `“I believe ${b.belief}.”`;
    case 'why': return `“Because ${b.because}.”`;
    case 'convince': return `“I would change my mind ${b.unless}.”`;
    default: {
      const lines = b.archive.slice(-3).map(x => `at ${x.age}, ${lower(x.text)}`);
      return `“${lines.length ? lines.join('; ').replace(/^./, x => x.toUpperCase()) : 'Not much worth telling'}.”`;
    }
  }
}

/** The shared history itself, for the Chronicle: every event, dated and cited. */
export const chronicleEvents = (s: AmnesiacState): WorldEvent[] => historyOf(s);
