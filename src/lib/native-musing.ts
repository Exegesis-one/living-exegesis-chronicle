// What a person has to say about a thing, and why they say that and not something else. Nothing here is written for the thing; every clause is drawn from the person's own record, and a clause is said only if the record has it:
//  - Taste: how often it fed them against how often they worked for it (ledger), and whether it ever made them ill (expectation of harm).
//  - The last time: how long ago they were last near it, and how that time went; how they feel today (mood, what they have put by) colours it.
//  - What they have come to prefer: another thing at their place that has fed them better for the work; they say what they have noticed in comparing the two.
//  - How they treat it: a way of preparing it they have used, with what it came to.
//  - What they might do: take up the other thing, or a way of preparing it, because of what is short or what is going well; whether others at their place have lately begun the same; whether there is anything to be had by it.
//  - Where they were before: what they were just telling of, if it bears on this.
// Each thing named is a link to another telling. Which things are named is chosen by what matters most to them (worthOf), so a person goes on about what they care about.
import type { AccountSegment, NativeCivilization, NativePerson } from './native-civilization';
import { embodiedReferentPhrase, nativeConcepts } from './native-civilization';
import { worthOf } from './native-ledger';
import { qualityOf, EFFECT, METHODS, troublesOf, type Method, type Trouble } from './native-preparation';
export { troublesOf };
import { roleOf } from './native-foraging';
import { concernsOf } from './native-basins';
import { hash, rng } from './library';

/** Only what has been worked for or eaten is a thing they have a taste for; what was merely there is scenery. */
const tried = (k: string, s: { fed: number; work: number } | undefined) => !!s && k.startsWith('life:') && (s.work > 0 || s.fed > 0);
export const MUSING = { on: false, REASONS: 3, LINKS: 2, SHARE: 0.6, TURNS: 1 };
const rate = (s: { fed: number; work: number; n: number } | undefined) => (s ? (s.fed + 0.5) / (s.work + 1) : 0);
const METHOD: Record<string, string> = { raw: 'eat it as it comes', leach: 'soak it through first', pound: 'pound it', dry: 'dry it', bury: 'bury it a while', heat: 'put it to the fire' };
const METHODING: Record<string, string> = { raw: 'eating it as it comes', leach: 'soaking it through first', pound: 'pounding it', dry: 'drying it', bury: 'burying it a while', heat: 'putting it to the fire' };

