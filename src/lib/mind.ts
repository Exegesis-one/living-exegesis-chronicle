// Character Mind: mental objects (memories, beliefs, doubts, commitments, questions) derived
// deterministically from the simulated life. Dialogue never stores lines — only these abstractions.
import { hash } from './library';
import type { AmnesiacState, CharacterCard } from './amnesiac';
import { biographyOf } from './biography';
import { creedOf, DRIVE_LABEL, FOODS, lifeOf } from './livelihood';
import { mindsetOf } from './mythos';
import { thinkerOf } from './philosophy';
import type { Speech } from './speech';
import { precedentFor } from './corpus-reasoning';

export type Temperament = 'patient' | 'irritable' | 'wary' | 'warm' | 'curious' | 'stoic';
export type ReasoningStyle = 'traditionalist' | 'skeptic' | 'pragmatist' | 'system' | 'naturalist' | 'questioner';
export interface MindMemory { id: string; ageAtEvent: number; year: number; event: string; weight: number; interpretation: string; kind: string }
export interface MindBelief { id: string; statement: string; support: string[]; confidence: number; challengeability: 'low' | 'medium' | 'high'; source: string }
export type ReactiveAttitude = 'gratitude' | 'suspicion' | 'resentment' | 'forgiveness' | 'curiosity' | 'concern' | 'receptivity' | 'reserve';
export interface SocialAppraisal { attitude: ReactiveAttitude; need: string; trust: number; stake: 'urgent' | 'relevant' | 'incidental'; reason: string }
export interface Mind {
  heritage: string; maxim: string;
  age: number; trade: string; temperament: Temperament; style: ReasoningStyle;
  memories: MindMemory[]; beliefs: MindBelief[]; doubts: string[]; commitments: string[]; questions: string[];
  concern: string; teacher: string; unless: string;
  needs: { hunger: number; security: number; belonging: number }; trust: number;
}

const TEMPERS: Temperament[] = ['patient', 'irritable', 'wary', 'warm', 'curious', 'stoic'];
const low = (t: string) => t.replace(/[“”]/g, '').replace(/^(Remembers|Was changed by) /, '').replace(/^./, m => m.toLowerCase()).replace(/[.]+$/, '');

const INTERPRET: Record<ReasoningStyle, string[]> = {
  traditionalist: ['the old ways held when nothing else did', 'what the elders kept, they kept for a reason'],
  skeptic: ['people are surer than they have any right to be', 'a story told often is still only one story'],
  pragmatist: ['what works matters more than what is said about it', 'you learn a thing by doing it, not discussing it'],
  system: ['one broken rule loosens all the others', 'everything here hangs together, or none of it does'],
  naturalist: ['things happen for causes, not for blame', 'the land does what it does; anger changes nothing'],
  questioner: ['the people who answer quickest know least', 'nobody here had asked the right question yet'],
};
const DOUBTS = [
  'whether the founders were as wise as the stories make them',
  'whether the custom protects us or only comforts us',
  'whether the elders would have judged differently if they had been hungry',
  'whether the reeve speaks for the town or only for the reeve',
  'whether the land can carry as many of us as are coming',
  'whether what I was taught was the whole of the craft',
];
const QUESTIONS = [
  'who decides which promises are sacred', 'what we owe the people who left', 'whether a law nobody remembers making still binds us',
  'why the hardest work is always paid least', 'what the young will keep of us', 'whether a stranger can belong here',
];

/** Bodily and social needs from livelihood alone; cheap enough for per-tick world reads. */
export function needsOf(c: CharacterCard): Mind['needs'] {
  const life = lifeOf(c);
  return { hunger: Math.max(FOODS.some(f => (life.stores[f] ?? 0) > 0) ? 0 : 1, 3 - life.food), security: Math.max(0, 3 - life.morale), belonging: life.drive === 'kinship' ? 2 : 0 };
}

