// Biography: every resident's lived life, derived deterministically from the World Event Ledger.
// Characters store no memories; biographyOf reconstructs what they would remember from the dated,
// cited events they actually lived through, interpreted by their age at the time and their school
// of thought. A belief is always the lesson of a real event, so "why do you believe that?" walks
// back to something that genuinely happened. Pure, offline.
import { hash } from './library';
import { kinAge } from './kinship';
import { chronicleYear, characterName, type AmnesiacState, type CharacterCard } from './amnesiac';
import { creedOf, lifeOf } from './livelihood';
import { thinkerOf, type Thinker } from './philosophy';
import { mindsetOf } from './mythos';
import { incidentsOf, incidentsWitnessed, neighbourhoodOf } from './upbringing';
import { characterReading } from './recursive-reading';
import { chainFor, distanceTo, recallEvent, ledgerOf, type WorldEvent } from './events';

export interface LifeMoment { age: number; year: number; text: string; kind: 'childhood' | 'apprenticeship' | 'turning' | 'recent' }
export interface Biography { age: number; born: number; archive: LifeMoment[]; belief: string; because: string; unless: string }

const trade = (c: CharacterCard) => (c.entries.find(e => e.field === 'Occupation')?.value ?? 'neighbour').toLowerCase();
const lower = (t: string) => t.replace(/^./, m => m.toLowerCase()).replace(/[.]+$/, '');
const pick = <T,>(xs: T[], seed: number) => xs[(seed >>> 0) % xs.length];

/** Age is fixed by identity (16–78), so it never drifts between reloads. */
export const ageOf = (c: CharacterCard, s?: AmnesiacState) => kinAge(c, s);

/** The ledger seed is the founding geography, so every resident of one survey shares one history. */
export const historySeed = (s: AmnesiacState) => s.places.map(p => p.id).join('|') || 'empty-survey';
export const historyOf = (s: AmnesiacState) => ledgerOf(s);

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
  else if (childhoodEvent) archive.push({ age: age - (now - childhoodEvent.year), year: childhoodEvent.year, kind: 'childhood', text: `${recallEvent(childhoodEvent, age, now, think, h).text}.` });
  for (const i of incidentsOf(s, c)) archive.push({ age: i.age, year: i.year, kind: 'childhood', text: `${i.text.replace(/^./, x => x.toUpperCase())}; ever since, ${i.quirk}.` });
  if (age >= 13) archive.push({ age: Math.min(13 + h % 4, age), year: born + Math.min(13 + h % 4, age), kind: 'apprenticeship', text: `Learned to work as a ${job} under ${teacher}.` });
  // The formative chain: one real event, the lesson drawn from it, the belief it became.
  const chain = chainFor(events, age, now, think, h);
  if (chain && age > 20) {
    const ageThen = Math.max(9, age - (now - chain.event.year));
    archive.push({ age: Math.min(ageThen, age), year: chain.event.year, kind: 'turning', text: `${chain.memory}.` });
  }
  // A handful of other lived years give the archive depth without storing anything.
  const other = events.filter(e => e.kind !== 'founding' && e !== chain?.event && distanceTo(e.year, age, now) === 'witnessed');
  for (const e of other.filter((_, i) => i % Math.max(1, Math.ceil(other.length / 4)) === 0).slice(0, 4)) {
    archive.push({ age: age - (now - e.year), year: e.year, kind: 'recent', text: `${recallEvent(e, age, now, think, h + e.year).text}.` });
  }
  const ageAt = (y: number) => Math.max(0, Math.min(age, y - born));
  const uniqueLog = life.log.filter((e, i, xs) => e.kind !== 'tale' && xs.findIndex(x => x.text === e.text) === i);
  for (const e of uniqueLog.slice(-3)) { const y = chronicleYear(e.tick); archive.push({ age: ageAt(y), year: y, kind: 'recent', text: e.text.replace(/\.?$/, '.') }); }
  for (const r of (c.recollections ?? []).filter(r => r.withId !== 'player' && chronicleYear(r.tick) - born >= 14).slice(-2)) { const y = chronicleYear(r.tick); archive.push({ age: ageAt(y), year: y, kind: 'recent', text: r.text.replace(/\.?$/, '.') }); }
  // Distinct beats only, in the order they were lived.
  const seen = new Set<string>();
  const distinct = archive.filter(m => !seen.has(m.text) && (seen.add(m.text), true));
  archive.length = 0; archive.push(...distinct);
  archive.sort((a, b) => a.age - b.age || a.year - b.year);
  const creed = creedOf(c), mind = mindsetOf(s, c);
  // Belief bottoms out in the chain: creed or myth as the statement, the event as the reason.
  const recursive = characterReading(s, c);
  const statement = creed ? lower(creed.tenet) : recursive?.finalOutput.principles[0] ? lower(recursive.finalOutput.principles[0]) : mind ? lower(mind.claim) : `a ${job}'s work is worth more than talk about it`;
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

