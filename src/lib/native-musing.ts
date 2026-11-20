// What a person has to say about a thing, and why they say that and not something else. Nothing here is written for the thing; every clause is drawn from the person's own record, and a clause is said only if the record has it:
//  - Taste: how often it fed them against how often they worked for it (ledger), and whether it ever made them ill (expectation of harm).
//  - The last time: how long ago they were last near it, and how that time went; how they feel today (mood, what they have put by) colours it.
//  - What they have come to prefer: another thing at their place that has fed them better for the work; they say what they have noticed in comparing the two.
//  - How they treat it: a way of preparing it they have used, with what it came to.
//  - What they might do: take up the other thing, or a way of preparing it, because of what is short or what is going well; whether others at their place have lately begun the same; whether there is anything to be had by it.
//  - Where they were before: what they were just telling of, if it bears on this.
// Each thing named is a link to another telling. Which things are named is chosen by what matters most to them (worthOf), so a person goes on about what they care about.
import { likeOf } from './native-likeness';
import type { AccountSegment, NativeCivilization, NativePerson } from './native-civilization';
import { embodiedReferentPhrase, nativeConcepts } from './native-civilization';
import { worthOf } from './native-ledger';
import { qualityOf, EFFECT, METHODS, troublesOf, type Method, type Trouble } from './native-preparation';
export { troublesOf };
import { roleOf } from './native-foraging';
import { phenotypeOf } from './organism-phenotype';
import { concernsOf } from './native-basins';
import { express } from './native-temperament';
import { resentOf, willOf } from './native-psyche';
import { hash, rng } from './library';

/** Only what has been worked for or eaten is a thing they have a taste for; what was merely there is scenery. */
const tried = (k: string, s: { fed: number; work: number } | undefined) => !!s && k.startsWith('life:') && (s.work > 0 || s.fed > 0);
export const MUSING = { on: false, REASONS: 3, LINKS: 2, SHARE: 0.6, TURNS: 1, /** how readily a need turns into saying what one's own record does not bear out */ LIE: 1.6 };
const livingCache = new WeakMap<object, Set<string>>();
/** Lineages still alive: a food is something living; the remains of the extinct are dug, not eaten. */
const livingOf = (w: NativeCivilization) => { const ns = w.descent.radiation.nodes; let s = livingCache.get(ns); if (!s) { s = new Set(ns.filter(n => n.extinctAt === undefined).map(n => n.id)); livingCache.set(ns, s); } return s; };
const nodeCache = new WeakMap<object, Map<string, NativeCivilization['descent']['radiation']['nodes'][number]>>();
const nodeOf = (w: NativeCivilization, id: string) => { const ns = w.descent.radiation.nodes; let m = nodeCache.get(ns); if (!m) { m = new Map(ns.map(n => [n.id, n])); nodeCache.set(ns, m); } return m.get(id); };
const METAPHOR: Record<string, string[]> = { mobility: ['the one that runs like water', 'the one you only ever see leaving'], size: ['the walking hill', 'the one that blocks out the sky'], sensing: ['the watcher', 'the one that hears you before you see it'],
  branching: ['the many-armed one', 'the one that is everywhere at once'], cohesion: ['the one that keeps to its own', 'the clump that will not be parted'], harvest: ['the sun-drinker', 'the one that lives on light'], ingestion: ['the hungry mouth', 'the one that eats everything'], memory: ['the one that remembers where it buried things'], manipulation: ['the clever-limbed one'], flexibility: ['the one that bends and does not break'] };