export function mindOf(s: AmnesiacState, c: CharacterCard): Mind {
  const b = biographyOf(s, c), life = lifeOf(c), h = hash(c.id + ':mind');
  const think = thinkerOf(c), stance = mindsetOf(s, c)?.stance;
  const style: ReasoningStyle = b.age >= 55 && think !== 'hume' || stance === 'devout' ? 'traditionalist'
    : ({ hume: 'skeptic', james: 'pragmatist', kant: 'system', leibniz: 'system', spinoza: 'naturalist', socrates: 'questioner' } as const)[think];
  const temperament = life.morale < 2 && h % 2 ? 'irritable' : TEMPERS[Math.abs(h) % TEMPERS.length] ?? 'patient';
  const trade = (c.entries.find(e => e.field === 'Occupation')?.value ?? 'neighbour').toLowerCase();
  const memories: MindMemory[] = b.archive.map((m, i) => ({
    id: `m${i}`, ageAtEvent: Math.max(0, m.age), year: m.year, event: low(m.text), kind: m.kind,
    weight: m.kind === 'childhood' ? 8 : m.kind === 'turning' ? 9 : m.kind === 'apprenticeship' ? 6 : 3,
    interpretation: INTERPRET[style][(h + i) % 2] ?? INTERPRET[style][0] ?? '',
  }));
  const strong = [...memories].sort((a, b) => b.weight - a.weight);
  const creed = creedOf(c), mind = mindsetOf(s, c);
  const beliefs: MindBelief[] = [{ id: 'b0', statement: b.belief, support: strong.slice(0, 2).map(m => m.id), confidence: style === 'skeptic' ? 0.55 : 0.8, challengeability: style === 'traditionalist' ? 'low' : style === 'skeptic' || style === 'questioner' ? 'high' : 'medium', source: creed ? 'heard' : 'lived' }];
  if (strong[0]) beliefs.push({ id: 'b1', statement: strong[0].interpretation, support: [strong[0].id], confidence: 0.85, challengeability: 'medium', source: 'lived' });
  if (mind) beliefs.push({ id: 'b2', statement: mind.myth.practice, support: [], confidence: stance === 'doubter' ? 0.3 : 0.65, challengeability: stance === 'doubter' ? 'high' : 'medium', source: 'custom' });
  const creedHeld = s.world?.communities.find(g => g.id === c.communityId)?.creed;
  if (creedHeld) beliefs.push({ id: 'b3', statement: creedHeld.tenet, support: strong.slice(0, 1).map(m => m.id), confidence: 0.9, challengeability: 'low', source: 'custom' });
  const precedent = precedentFor(c, b.belief);
  return {
    heritage: precedent.label, maxim: precedent.maxim,
    age: b.age, trade, temperament, style, memories, beliefs,
    doubts: [DOUBTS[h % DOUBTS.length], DOUBTS[(h >>> 3) % DOUBTS.length]].filter((x): x is string => typeof x === 'string').filter((x, i, a) => a.indexOf(x) === i),
    commitments: [DRIVE_LABEL[life.drive].replace(/\btheir\b/g, 'my').replace(/\bthem\b/g, 'me'), `to finish the ${trade}'s work owed this season`],
    questions: [QUESTIONS[(h >>> 2) % QUESTIONS.length]].filter((x): x is string => typeof x === 'string'),
    concern: creedHeld ? `to see that ${creedHeld.tenet}` : DRIVE_LABEL[life.drive].replace(/\btheir\b/g, 'my').replace(/\bthem\b/g, 'me'),
    teacher: (b.archive.find(m => m.kind === 'apprenticeship')?.text.match(/under (.+?)\.?$/)?.[1]) ?? 'nobody in particular',
    unless: b.unless,
    needs: needsOf(c),
    trust: c.bonds?.['player'] ?? 0,
  };
}

/** Participant stance: evaluate the move's goodwill, cost and relevance before choosing words. */
export function appraiseSpeech(m: Mind, speech: Speech, previous?: ReactiveAttitude): SocialAppraisal {
  const urgent = speech.topic === 'food' && m.needs.hunger > 0;
  const relevant = urgent || speech.topic === 'work' || speech.topic === 'custom' || speech.topic === 'person';
  let attitude: ReactiveAttitude = 'reserve';
  let reason = 'The speaker has not yet made their purpose clear';
  if (speech.act === 'threat' || speech.act === 'insult') { attitude = 'resentment'; reason = 'The speaker is directing hostility at me'; }
  else if (speech.act === 'apology') { attitude = previous === 'resentment' || m.trust < 0 ? 'forgiveness' : 'receptivity'; reason = 'The speaker acknowledges a wrong, but repair is still owed'; }
  else if (speech.act === 'offer' || speech.act === 'promise') {
    attitude = m.trust < 0 || speech.condition || m.temperament === 'wary' ? 'suspicion' : relevant ? 'gratitude' : 'curiosity';
    reason = attitude === 'suspicion' ? 'A benefit may carry an obligation or hidden price' : urgent ? 'The offered help addresses my immediate hunger' : 'The speaker is volunteering something; I need to understand it';
  } else if (speech.act === 'evidence') { attitude = 'curiosity'; reason = 'A new claim needs a source before it can support a belief'; }
  else if (speech.act === 'challenge' || speech.act === 'contradict') { attitude = m.trust < 0 ? 'suspicion' : 'receptivity'; reason = 'A contested belief requires reasons, not retaliation'; }
  else if (speech.act === 'confession') { attitude = 'concern'; reason = 'The speaker is taking responsibility or exposing a vulnerability'; }
  else if (speech.act === 'request') { attitude = m.needs.hunger > 1 || m.trust < 0 ? 'reserve' : 'receptivity'; reason = 'I must weigh the requested cost against my commitments'; }
  return { attitude, reason, need: urgent ? 'food' : m.concern, trust: m.trust, stake: urgent ? 'urgent' : relevant ? 'relevant' : 'incidental' };
}

const NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
export const spokenAge = (n: number) => NUM[n] ?? (n < 100 ? `${TENS[Math.floor(n / 10)]}${n % 10 ? '-' + NUM[n % 10] : ''}` : String(n));