export interface Musing { segments: AccountSegment[]; clauses: string[]; links: string[]; reasons: number }
/** The things this person cares about most, in order. */
export const caredFor = (p: NativePerson, n = 5) => Object.keys(p.ledger ?? {}).filter(k => tried(k, p.ledger![k])).sort((a, b) => worthOf(p, b) - worthOf(p, a) || (a < b ? -1 : 1)).slice(0, n);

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
  const led = p.ledger?.[ref]; if (!led || !tried(ref, led) || led.work + led.fed < 2) return;
  const r = rng(hash(`${w.descent.seed}:${p.id}:musing:${ref}:${variant}`)), pick = <T,>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)] ?? xs[0]!;
  const segs: AccountSegment[] = [], clauses: string[] = [], links = new Set<string>(); let reasons = 0, named = false;
  const add = (text: string, target?: string, kind?: string) => { segs.push(target ? { text, target } : { text }); if (target) links.add(target); if (kind) clauses.push(kind); };
  const concepts = nativeConcepts(w), cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1), said = new Set<string>();
  // A thing is called by the word this person has for it; the first time, what it is of is said with it, so two things that look alike in a phrase are still two things.
  const it = (id: string) => { const word = p.known[id]?.form?.join(' ') ?? '', thing = embodiedReferentPhrase(w, p.id, id, concepts.get(id)); if (!word) { if (said.has(id)) return pick(['that one', 'that kind']); said.add(id); return thing; } if (said.has(id)) return word; said.add(id); const kind = troublesOf(w, id)[0]; return `${word}, which is ${thing}${kind ? `, the ${WORD[kind.t].adj} kind` : ', the kind that gives no trouble'},`; };
  const short = (id: string) => p.known[id]?.form?.join(' ') || pick(['that kind', 'another like it']);
  const say = (kind: string, ...text: string[]) => { add(text.join(''), undefined, kind); reasons++; };
  const mood = p.mood ?? 0, store = p.store ?? 1, here = w.people.filter(o => o.diedAt === undefined && o.siteId === p.siteId && o.id !== p.id);
  const tries = Math.max(led.work, led.fed), myRate = rate(led), harm = p.expect?.[`food:${ref}>harm`], sick = harm && harm.n > 1 ? harm.miss / harm.n : 0;
  const hard = troublesOf(w, ref), main = hard[0], meal = p.lastMeal?.[ref], since = w.ticks - (meal?.tick ?? led.t1);
  const ago = since < 150 ? 'just the other day' : since < 800 ? 'a while back' : 'a long time ago';
  // Where it begins: what they were just on about, if this comes out of it.
  if (from && from !== ref && p.ledger?.[from] && tried(from, p.ledger[from])) { add(`${cap(it(from)).replace(/,$/, '')}, I was saying. `, from); add(pick(['It makes me think of ', 'And that brings me round to ', 'Which is not so far from ']), undefined, 'continuity'); }
  const allRates = [myRate, ...Object.entries(p.ledger ?? {}).filter(([k, s]) => k !== ref && tried(k, s) && s.work + s.fed >= 2).map(([, s]) => rate(s))].sort((a, b) => b - a), place = allRates.indexOf(myRate) / Math.max(1, allRates.length - 1);
  const likes = sick < 0.2 && (allRates.length > 2 ? place <= 0.4 : myRate > 0.5), dislikes = sick > 0.3 || (allRates.length > 2 ? place >= 0.6 : myRate < 0.3);
  // 1. Taste, with its reason.
  add(cap(it(ref)).replace(/,$/, ''), ref); named = true;
  const fixedBy = main ? p.lessons?.[main.t] : undefined, solved = !!fixedBy && Object.keys(p.prep ?? {}).some(k => k === `${ref}|${fixedBy.m}` && (p.prep![k]!.ok >= 1));
  if (solved && main && sick <= 0.3) say('turned', pick([`. I never used to care for it - ${pick(WORD[main.t].because)} - until I learned to ${METHOD[fixedBy!.m] ?? fixedBy!.m}. Now it is one of mine. `, `. It used to be too ${WORD[main.t].adj} for me. Not since I started ${METHODING[fixedBy!.m] ?? fixedBy!.m}. `]));
  else
  if (sick > 0.3) say('harm', pick([` has made me ill ${often(harm!.miss, harm!.n)}, and I do not forget that. `, ` sat badly with me ${often(harm!.miss, harm!.n)}. I leave it alone now when I can. `]));
  else if (likes) say('liking', pick([', yes. I like it', '. I go back to it', '. It is one I am glad of']), main ? ` - though it is ${WORD[main.t].adj}. ` : pick([`; it fed me ${often(led.fed, tries)}. `, ' and it has never given me trouble. ']));
  else if (dislikes) say('disliking', main ? pick([`. I do not care for it; ${pick(WORD[main.t].because)}. `, `. It is ${WORD[main.t].adj}, and I have never got used to that. `]) : pick(['. It never came to much for me. ', '. I take it only when there is nothing else. ']));
  else say('neutral', main ? `. It is all right, though ${pick(WORD[main.t].because)}. ` : '. It is all right. ');
  // 2. The last time, as it was.
  if (meal) {
    const how = meal.method === 'raw' ? 'as it came' : `after ${METHODING[meal.method] ?? meal.method}`;
    if (meal.sick) say('last', pick([`The last time I had it, ${ago}, ${how}, it made me sick. `, `${cap(ago)} I ate it ${how} and was ill for it. `]));
    else if (meal.spoil > 0.35) say('last', pick([`The last time, ${ago}, it had begun to go off by the time I ate it. `, `I ate it ${ago}, ${how}, and it was past its best. `]));
    else if (meal.mult < 0.85) say('last', `${cap(ago)} I had it ${how}; most of it was fibre and I got little from it. `);
    else say('last', pick([`${cap(ago)} I had it ${how}, and it went down well. `, `The last time was ${ago}, ${how}, and I was glad of it. `]));
  } else add(pick([`I last had to do with it ${ago}. `, `It was ${ago} that I last came by it. `, `Last I saw of it was ${ago}. `, `I have not thought of it since ${ago}, until you asked. `]), ref, 'last');
  // Where it began for them: the first contact near when they first met it, and who they were with.
  const site0 = Object.entries(led.at).sort((x, y) => y[1] - x[1])[0]?.[0], first = w.episodes.filter(e => (e.actor === p.id || e.listener === p.id) && e.tick >= led.t0 - 40 && e.tick <= led.t0 + 400).sort((x, y) => x.tick - y.tick)[0];
  const mate0 = first && w.people.find(o => o.id === (first.actor === p.id ? first.listener : first.actor)), st0 = w.sites.find(x => x.id === (first?.visitSiteId ?? site0));
  if (mate0 && mate0.id !== p.id && !from) { add(pick(['I first came by it with ', 'I met it first working beside ', 'It was ']), undefined, 'first'); add(mate0.name, mate0.id); add(st0 ? pick([' who showed me, at ', ' at ']) : '. '); if (st0) { add(st0.name, st0.ecologyId); add('. '); } reasons++; }
  // Today colours it.
  if (mood < -0.3) say('mood', pick(['I am not in a mood to be kind about it today. ', 'The days are hard enough that I only remember what went wrong with it. ', 'I am low today, and I know it makes me tell it sourer than it was. ', 'Ask me on a better day and I might say more for it. ']));
  else if (mood > 0.4) say('mood', pick(['It is a good day, which may be making me kinder to it than it deserves. ', 'Things are going well just now, so I tell it better than it was. ', 'I feel well today, and a thing I feel well about always tastes better in the telling. ', 'My spirits are up, so you are getting the generous version. ', 'It would be easy to say more for it than it earns, the mood I am in. ']));
  else if (store < 0.5) say('want', pick(['With so little put by, I think of it as a meal and nothing more. ', 'When the store is this low I stop caring what a thing is like and only what it fills. ', 'I have little in store, so I weigh it by what it fills. ', 'The store is bare, and it makes me count every mouthful. ', 'There is not much laid by, so it matters what a thing is worth to the belly. ']));
  // 3. What they have come to notice across everything they eat.
  const known = Object.entries(p.ledger ?? {}).filter(([k, s]) => tried(k, s) && s.work + s.fed >= 2 && k !== ref).map(([k, s]) => ({ k, rt: rate(s), tr: troublesOf(w, k) }));
  const aversion = (['bitter', 'stringy', 'spoils', 'hunted'] as Trouble[]).map(t => { const has = known.filter(x => x.tr.some(y => y.t === t)), not = known.filter(x => !x.tr.some(y => y.t === t)); const hr = has.reduce((a, x) => a + x.rt, 0) / Math.max(1, has.length), nr = not.reduce((a, x) => a + x.rt, 0) / Math.max(1, not.length);
    return { t, has, gap: has.length >= 1 && not.length >= 1 ? nr - hr : 0 }; }).sort((a, b) => b.gap - a.gap || (a.t < b.t ? -1 : 1))[0];
  if (aversion && aversion.gap > 0.12 && !likes && (main?.t === aversion.t || r() < 0.5)) {
    add(pick(['I have noticed I do not care for anything ', 'It is not only this one: I find I do not like things that are ']), undefined, 'notice'); add(WORD[aversion.t].adj); add(pick([', like ', ' - ']));
    const ex = aversion.has.filter(x => x.k !== ref && p.known[x.k]?.form?.length).slice(0, 2); if (ex.length) { ex.forEach((x, i) => { if (i) add(' or '); add(short(x.k), x.k); }); add('. '); } else { segs.pop(); add(pick([', and it is not only this one. ', ' - this is only one of them. '])); } reasons++; }
  // The young, if there are any: what is hard about a thing weighs on whoever feeds them.
  const kids = w.people.filter(o => o.diedAt === undefined && o.parentIds?.includes(p.id));
  if (kids.length && main) { add(pick(['I think of ', 'I have to think of ']), undefined, 'young'); add(kids[0]!.name, kids[0]!.id); add(main.t === 'stringy' ? ', who cannot chew it as I can. ' : main.t === 'bitter' ? ', who will not eat what bites back. ' : main.t === 'spoils' ? ', for I cannot be sure it will be fit by the time it is wanted. ' : ', for I cannot spare a day for chasing. '); reasons++; }
  // 4. What they would rather have, and why.
  const trouble = aversion && aversion.gap > 0.12 ? aversion.t : main?.t;
  const alt = known.filter(x => x.rt > myRate * 1.2 && (!trouble || !x.tr.some(y => y.t === trouble))).sort((a, b) => b.rt - a.rt || (a.k < b.k ? -1 : 1))[0];
  if (alt && !solved && (dislikes || !likes)) { add(pick(['I would rather have ', 'Give me ', 'If I had my choice it would be ']), undefined, 'prefer'); add(it(alt.k).replace(/,$/, ''), alt.k); add(trouble ? ` - it is not ${WORD[trouble].adj}. ` : '. '); reasons++; }
  // 5. What they might do about it, and why now.
  const mine = Object.keys(p.prep ?? {}).filter(k => k.startsWith(`${ref}|`)).map(k => k.split('|')[1]!);
  const fix = trouble ? answer(w, ref, trouble) : undefined, ownFix = fix && mine.includes(fix);
  const sharers = here.filter(o => tried(ref, o.ledger?.[ref]) && o.ledger![ref]!.fed > 0), doing = (m: string, id = ref) => here.filter(o => Object.keys(o.prep ?? {}).some(k => k.startsWith(`${id}|${m}`)));
  // A lesson from another food: told as how they came to it, and why they try it here.
  const lt = [trouble, ...hard.map(h => h.t)].find(t => t && p.lessons?.[t] && p.lessons[t]!.on !== ref), lesson = lt ? p.lessons![lt] : undefined;
  if (lesson && lt) { const trouble = lt;
    const usedHere = mine.includes(lesson.m), on = lesson.on;
    const noun = trouble === 'stringy' ? 'stringiness' : trouble === 'bitter' ? 'bitterness' : trouble === 'spoils' ? 'spoiling' : 'trouble';
    if (r() < 0.5) { add('I learned with ', undefined, 'lesson'); add(short(on), on); add(` that ${METHODING[lesson.m] ?? lesson.m} takes the ${noun} out of a thing. `); }
    else { add(cap(short(on)), on); add(` is what showed me ${METHODING[lesson.m] ?? lesson.m} is the answer to anything ${WORD[trouble].adj}. `, undefined, 'lesson'); }
    add(usedHere ? pick(['So I did the same with this one, and it answers. ', 'I carried that over to this, and it held. ']) : pick(['I mean to try the same here. ', 'It stands to reason it would do for this too; I will try it. ']), ref); reasons++;
    if (lesson.n >= 3) say('lesson-sure', pick(['I have done it enough times now that I do not have to think about it. ', 'It has never failed me yet. ']));
  } else if (fix && !ownFix && trouble) {
    const sameAsBefore = from && from !== ref && (() => { const t0 = troublesOf(w, from)[0]?.t; return t0 === trouble; })();
    if (sameAsBefore) add(pick(['The same would do for this: I could start ', 'What I said of the other goes for this too. I could start ']), undefined, 'plan');
    else add(pick(['I think I might try ', 'I mean to start ', 'I have been thinking I will begin ']), undefined, 'plan'); add(METHODING[fix] ?? fix, ref); add(`. ${pick(['That way ', 'If I did, ', 'I think '])}${WORD[trouble].cured[0] ?? 'it would be better'}. `); reasons++;
    const lately = doing(fix).length;
    if (lately >= 2) { add(pick([`Others here have taken it up ${lately * 3 >= here.length ? '- a good part of us now -' : 'lately'} and it is catching on. `, `It is spreading; I see more of them at it every season. `, `It is getting popular here. `]), undefined, 'popular'); reasons++; if (store >= 0.6) say('gain', pick(['If it goes on, those who have not the knack will give for what I put by, and I could do well out of it. ', 'There may be something to be had from it, if I am early. '])); }
    else if (lately === 0 && here.length) say('gain', pick(['No one else here does it, so I might be the only one with it, and that is worth something. ', 'Nobody about does it that way yet; I could have something to trade in that. ', 'None of the others do it yet. If it works, they will come to me. ', 'It is not done here at all. I would be first, and the first is the one others come to. ', 'I have not seen anyone else try it. I would like to be the one who knows how. ']));
  } else if (alt && store < 0.8) { add(pick(['So I will turn to ', 'I mean to go after ']), undefined, 'plan'); add(it(alt.k).replace(/,$/, ''), alt.k); add(pick([' more, with so little put by. ', ' more often, since the store is low. '])); reasons++; }
  else if (ownFix && trouble) say('way', `I ${METHOD[fix!] ?? fix}, and ${WORD[trouble].cured[0] ?? 'it helps'}. `);
  // Where another sees it differently.
  const rival = sharers.map(o => ({ o, rt: rate(o.ledger![ref]) })).find(x => Math.abs(x.rt - myRate) > 0.3);
  const rivalId = rival?.o.id;
  if (rival) { add(rival.o.name, rival.o.id); add(rival.rt > myRate ? pick([' likes it better than I do; I cannot see why. ', ' thinks well of it, and I think they are too kind. ']) : pick([' cannot stand it, and I have never quite understood that. ', ' likes it less than I do. ']), undefined, 'differ'); reasons++; }
  // Who else lives by it, so there is someone to ask.
  const home = Object.entries(led.at).sort((x, y) => y[1] - x[1] || (x[0] < y[0] ? -1 : 1))[0]?.[0], hs = w.sites.find(x => x.id === home), sh = sharers.sort((x, y) => y.ledger![ref]!.fed - x.ledger![ref]!.fed || (x.id < y.id ? -1 : 1))[0];
  const askId = sh && sh.id !== rivalId ? sh.id : undefined;
  if (sh && askId) { add(pick(['Ask ', 'You could ask ', 'Talk to ']), undefined, 'company'); add(sh.name, sh.id); add(hs ? ' - ' : '. '); if (hs) { add(`they know it as well as I do, from ${pick(['the ground at ', 'around '])}`); add(hs.name, hs.ecologyId); add('. '); } reasons++; }
  else if (hs) { add(pick(['It is at ', 'I come by it mostly at '])); add(hs.name, hs.ecologyId); add(pick([' that I come by it. ', ', if you want to see it. ']), undefined, 'where'); reasons++; }
  // What their life keeps coming back to, if it is not this.
  const cs = concernsOf(w, p), theme = cs.find(c => c.ref !== ref && ['kin', 'person', 'grudge', 'place'].includes(c.kind) && c.ref !== rivalId && c.ref !== askId) ?? cs.find(c => c.kind === 'trouble' && c.ref === main?.t);
  if (theme) {
    const who = (id: string) => w.people.find(o => o.id === id)?.name ?? 'someone';
    if (theme.kind === 'kin') { add(pick(['But it all comes back to ', 'Really, what I think about is ']), undefined, 'theme'); add(who(theme.ref), theme.ref); add(pick([', more than any of this. ', '. Everything I go after is for them. '])); }
    else if (theme.kind === 'person') { add(pick(['I would ask ', 'If you want the rest of it, ask ']), undefined, 'theme'); add(who(theme.ref), theme.ref); add(pick([' - there is no one I would rather go out with. ', '; we see most things the same way. '])); }
    else if (theme.kind === 'grudge') { add(pick(['Do not ask ', 'And do not believe what you hear from ']), undefined, 'theme'); add(who(theme.ref), theme.ref); add(pick([' about it. We do not see eye to eye. ', '; I have my reasons. '])); }
    else if (theme.kind === 'place') { const st = w.sites.find(x => x.id === theme.ref); if (st) { add(pick(['I will not go back to ', 'You will not find me at ']), undefined, 'theme'); add(st.name, st.ecologyId); add(pick([' for it, not after what it did to me. ', '; that place has cost me enough. '])); } }
    else if (theme.kind === 'trouble') add(pick([`It is always the ${theme.ref === 'stringy' ? 'stringy' : theme.ref === 'bitter' ? 'bitter' : theme.ref === 'spoils' ? 'spoiling' : 'hard-to-get'} ones with me. Half my days go on working round that. `, `Most of my trouble in life has been with food like this. `, `If there is one thing I have spent my life on, it is getting round things that are ${WORD[theme.ref as Trouble]?.adj ?? theme.ref}. `]), undefined, 'theme');
    reasons++;
  }
  void named;
  if (!segs.map(s => s.text).join('').trim()) return;
  return { segments: segs, clauses, links: [...links], reasons };
}

/** Whether a world's people can tell richly: of those who have worked for any food, most can say, of what they care for most, something with reasons and with more to follow; and somewhere in the world someone has weighed one thing against another and turned to a plan. */
export function richTellings(w: NativeCivilization) {
  const adults = w.people.filter(p => p.diedAt === undefined && caredFor(p, 1).length);
  let rich = 0; const seen = new Set<string>();
  for (const p of adults) { let prev: string | undefined, ok = 0; const cs = caredFor(p, 3); for (const ref of cs) { const m = musing(w, p, ref, prev); if (m && m.reasons >= MUSING.REASONS && m.links.length >= MUSING.LINKS) ok++; for (const c of m?.clauses ?? []) seen.add(c); prev = ref; } if (ok >= Math.min(2, cs.length)) rich++; }
  return { adults: adults.length, rich, turns: ['plan', 'compare'].filter(c => seen.has(c)).length, share: adults.length ? rich / adults.length : 0 };
}