export interface LifeEpoch { from: number; to: number; heading: string; sections: { label: string; lines: string[] }[] }
const BAND = (a: number) => a < 9 ? 'Childhood' : a < 17 ? 'Youth and apprenticeship' : a < 34 ? 'Early working years' : a < 51 ? 'Middle years' : 'Elder years';
const QUIET = ['the seasons turned without anything the neighbours would remember', 'the work was the same work, and that was its own kind of peace', 'they kept their head down and their larder full', 'little happened that anyone wrote down, though much was felt', 'the years went by in weather and labour'];
const SEEN = ['watched the {t} change colour with the seasons', 'learned which ground floods and which holds', 'noticed the birds come later each spring', 'saw scrub creep over ground nobody tended', 'counted the roofs of the settlement grow'];

/** Everything between one listed age and the next: who they dealt with, what they saw, what wounded
 *  them, what they came to believe. Reconstructed from the ledger, kin and saved life records. */
export function lifeEpochs(s: AmnesiacState, c: CharacterCard): LifeEpoch[] {
  const b = biographyOf(s, c), now = chronicleYear(s.world?.ticks ?? 0), born = b.born, job = trade(c), life = lifeOf(c);
  const ages = [...new Set(b.archive.map(m => m.age))].sort((x, y) => x - y);
  const name = (id?: string) => { const x = s.characters.find(y => y.id === id); return x ? characterName(x, 0) : null; };
  const events = historyOf(s), home = s.world?.communities.find(g => g.id === c.communityId);
  const terrain = s.world?.infill.find(p => p.id === home?.siteId)?.terrain ?? 'land';
  const neighbourhood = neighbourhoodOf(s, c).slice(0, 12);
  return ages.map((from, i) => {
    const to = Math.max(from, (ages[i + 1] ?? b.age + 1) - 1), y0 = born + from, y1 = born + to;
    const inSpan = (y: number) => y >= y0 && y <= y1;
    const sec: Record<string, string[]> = { 'Seminal moments': [], Interactions: [], Observations: [], Wounds: [], 'Beliefs and doubts': [] };
    const add = (k: string, t: string) => { const v = t.replace(/\.?$/, '.').replace(/^./, x => x.toUpperCase()); if (!sec[k]!.includes(v)) sec[k]!.push(v); };
    for (const m of b.archive.filter(m => m.age === from)) add('Seminal moments', m.text);
    for (const e of events.filter(e => e.kind !== 'founding' && inSpan(e.year))) {
      const at = `age ${e.year - born}: `;
      const mine = e.witnesses?.includes(c.id);
      if (mine && /raid|crime/.test(e.kind) && e.witnesses?.[1] === c.id) add('Wounds', at + e.text);
      else if (mine && (e.kind === 'marriage' || e.kind === 'birth')) add('Seminal moments', at + e.text);
      else if (mine) add('Interactions', at + e.text);
      else if (e.settlementId && e.settlementId === c.communityId) add('Observations', `${at}heard of it at home — ${e.text.replace(/^./, x => x.toLowerCase())}`);
    }
    for (const kid of c.kin?.children ?? []) { const k = s.characters.find(x => x.id === kid); const y = k?.kin?.bornYear; if (k && y !== undefined && inSpan(y)) add('Seminal moments', `age ${y - born}: ${characterName(k, 0)} was born`); }
    for (const bd of (s.world?.buildings ?? []).filter(x => x.communityId === c.communityId && x.completedTick !== undefined && inSpan(chronicleYear(x.completedTick)))) {
      add(bd.builderId === c.id ? 'Seminal moments' : 'Observations', `age ${chronicleYear(bd.completedTick!) - born}: ${bd.builderId === c.id ? 'finished building' : 'saw raised'} the ${bd.name.toLowerCase()}${bd.state ? ` (now ${bd.state})` : ''}`);
    }
    for (const e of life.log.filter(e => inSpan(chronicleYear(e.tick)))) {
      const who = name(e.withId);
      add(e.kind === 'environment' ? 'Observations' : e.kind === 'tale' ? 'Beliefs and doubts' : 'Interactions', `age ${chronicleYear(e.tick) - born}: ${e.text}${who && !e.text.includes(who) ? ` (with ${who})` : ''}`);
    }
    for (const r of (c.recollections ?? []).filter(r => inSpan(chronicleYear(r.tick)) && chronicleYear(r.tick) - born >= 14)) add(r.stance === 'denied' ? 'Wounds' : 'Interactions', `age ${chronicleYear(r.tick) - born}: ${r.text}`);
    for (const st of (life.stories ?? []).filter(x => inSpan(chronicleYear(x.tick)))) add('Beliefs and doubts', `age ${chronicleYear(st.tick) - born}: ${st.held === 'believes' ? 'came to believe' : st.held === 'doubts' ? 'heard and doubted' : `took to heart that ${st.tenet}, from`} “${st.text}”${st.fromId && name(st.fromId) ? `, as ${name(st.fromId)} told it` : ''}`);
    for (const w of incidentsWitnessed(s, c).filter(w => inSpan(w.year))) add('Interactions', `age ${w.year - born}: was there when ${name(w.ofId)} ${w.text.replace(new RegExp(`\\b${(name(c.id) ?? '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'g'), 'them')}`);
    for (const m of neighbourhood) for (const e of m.episodes.filter(e => inSpan(e.year))) add(m.tone === 'bitter' || m.tone === 'wary' ? 'Wounds' : 'Interactions', `age ${e.year - born}: ${e.text}`);
    const met = neighbourhood.filter(m => (m.count / Math.max(1, b.age - 3)) * (to - from + 1) >= 1).length;
    if (met && from >= 4) add('Observations', `met ${met} neighbour${met > 1 ? 's' : ''} day in, day out — roughly ${neighbourhood.reduce((n, m) => n + Math.round(m.count / Math.max(1, b.age - 3) * (to - from + 1)), 0)} meetings in these years`);
    if (i === ages.length - 1) add('Beliefs and doubts', `holds that ${b.belief} — and would change their mind ${b.unless}`);
    if (i === 0 && c.kin?.parents?.length) add('Seminal moments', `born to ${c.kin.parents.map(name).filter(Boolean).join(' and ')} of the ${c.kin.lineage} line`);
    if ((c.kin?.spurned ?? 0) > 0 && from >= 17 && from < 34) add('Wounds', `was turned away by those they courted${c.kin!.spurned! > 1 ? `, ${c.kin!.spurned} times` : ''}`);
    const h = hash(`${c.id}#epoch#${from}`);
    if (!sec['Interactions']!.length && !sec['Observations']!.length) add('Observations', `as a ${from < 17 ? 'child' : job} near ${home?.name ?? 'home'}, ${pick(SEEN, h)!.replace('{t}', terrain)}; ${pick(QUIET, h >>> 3)}`);
    return { from, to, heading: `${BAND(from)} · ${from === to ? `age ${from}` : `ages ${from}–${to}`}${now - born >= 0 ? '' : ''}`, sections: Object.entries(sec).filter(([, l]) => l.length).map(([label, lines]) => ({ label, lines: lines.slice(0, 8) })) };
  });
}

/** The shared history itself, for the Chronicle: every event, dated and cited. */
export const chronicleEvents = (s: AmnesiacState): WorldEvent[] => historyOf(s);