/** What the ground keeps of an extinct kind, from its own body: hard parts last, soft ones leave a print, and size tells one from another. */
function remainsOf(w: NativeCivilization, id: string): string {
  const ph = phenotypeOf(w, id); if (!ph) return 'bones';
  const L = ph.length, size = L < 0.01 ? 'tiny ' : L < 0.1 ? 'small ' : L < 1 ? '' : L < 3 ? 'great ' : 'huge ', sk = ph.s.skeleton, sup = ph.s.support;
  const kept = ph.niche === 'harvester' ? (sup === 'mineralised' ? 'stone stems' : sup === 'fibrous' ? 'black strands in the seam' : 'pressed film in the clay')
    : sk === 'shell' ? 'shells' : sk === 'jointed' ? 'jointed husks' : sk === 'internal' ? (L < 0.1 ? 'fine bones' : 'long bones') : 'faint prints in the stone';
  return `${size}${kept}`;
}
/** What a person calls a thing in plain words. What they have handled they name plainly, by what it is and is like and where they get it; what is out of their reach they can only say by likeness, from the one thing about it that stands out. */
export function referentName(w: NativeCivilization, p: NativePerson, id: string, first = true, r: () => number = Math.random): string {
  const n = nodeOf(w, id), word = p.known[id]?.form?.join(' ') ?? '', led = p.ledger?.[id];
  if (!n) { const c = nativeConcepts(w).get(id); return c ? embodiedReferentPhrase(w, p.id, id, c) : 'something I could not name to you'; }
  const role = roleOf(w, id), noun = role === 'plant' || n.niche === 'harvester' ? 'grower' : role === 'game' ? 'beast' : role === 'grub' ? 'grub' : n.niche === 'recycler' ? 'rot-eater' : n.niche === 'microbe' ? 'scum' : 'creature';
  const handled = !!led && (led.work > 0 || led.fed > 0) && n.extinctAt === undefined;
  if (handled) {
    const tr = troublesOf(w, id)[0], size = n.traits.size < 0.3 ? 'little ' : n.traits.size > 0.75 ? 'big ' : '';
    const adj = tr ? (tr.t === 'stringy' ? 'stringy ' : tr.t === 'bitter' ? 'bitter ' : tr.t === 'spoils' ? 'soft ' : '') : 'sweet ';
    const base = `the ${size}${adj}${noun}`; if (!first) return base;
    const home = Object.entries(led!.at).sort((a, b) => b[1] - a[1])[0]?.[0], st = w.sites.find(x => x.id === home);
    return `${base}${st ? ` from ${st.name}` : ''}`;
  }
  if (n.extinctAt !== undefined) { const lk = likeOf(w, p, id); return lk ? `the ${remainsOf(w, id)} like those of ${referentName(w, p, lk.kin, false, () => 0.5)}, left in the ground by ${noun}s that are gone` : `the ${remainsOf(w, id)} left in the ground by ${noun}s that are gone`; }
  const top = (Object.entries(n.traits) as [string, number][]).filter(([k]) => METAPHOR[k]).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0]?.[0] ?? 'size', m = METAPHOR[top]!, pickM = m[Math.floor(r() * m.length)]!;
  return first && word ? `${word}, ${pickM}` : pickM;
}
const rate = (s: { fed: number; work: number; n: number } | undefined) => (s ? (s.fed + 0.5) / (s.work + 1) : 0);
const METHOD: Record<string, string> = { raw: 'eat ⟦it⟧ as it comes', leach: 'soak ⟦it⟧ through first', pound: 'pound ⟦it⟧', dry: 'dry ⟦it⟧', bury: 'bury ⟦it⟧ a while', heat: 'put ⟦it⟧ to the fire' };
const METHODING: Record<string, string> = { raw: 'eating ⟦it⟧ as it comes', leach: 'soaking ⟦it⟧ through first', pound: 'pounding ⟦it⟧', dry: 'drying ⟦it⟧', bury: 'burying ⟦it⟧ a while', heat: 'putting ⟦it⟧ to the fire' };
/** The same, said of food in general (a lesson carried from another food). */
const METHODING_G: Record<string, string> = { raw: 'eating food as it comes', leach: 'soaking food through first', pound: 'pounding food', dry: 'drying food', bury: 'burying food a while', heat: 'putting food to the fire' };

export interface Musing { segments: AccountSegment[]; clauses: string[]; links: string[]; reasons: number }
/** The things this person cares about most, in order. */
export const caredFor = (p: NativePerson, n = 5, w?: NativeCivilization) => Object.keys(p.ledger ?? {}).filter(k => tried(k, p.ledger![k]) && (!w || livingOf(w).has(k))).sort((a, b) => worthOf(p, b) - worthOf(p, a) || (a < b ? -1 : 1)).slice(0, n);

/** What is hard about a food, read from what it is: what is in it, how tough, how fast it goes, what it takes to get. Largest first. */
const WORD: Record<Trouble, { adj: string; because: string[]; cured: string[] }> = {
  bitter: { adj: 'bitter', because: ['it is the sort of bitter that makes you wait before the next mouthful', 'it leaves a bite in the mouth that stays', 'there is something in it that turns the stomach', 'it tells you it is not quite right before it hurts you'], cured: ['the bitter would go out of it'] },
  stringy: { adj: 'stringy', because: ['you chew and chew and it is still there', 'it is all fibre', 'half of it comes back out of the mouth'], cured: ['the stringiness would be gone'] },
  spoils: { adj: 'quick to go off', because: ['by the next day it has turned', 'if it is not eaten at once it is not worth eating', 'it will not keep'], cured: ['it would keep'] },
  hunted: { adj: 'hard to come by', because: ['it costs a day of chasing for a mouthful', 'you are tired before you have it'], cured: [] } };
/** Which method answers a trouble: from what each method is known to do to it. */
function answer(w: NativeCivilization, ref: string, t: Trouble): Method | undefined {
  const q = qualityOf(w, ref); let best: Method | undefined, bv = 0.2;
  for (const m of METHODS) { const e = EFFECT[m], v = t === 'bitter' ? (e.tox[q.type] ?? 0) : t === 'stringy' ? e.fiber : t === 'spoils' ? e.spoil : 0; if (v > bv) { bv = v; best = m; } }
  return best;
}
const often = (n: number, of: number) => { const f = n / Math.max(1, of); return f > 0.85 ? 'nearly every time' : f > 0.6 ? 'most of the time' : f > 0.35 ? 'about half the time' : 'now and then'; };

