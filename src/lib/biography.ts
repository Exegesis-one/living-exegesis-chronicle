// Biography: every resident's lived life, derived deterministically from what the world has actually recorded.
// Books supply only the tone of formative episodes; the dated events come from the simulation. Pure, offline.
import { hash } from './library';
import { chronicleYear, characterName, type AmnesiacState, type CharacterCard } from './amnesiac';
import { creedOf, lifeOf } from './livelihood';
import { thinkerOf, type Thinker } from './philosophy';
import { mindsetOf } from './mythos';

export interface LifeMoment { age: number; year: number; text: string; kind: 'childhood' | 'apprenticeship' | 'turning' | 'recent' }
export interface Biography { age: number; born: number; archive: LifeMoment[]; belief: string; because: string; unless: string }

const trade = (c: CharacterCard) => (c.entries.find(e => e.field === 'Occupation')?.value ?? 'neighbour').toLowerCase();
const lower = (t: string) => t.replace(/^./, m => m.toLowerCase()).replace(/[.]+$/, '');
const pick = <T,>(xs: T[], seed: number) => xs[seed % xs.length]!;

/** Age is fixed by identity (16–78), so it never drifts between reloads. */
export const ageOf = (c: CharacterCard, s: AmnesiacState) => 16 + (hash(`${c.id}#age`) % 63) + Math.max(0, chronicleYear(s.world?.ticks ?? 0) - 1) - Math.max(0, chronicleYear(firstTick(c)) - 1);
const firstTick = (c: CharacterCard) => Math.min(...(c.life?.log ?? []).map(e => e.tick), ...(lifeOf(c).stories ?? []).map(t => t.tick), Infinity) === Infinity ? 0 : Math.min(...(c.life?.log ?? []).map(e => e.tick), ...(lifeOf(c).stories ?? []).map(t => t.tick));

const TURNINGS: Record<Thinker, string[]> = {
  socrates: ['an argument with an elder they lost, and never stopped replaying', 'the year they asked a question nobody in the village would answer'],
  hume: ['the season a sure thing failed them, and they stopped trusting sure things', 'a promise broken by someone everyone vouched for'],
  kant: ['the time they kept a hard promise when breaking it would have cost nothing', 'a judgement they were forced to make, and still stand by'],
  spinoza: ['a loss they stopped raging at, once they saw how it had to happen', 'the day their anger passed and the work was still there'],
  james: ['a gamble on a stranger that paid off, so they kept gambling on people', 'a cure that worked for reasons nobody could explain'],
  leibniz: ['a disaster that, years on, turned out to have made room for something better', 'the flood that ruined one field and fed three others'],
};
const UNLESS: Record<Thinker, string> = {
  socrates: 'if you can show me the question I have not asked myself',
  hume: 'if I see it fail with my own eyes, more than once',
  kant: 'if you can show me it would be wrong for everyone to hold it, not just me',
  spinoza: 'if you can show me what causes it, all the way down',
  james: 'if living by it stops working — that is the only test I trust',
  leibniz: 'if you show me a world where it fits better with everything else',
};

/** Reconstructs the life: a childhood memory, an apprenticeship, a turning point, and the dated recent past. */
export function biographyOf(s: AmnesiacState, c: CharacterCard): Biography {
  const h = hash(c.id), age = ageOf(c, s), now = chronicleYear(s.world?.ticks ?? 0), born = now - age;
  const think = thinkerOf(c), job = trade(c), life = lifeOf(c);
  const community = s.world?.communities.find(g => g.id === c.communityId);
  const elders = s.characters.filter(x => x.id !== c.id && x.communityId === c.communityId && trade(x) === job && ageOf(x, s) > age);
  const teacher = elders[0] ? characterName(elders[0], 0) : pick(['an uncle who drank', 'a widow two doors down', 'nobody — they taught themselves from watching', 'a travelling hand who never came back'], h);
  const at = (a: number) => Math.min(a, age);
  const archive: LifeMoment[] = [];
  if (c.memory) archive.push({ age: at(6 + h % 7), year: born + at(6 + h % 7), kind: 'childhood', text: `Remembers ${lower(c.memory.text)}.` });
  archive.push({ age: at(13 + h % 4), year: born + at(13 + h % 4), kind: 'apprenticeship', text: `Learned to work as a ${job} under ${teacher}.` });
  if (age > 25) { const a = 22 + h % Math.max(1, age - 22); archive.push({ age: a, year: born + a, kind: 'turning', text: `Was changed by ${pick(TURNINGS[think], h >> 3)}.` }); }
  for (const e of life.log.filter(e => e.kind !== 'tale').slice(-4)) archive.push({ age: age - (now - chronicleYear(e.tick)), year: chronicleYear(e.tick), kind: 'recent', text: e.text.replace(/\.?$/, '.') });
  for (const r of (c.recollections ?? []).filter(r => r.withId !== 'player').slice(-2)) archive.push({ age, year: now, kind: 'recent', text: r.text.replace(/\.?$/, '.') });
  archive.sort((a, b) => a.year - b.year);
  const creed = creedOf(c), mind = mindsetOf(s, c);
  const belief = creed ? lower(creed.tenet) : mind ? lower(mind.claim) : `a ${job}'s work is worth more than talk about it`;
  const teller = creed?.fromId ? s.characters.find(x => x.id === creed.fromId) : undefined;
  const because = creed ? `${teller ? `${characterName(teller, 0)} told it to me` : 'I heard it told'}${community ? ` at ${community.name}` : ''}, and it fits what I saw when ${c.memory ? lower(c.memory.text) : 'I was young'}`
    : c.memory ? `I remember ${lower(c.memory.text)}, and nothing since has argued me out of it` : `I have watched it hold every season I have worked`;
  return { age, born, archive, belief, because, unless: UNLESS[think] };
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