export function musing(w: NativeCivilization, p: NativePerson, ref: string, from?: string, variant = 0): Musing | undefined {
  const ok = (k: string, st: { fed: number; work: number } | undefined) => tried(k, st) && livingOf(w).has(k);
  const led = p.ledger?.[ref]; if (!led || !ok(ref, led) || led.work + led.fed < 2) return;
  const r = rng(hash(`${w.descent.seed}:${p.id}:musing:${ref}:${variant}`)), pick = <T,>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)] ?? xs[0]!;
  const segs: AccountSegment[] = [], clauses: string[] = [], links = new Set<string>(); let reasons = 0, named = false;
  const add = (text: string, target?: string, kind?: string) => { segs.push(target ? { text, target } : { text }); if (target) links.add(target); if (kind) clauses.push(kind); };
  const concepts = nativeConcepts(w), cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1), said = new Set<string>();
  // A thing is called by the word this person has for it; the first time, what it is of is said with it, so two things that look alike in a phrase are still two things.
  const it = (id: string) => { const first = !said.has(id); said.add(id); return referentName(w, p, id, first, r); };
  const it0 = (id: string) => referentName(w, p, id, false, r);
  /** A thing named so it cannot be taken for another named in the same breath: with where it comes from when the plain names are the same. */
  const distinct = (id: string, other: string) => { const a = referentName(w, p, id, false, r); return a === referentName(w, p, other, false, r) ? referentName(w, p, id, true, r) : a; };
  const short = (id: string) => { const first = !said.has(id); said.add(id); return referentName(w, p, id, first, r); };
  const say = (kind: string, ...text: string[]) => { add(text.join(''), undefined, kind); reasons++; };
  const mood = p.mood ?? 0, store = p.store ?? 1, here = w.people.filter(o => o.diedAt === undefined && o.siteId === p.siteId && o.id !== p.id);
  const tries = Math.max(led.work, led.fed), myRate = rate(led), harm = p.expect?.[`food:${ref}>harm`], sick = harm && harm.n > 1 ? harm.miss / harm.n : 0;
  const hard = troublesOf(w, ref), main = hard[0], meal = p.lastMeal?.[ref], since = w.ticks - (meal?.tick ?? led.t1);
  const ago = since < 150 ? 'just the other day' : since < 800 ? 'a while back' : 'a long time ago';
  // Where it begins: what they were just on about, if this comes out of it.
  if (from && from !== ref && p.ledger?.[from] && ok(from, p.ledger[from])) { add(`${cap(it(from)).replace(/,$/, '')}, I was saying. `, from); add(pick(['Close to it in kind is ', 'Next to it I would set ', 'Of the same sort is ']), undefined, 'continuity'); }
  const allRates = [myRate, ...Object.entries(p.ledger ?? {}).filter(([k, s]) => k !== ref && ok(k, s) && s.work + s.fed >= 2).map(([, s]) => rate(s))].sort((a, b) => b - a), place = allRates.indexOf(myRate) / Math.max(1, allRates.length - 1);
  const likes = sick < 0.2 && (allRates.length > 2 ? place <= 0.4 : myRate > 0.5), dislikes = sick > 0.3 || (allRates.length > 2 ? place >= 0.6 : myRate < 0.3);
  // Fabrication. A need can make a person say what their own record does not bear out: keep others off a food they depend on, stand higher, put a bad meal on someone they hold a grudge against, or make their want sound worse.
  // How readily is their own: the less they hold to others (cohesion) and the sorer they are, the sooner a need becomes a story. Every lie is checkable: someone else's record, or their own another time, says otherwise.
  const honest = express(w, p, 'cohesion'), sore = resentOf(p), will = willOf(w, p), lean = (need: number) => Math.max(0, need) * (1 - honest) * MUSING.LIE + sore * 0.25;
  const eaters = here.filter(o => ok(ref, o.ledger?.[ref]) && o.ledger![ref]!.fed > 0), grudge = [...Object.entries(p.grudge ?? {}).filter(([, v]) => v > 0.15), ...Object.entries(w.affinity ?? {}).filter(([k, v]) => k.startsWith(`${p.id}>`) && v < -0.1).map(([k, v]) => [k.slice(p.id.length + 1), -v] as [string, number])].filter(([id]) => id !== p.id && w.people.some(o => o.id === id && o.diedAt === undefined)).sort((a, b) => b[1] - a[1])[0]?.[0];
  const kids0 = w.people.filter(o => o.diedAt === undefined && o.parentIds?.includes(p.id)), badMeal = !!meal && (meal.sick || meal.spoil > 0.35 || meal.mult < 0.85);
  const bestHere = eaters.reduce((a, o) => Math.max(a, rate(o.ledger![ref])), 0);
  // Courting: one with no bond yet who is warm toward someone wants to be thought well provided for.
  const bonded = (w.bonds ?? []).some(b => !b.endedAt && (b.a === p.id || b.b === p.id)), fancy = !bonded ? Object.entries(w.affinity ?? {}).filter(([k, v]) => k.startsWith(`${p.id}>`) && v > 1).sort((a, b) => b[1] - a[1])[0]?.[0].slice(p.id.length + 1) : undefined;
  let lie: 'hoard' | 'blame' | 'boast' | 'plead' | 'court' | undefined;
  if (likes && sick < 0.1 && eaters.length >= 2 && store < 0.8 && r() < lean(0.9 - store)) lie = 'hoard';
  else if (grudge && (badMeal || sick > 0.1 || dislikes) && r() < lean(0.6) + sore * 0.5) lie = 'blame';
  else if (will > 0.55 && bestHere > myRate * 1.2 && r() < lean(will - 0.35)) lie = 'boast';
  else if (store < 0.5 && kids0.some(k => (k.store ?? 0) >= 0.3) && r() < lean(0.7 - store) + 0.1) lie = 'plead';
  else if (fancy && store < 1 && w.people.some(o => o.id === fancy && o.diedAt === undefined) && r() < lean(1.1 - store)) lie = 'court';
  const hoarding = lie === 'hoard';
  // 1. Taste, with its reason.
  add(cap(it(ref)).replace(/,$/, ''), ref); named = true;
  const fixedBy = main ? p.lessons?.[main.t] : undefined, solved = !!fixedBy && Object.keys(p.prep ?? {}).some(k => k === `${ref}|${fixedBy.m}` && (p.prep![k]!.ok >= 1));
  if (hoarding) say('lie:hoard', pick(['. I would not touch ⟦it⟧ if I were you; ⟦it⟧ turns the stomach. ', '. Leave that one alone. ⟦It⟧ looks well enough, but ⟦it⟧ will make you ill. ', '. ⟦It⟧ is not worth the trouble - poor eating, and ⟦it⟧ sits badly. ']));
  else if (solved && main && sick <= 0.3) say('turned', pick([`. I never used to care for ⟦it⟧ - ${pick(WORD[main.t].because)} - until I learned to ${METHOD[fixedBy!.m] ?? fixedBy!.m}. Now ⟦it⟧ is one of mine. `, `. ⟦It⟧ used to be too ${WORD[main.t].adj} for me. Not since I started ${METHODING[fixedBy!.m] ?? fixedBy!.m}. `]));
  else
  if (sick > 0.3) say('harm', pick([` has made me ill ${often(harm!.miss, harm!.n)}, and I do not forget that. `, ` sat badly with me ${often(harm!.miss, harm!.n)}. I leave ⟦it⟧ alone now when I can. `]));
  else if (likes) say('liking', pick([', yes. I like ⟦it⟧', '. I go back to ⟦it⟧', '. ⟦It⟧ is one I am glad of']), main ? ` - though ⟦it⟧ is ${WORD[main.t].adj}. ` : pick([`; ⟦it⟧ fed me ${often(led.fed, tries)}. `, ' and ⟦it⟧ has never given me trouble. ']));
  else if (dislikes) say('disliking', main ? pick([`. I do not care for ⟦it⟧; ${pick(WORD[main.t].because)}. `, `. ⟦It⟧ is ${WORD[main.t].adj}, and I have never got used to that. `]) : pick(['. ⟦It⟧ never came to much for me. ', '. I take ⟦it⟧ only when there is nothing else. ']));
  else say('neutral', main ? `. ⟦It⟧ is all right, though ${pick(WORD[main.t].because)}. ` : '. ⟦It⟧ is all right. ');
  // 2. The last time, as ⟦it⟧ was (or as they would have ⟦it⟧).
  if (hoarding) say('lie:hoard', pick([`The last time I had ⟦it⟧, ${ago}, I was ill half the night. `, `I had some ${ago}, and I have not wanted ⟦it⟧ since. `]));
  else if (meal) {
    const how = meal.method === 'raw' ? 'as ⟦it⟧ came' : `after ${METHODING[meal.method] ?? meal.method}`;
    if (meal.sick) say('last', pick([`The last time I had ⟦it⟧, ${ago}, ${how}, ⟦it⟧ made me sick. `, `${cap(ago)} I ate ⟦it⟧ ${how} and was ill for ⟦it⟧. `]));
    else if (meal.spoil > 0.35) say('last', pick([`The last time, ${ago}, ⟦it⟧ had begun to go off by the time I ate ⟦it⟧. `, `I ate ⟦it⟧ ${ago}, ${how}, and ⟦it⟧ was past its best. `]));
    else if (meal.mult < 0.85) say('last', `${cap(ago)} I had ⟦it⟧ ${how}; most of ⟦it⟧ was fibre and I got little from ⟦it⟧. `);
    else say('last', pick([`${cap(ago)} I had ⟦it⟧ ${how}, and ⟦it⟧ went down well. `, `The last time was ${ago}, ${how}, and I was glad of ⟦it⟧. `]));
  } else add(pick([`I last had to do with ⟦it⟧ ${ago}. `, `It was ${ago} that I last came by ⟦it⟧. `, `Last I saw of ⟦it⟧ was ${ago}. `, since > 800 ? 'I had not thought of ⟦it⟧ in a long while, until you asked. ' : `I had ⟦it⟧ ${ago}, and had not thought of ⟦it⟧ since. `]), ref, 'last');
  if (lie === 'blame' && grudge) { add(pick(badMeal ? ['And that was ', 'That was all down to '] : ['If ⟦it⟧ is poor here, that is down to ', '⟦It⟧ was better before ']), undefined, 'lie:blame'); add(w.people.find(o => o.id === grudge)!.name, grudge); add(badMeal ? pick(['. They left ⟦it⟧ lying out where ⟦it⟧ would turn. ', ', who handled ⟦it⟧ before I did. I know what they are like. ', '. I would not have eaten ⟦it⟧ if they had not said ⟦it⟧ was fit. ']) : pick([', who picks ⟦it⟧ over before anyone else can get to ⟦it⟧. ', ' started taking more than their share. '])); reasons++; }
  if (lie === 'court' && fancy) { add(pick(['Not that I go short. I have more put by than most - ask ', 'I want for nothing, mind. You could ask ']), undefined, 'lie:court'); add(w.people.find(o => o.id === fancy)!.name, fancy); add(pick([' if you doubt ⟦it⟧. ', '; they know I am a good provider. '])); reasons++; }
  if (lie === 'plead' && kids0[0]) { add(pick(['And my ', 'You should know my ']), undefined, 'lie:plead'); add(kids0[0].name, kids0[0].id); add(pick([' has had nothing for days. Whatever you can spare. ', ' goes hungry most nights; I give them what I have. '])); reasons++; }
  // Where ⟦it⟧ began for them: the first contact near when they first met ⟦it⟧, and who they were with.
  const site0 = Object.entries(led.at).sort((x, y) => y[1] - x[1])[0]?.[0], first = w.episodes.filter(e => (e.actor === p.id || e.listener === p.id) && e.tick >= led.t0 - 40 && e.tick <= led.t0 + 400).sort((x, y) => x.tick - y.tick)[0];
  const mate0 = first && w.people.find(o => o.id === (first.actor === p.id ? first.listener : first.actor)), st0 = w.sites.find(x => x.id === (first?.visitSiteId ?? site0));
  if (mate0 && mate0.id !== p.id && !from) { const fv = Math.floor(r() * 3); add(['I first came by ⟦it⟧ with ', 'I met ⟦it⟧ first working beside ', '⟦It⟧ was '][fv]!, undefined, 'first'); add(mate0.name, mate0.id); add(fv === 2 ? (st0 ? ' who first showed ⟦it⟧ to me, at ' : ' who first showed ⟦it⟧ to me. ') : st0 ? ', at ' : '. '); if (st0) { add(st0.name, st0.ecologyId); add('. '); } reasons++; }
  // Today colours ⟦it⟧.
  if (mood < -0.3) say('mood', pick(['I am not in a mood to be kind about ⟦it⟧ today. ', 'The days are hard enough that I only remember what went wrong with ⟦it⟧. ', 'I am low today, and I know ⟦it⟧ makes me tell ⟦it⟧ sourer than ⟦it⟧ was. ', 'Ask me on a better day and I might say more for ⟦it⟧. ']));
  else if (mood > 0.4) say('mood', pick(['It is a good day, which may be making me kinder to ⟦it⟧ than ⟦it⟧ deserves. ', 'Things are going well just now, so I tell ⟦it⟧ better than ⟦it⟧ was. ', 'I feel well today, and a thing I feel well about always tastes better in the telling. ', 'My spirits are up, so you are getting the generous version. ', 'It would be easy to say more for ⟦it⟧ than ⟦it⟧ earns, the mood I am in. ']));
  else if (store < 0.5 && lie !== 'court') say('want', pick(['With so little put by, I think of ⟦it⟧ as a meal and nothing more. ', 'When the store is this low I stop caring what a thing is like and only what ⟦it⟧ fills. ', 'I have little in store, so I weigh ⟦it⟧ by what ⟦it⟧ fills. ', 'The store is bare, and ⟦it⟧ makes me count every mouthful. ', 'There is not much laid by, so it matters what a thing is worth to the belly. ']));
  // 3. What they have come to notice across everything they eat.
  const known = Object.entries(p.ledger ?? {}).filter(([k, s]) => ok(k, s) && s.work + s.fed >= 2 && k !== ref).map(([k, s]) => ({ k, rt: rate(s), tr: troublesOf(w, k) }));
  const aversion = (['bitter', 'stringy', 'spoils', 'hunted'] as Trouble[]).map(t => { const has = known.filter(x => x.tr.some(y => y.t === t)), not = known.filter(x => !x.tr.some(y => y.t === t)); const hr = has.reduce((a, x) => a + x.rt, 0) / Math.max(1, has.length), nr = not.reduce((a, x) => a + x.rt, 0) / Math.max(1, not.length);
    return { t, has, gap: has.length >= 1 && not.length >= 1 ? nr - hr : 0 }; }).sort((a, b) => b.gap - a.gap || (a.t < b.t ? -1 : 1))[0];
  if (aversion && aversion.gap > 0.12 && !likes && (main?.t === aversion.t || r() < 0.5)) {
    add(pick(['I have noticed I do not care for anything ', '⟦It⟧ is not only this one: I find I do not like things that are ']), undefined, 'notice'); add(WORD[aversion.t].adj); add(pick([', like ', ' - ']));
    const ex = aversion.has.filter(x => x.k !== ref && p.known[x.k]?.form?.length).slice(0, 2); if (ex.length) { ex.forEach((x, i) => { if (i) add(' or '); add(short(x.k), x.k); }); add('. '); } else { segs.pop(); add(pick([', and ⟦it⟧ is not only this one. ', ' - this is only one of them. '])); } reasons++; }
  // The young, if there are any: what is hard about a thing weighs on whoever feeds them.
  const kids = w.people.filter(o => o.diedAt === undefined && o.parentIds?.includes(p.id));
  if (kids.length && main) { add(pick(['I think of ', 'I have to think of ']), undefined, 'young'); add(kids[0]!.name, kids[0]!.id); add(main.t === 'stringy' ? ', who cannot chew ⟦it⟧ as I can. ' : main.t === 'bitter' ? ', who will not eat what bites back. ' : main.t === 'spoils' ? ', for I cannot be sure ⟦it⟧ will be fit by the time ⟦it⟧ is wanted. ' : ', for I cannot spare a day for chasing. '); reasons++; }
  // 4. What they would rather have, and why.
  const trouble = aversion && aversion.gap > 0.12 ? aversion.t : main?.t;
  const alt = known.filter(x => x.rt > myRate * 1.2 && (!trouble || !x.tr.some(y => y.t === trouble))).sort((a, b) => b.rt - a.rt || (a.k < b.k ? -1 : 1))[0];
  if (!hoarding && alt && !solved && (dislikes || !likes)) { add(pick(['I would rather have ', 'Give me ', 'If I had my choice ⟦it⟧ would be ']), undefined, 'prefer'); add(it(alt.k).replace(/,$/, ''), alt.k); add(trouble ? ` - it is not ${WORD[trouble].adj}. ` : '. '); reasons++; }
  // 5. What they might do about ⟦it⟧, and why now.
  const mine = Object.keys(p.prep ?? {}).filter(k => k.startsWith(`${ref}|`)).map(k => k.split('|')[1]!);
  const fix = trouble ? answer(w, ref, trouble) : undefined, ownFix = fix && mine.includes(fix);
  const sharers = here.filter(o => ok(ref, o.ledger?.[ref]) && o.ledger![ref]!.fed > 0), doing = (m: string, id = ref) => here.filter(o => Object.keys(o.prep ?? {}).some(k => k.startsWith(`${id}|${m}`)));
  // A lesson from another food: told as how they came to ⟦it⟧, and why they try ⟦it⟧ here.
  const lt = [trouble, ...hard.map(h => h.t)].find(t => t && p.lessons?.[t] && p.lessons[t]!.on !== ref), lesson = lt ? p.lessons![lt] : undefined;
  if (!hoarding && lesson && lt) { const trouble = lt;
    const usedHere = mine.includes(lesson.m), on = lesson.on;
    const noun = trouble === 'stringy' ? 'stringiness' : trouble === 'bitter' ? 'bitterness' : trouble === 'spoils' ? 'spoiling' : 'trouble';
    if (r() < 0.5) { add('I learned with ', undefined, 'lesson'); add(distinct(on, ref) === it0(ref) ? short(on) : short(on), on); add(` that ${METHODING_G[lesson.m] ?? lesson.m} takes the ${noun} out of it. `); }
    else { add(cap(short(on)), on); add(` is what showed me that ${METHODING_G[lesson.m] ?? lesson.m} is the answer to anything ${WORD[trouble].adj}. `, undefined, 'lesson'); }
    add(usedHere ? pick([`So I did the same with ${it0(ref)}, and that answered. `, `I carried what I learned over to ${it0(ref)}, and it held. `]) : pick([`I mean to try the same on ${it0(ref)}. `, `If ${METHODING_G[lesson.m] ?? lesson.m} cured ${distinct(on, ref)}, it should cure ${distinct(ref, on)}; I will try. `]), ref); reasons++;
    if (lesson.n >= 3) say('lesson-sure', pick(['I have done ⟦it⟧ enough times now that I do not have to think about ⟦it⟧. ', '⟦It⟧ has never failed me yet. ']));
  } else if (!hoarding && fix && !ownFix && trouble) {
    const sameAsBefore = from && from !== ref && (() => { const t0 = troublesOf(w, from)[0]?.t; return t0 === trouble; })();
    if (sameAsBefore) add(pick(['The same would do for this: I could start ', 'What I said of the other goes for this too. I could start ']), undefined, 'plan');
    else add(pick(['I think I might try ', 'I mean to start ', 'I have been thinking I will begin ']), undefined, 'plan'); add(METHODING[fix] ?? fix, ref); add(`. ${pick(['That way ', 'If I did, ', 'I think '])}${WORD[trouble].cured[0] ?? '⟦it⟧ would be better'}. `); reasons++;
    const lately = doing(fix).length;
    const ING = METHODING[fix] ?? fix, Cap = ING.charAt(0).toUpperCase() + ING.slice(1);
    if (lately >= 2) { add(pick([`Others here have taken to ${ING} ${lately * 3 >= here.length ? '- a good part of us now -' : 'lately'}, and the habit is spreading. `, `I see more of them ${ING} every season. `, `${Cap} is getting popular here. `]), undefined, 'popular'); reasons++; if (store >= 0.6) say('gain', pick([`If ${ING} goes on, those who have not the knack will give for what I put by, and I could do well out of the trade. `, `There may be something to be had from ${ING}, if I am early. `])); }
    else if (lately === 0 && here.length) say('gain', pick([`No one else here is ${ING}, so I might be the only one who can, and that is worth something. `, `Nobody about does ${ING} yet; I could have something to trade in that. `, `None of the others are ${ING} yet. If it works, they will come to me. `, `${Cap} is not done here at all. I would be first, and the first is the one others come to. `, `I have not seen anyone else try ${ING}. I would like to be the one who knows how. `]));
  } else if (!hoarding && alt && store < 0.8) { add(pick(['So I will turn to ', 'I mean to go after ']), undefined, 'plan'); add(it(alt.k).replace(/,$/, ''), alt.k); add(lie === 'court' ? ' more. ' : pick([' more, with so little put by. ', ' more often, since the store is low. '])); reasons++; }
  else if (ownFix && trouble) say('way', `I ${METHOD[fix!] ?? fix}, and ${WORD[trouble].cured[0] ?? '⟦it⟧ helps'}. `);
  // Where another sees it differently.
  const rival = sharers.map(o => ({ o, rt: rate(o.ledger![ref]) })).find(x => Math.abs(x.rt - myRate) > 0.3);
  const rivalId = rival?.o.id;
  if (lie === 'boast') { add(pick(['Nobody here gets more out of it than I do. ', 'There is no one about who knows it better than me. ', 'Ask anyone; they will tell you I am the one for this. ']), undefined, 'lie:boast'); reasons++; }
  else if (!hoarding && rival) { add(rival.o.name, rival.o.id); add(rival.rt > myRate ? pick([' likes it better than I do; I cannot see why. ', ' thinks well of it, and I think they are too kind. ']) : pick([' cannot stand it, and I have never quite understood that. ', ' likes it less than I do. ']), undefined, 'differ'); reasons++; }
  // Who else lives by it, so there is someone to ask.
  const home = Object.entries(led.at).sort((x, y) => y[1] - x[1] || (x[0] < y[0] ? -1 : 1))[0]?.[0], hs = w.sites.find(x => x.id === home), sh = sharers.sort((x, y) => y.ledger![ref]!.fed - x.ledger![ref]!.fed || (x.id < y.id ? -1 : 1))[0];
  const askId = sh && sh.id !== rivalId ? sh.id : undefined;
  if (!hoarding && sh && askId) { add(pick(['Ask ', 'You could ask ', 'Talk to ']), undefined, 'company'); add(sh.name, sh.id); add(hs ? ' - ' : '. '); if (hs) { add(`they know it as well as I do, from ${pick(['the ground at ', 'around '])}`); add(hs.name, hs.ecologyId); add('. '); } reasons++; }
  else if (hs && !hoarding) { if (r() < 0.5) { add('It is at '); add(hs.name, hs.ecologyId); add(' that I come by it. ', undefined, 'where'); } else { add('I come by it mostly at '); add(hs.name, hs.ecologyId); add(', if you want to see it. ', undefined, 'where'); } reasons++; }
  // 6. What to do, said to the one asking: an instruction they could carry out, from what this person has actually done or found.
  if (!hoarding) {
    const N1 = it0(ref), IMP: Record<string, string> = { raw: 'eat it as it comes', leach: 'soak it through first', pound: 'pound it', dry: 'dry it', bury: 'bury it a while', heat: 'put it to the fire' };
    const mk = solved ? fixedBy!.m : ownFix ? fix : lesson ? lesson.m : undefined, altSite = alt ? w.sites.find(x => x.id === Object.entries(p.ledger![alt.k]!.at).sort((m, n) => n[1] - m[1])[0]?.[0]) : undefined;
    if (mk && IMP[mk] && trouble) say('do', pick([`If you mean to eat ${N1}, ${IMP[mk]} first. `, `Before you eat ${N1}, ${IMP[mk]}. `]));
    else if (likes && hs) say('do', pick([`If you want ${N1}, go to ${hs.name}; that is where I get ${N1}. `, `You will find ${N1} at ${hs.name}; go there and take what you need. `]));
    else if (alt && altSite && (dislikes || !likes)) say('do', `Go to ${altSite.name} for ${it0(alt.k)} instead of ${N1}. `);
  }
  // What their life keeps coming back to, if it is not this.
  const cs = concernsOf(w, p), theme = cs.find(c => c.ref !== ref && ['kin', 'person', 'grudge', 'place'].includes(c.kind) && c.ref !== rivalId && c.ref !== askId) ?? cs.find(c => c.kind === 'trouble' && c.ref === main?.t);
  if (theme) {
    const who = (id: string) => w.people.find(o => o.id === id)?.name ?? 'someone';
    if (theme.kind === 'kin') { add(pick(['But it all comes back to ', 'Really, what I think about is ']), undefined, 'theme'); add(who(theme.ref), theme.ref); add(pick([', more than any food. ', '. Everything I go after is for them. '])); }
    else if (theme.kind === 'person') { add(pick(['I would ask ', 'If you want to know more, ask ']), undefined, 'theme'); add(who(theme.ref), theme.ref); add(pick([' - there is no one I would rather go out with. ', '; we see most things the same way. '])); }
    else if (theme.kind === 'grudge') { add(pick(['Do not ask ', 'And do not believe what you hear from ']), undefined, 'theme'); add(who(theme.ref), theme.ref); add(pick([' about it. We do not see eye to eye. ', '; I have my reasons. '])); }
    else if (theme.kind === 'place') { const st = w.sites.find(x => x.id === theme.ref); if (st) { add(pick(['I will not go back to ', 'You will not find me at ']), undefined, 'theme'); add(st.name, st.ecologyId); add(pick([' for it, not after what it did to me. ', '; that place has cost me enough. '])); } }
    else if (theme.kind === 'trouble') add(pick([`It is always the ${theme.ref === 'stringy' ? 'stringy' : theme.ref === 'bitter' ? 'bitter' : theme.ref === 'spoils' ? 'spoiling' : 'hard-to-get'} ones with me. Half my days go on working round that. `, `Most of my trouble in life has been with food like this. `, `If there is one thing I have spent my life on, it is getting round things that are ${WORD[theme.ref as Trouble]?.adj ?? theme.ref}. `]), undefined, 'theme');
    reasons++;
  }
  void named;
  // A bare "it" is only for a thing the sentence before has just named; otherwise the thing is named again, so no sentence leans on the one before it.
  { const N = it0(ref), Nl = N.toLowerCase(); let acc = '';
    for (const g of segs) {
      let out = ''; const src = g.text, re = /⟦(it|It)⟧/g; let last = 0, m: RegExpExecArray | null;
      while ((m = re.exec(src))) {
        out += src.slice(last, m.index); last = m.index + m[0].length;
        const before = acc + out, ends = [...before.matchAll(/[.!?]\s/g)].map(x => x.index! + 2), sStart = ends[ends.length - 1] ?? 0, pStart = ends[ends.length - 2] ?? 0;
        const near = before.slice(sStart).toLowerCase().includes(Nl) || before.slice(pStart, sStart).toLowerCase().includes(Nl);
        out += near ? m[1]! : m[1] === 'It' ? cap(N) : N;
      }
      g.text = out + src.slice(last); acc += g.text; }
  }
  // Sentence case: a name that opens a sentence is capitalised, one inside a sentence is not.
  let joined = '';
  for (const g of segs) { const start = !joined.trim() || /[.!?]\s*$/.test(joined); if (g.text) g.text = start ? g.text.charAt(0).toUpperCase() + g.text.slice(1) : /^The /.test(g.text) ? 't' + g.text.slice(1) : g.text; joined += g.text; }
  if (!segs.map(s => s.text).join('').trim()) return;
  return { segments: segs, clauses, links: [...links], reasons };
}

/** Whether a world's people can tell richly: of those who have worked for any food, most can say, of what they care for most, something with reasons and with more to follow; and somewhere in the world someone has weighed one thing against another and turned to a plan. */
export function richTellings(w: NativeCivilization) {
  const adults = w.people.filter(p => p.diedAt === undefined && caredFor(p, 1, w).length);
  let rich = 0; const seen = new Set<string>();
  for (const p of adults) { let prev: string | undefined, ok = 0; const cs = caredFor(p, 3, w); for (const ref of cs) { const m = musing(w, p, ref, prev); if (m && m.reasons >= MUSING.REASONS && m.links.length >= MUSING.LINKS) ok++; for (const c of m?.clauses ?? []) seen.add(c); prev = ref; } if (ok >= Math.min(2, cs.length)) rich++; }
  return { adults: adults.length, rich, turns: ['plan', 'compare'].filter(c => seen.has(c)).length, share: adults.length ? rich / adults.length : 0 };
}
