// The story of one thing she could be asked about (a food, a place, a person), told from her own record and through her theory
// (native-theory.ts). The beats are real: the first time she met it, the wounds she took from it and what she named as the cause,
// who taught her how to handle it, what was done there. She dwells on the beats her frame makes important (a person who names
// places dwells on where things happened, one who names causes on what did it, one who names persons on who was near), and the
// closing line is her theory applied: the same facts are explained three ways by three frames, and a belief she has seen fail is
// doubted if the frame is young and explained away if it is laden (Kuhn: anomalies are absorbed until they are too many). Every
// name in a story is a link to that thing's own story.
import { likeOf, inWords } from './native-likeness';
import { firstOf } from './native-firsts';
import type { NativeCivilization, NativePerson } from './native-civilization';
import { referentName } from './native-musing';
import { troublesOf } from './native-preparation';
import { grudgeOf } from './native-grievance';
import { theoryOf, type Frame } from './native-theory';
import { turn, gramOf, idiom, ren, frameClause } from './native-idiom';
import { hash } from './library';
import { LEARNING_PERIOD } from './native-power';
import { juvenile } from './native-grammar';
import { introPlace, introFood } from './native-introduce';
import { conceptsOf, symbolOf, nameOf as symName } from './native-concepts';
import { glossOf } from './native-discourse';
import { explainThing, companyOf, companyRefs, EVENT_WORD } from './native-explain';
import { NOT, met } from './native-deed-testimony';
import { useAccounts } from './native-uses';
import { likeTale, ARC_SAY } from './native-schema';
import { huntRate, REASONACT } from './native-foraging';

/** A practice she holds can be asked about like a thing: how she came by it, what it has done for her, who else does it, and why she thinks it works. The reason is lossy and read from her frame, not from the mechanism, so the same practice is explained several ways (switch, default off). */
export const PRACTICE = { on: false, /** chance a learner holds the reason of the one who taught her, not the one her own frame would give */ INHERIT: 0.7, /** success-biased inheritance: how strongly a better-hunting teacher raises the chance her reason is taken (0 = off) */ SEL: 0 };
REASONACT.frameOf = (w, p, k) => reasonOf(w, p, k)?.frame;
export const PRACTICE_NAME: Record<string, string> = { tracking: 'reading what the beasts leave', returning: 'going back to where game was taken' };
export const practiceRefs = (p: NativePerson): string[] => PRACTICE.on ? (p.skills ?? []).filter(k => k in PRACTICE_NAME).map(k => `practice:${k}`) : [];
/** Why it works, as each frame would say it. Same practice, different rationalisation. */
export const PRACTICE_REASON: Record<string, Record<Frame, string[]>> = {
  tracking: { cause: ['the beasts leave something of themselves where they pass, and the fresher it is the nearer they are', 'a beast cannot help leaving a mark of what it is doing'], place: ['the ground keeps what has walked on it, and a hunter who reads the ground is told where to go', 'every place holds the record of what was there'], person: ['those who showed it to me knew the beasts, and I trust that they knew why it holds', 'the old hunters read the ground and were not wrong; that is reason enough'] },
  returning: { cause: ['what gave game once has the thing in it that gives game, and it will again', 'a good place is good for a reason that does not leave it'], place: ['good ground stays good ground', 'the place remembers the game, and so the game returns to it'], person: ['our people have always gone back to where game was taken; those before us knew where', 'the ones who went before laid the way, and I follow it'] },
};
/** The reason she gives for a practice: the one she took from whoever taught her (with chance INHERIT, back along the line of teachers), else the one her own frame gives. Read-time and deterministic; nothing is stored. */
export function reasonOf(w: NativeCivilization, p: NativePerson, k: string, depth = 0): { text: string; inherited: boolean; from?: string; root: string; len: number; frame: Frame } | undefined {
  const ln = p.learnt?.[k], teacher = ln?.from ? w.people.find(x => x.id === ln.from) : undefined;
  const pInh = !teacher || PRACTICE.SEL <= 0 ? PRACTICE.INHERIT : Math.min(1, PRACTICE.INHERIT * 2 * Math.max(0, Math.min(1, 0.5 + PRACTICE.SEL * (huntRate(teacher) - huntRate(p)))));
  if (teacher && depth < 5 && (hash(`${p.id}:${k}:inherit`) % 1000) / 1000 < pInh) { const t = reasonOf(w, teacher, k, depth + 1); if (t) return { text: t.text, inherited: true, from: teacher.id, root: t.root, len: t.len + 1, frame: t.frame }; }
  const fr = theoryOf(w, p).frame, opts = PRACTICE_REASON[k]?.[fr]; return opts ? { frame: fr, text: opts[hash(`${p.id}:${k}:reason`) % opts.length]!, inherited: false, root: p.id, len: 0 } : undefined;
}
const HOW: Record<string, string> = { devised: 'I worked it out for myself', shown: 'was shown it by', worked: 'came on it working beside', raised: 'was raised to it by', told: 'was told of it by' };
export interface Link { ref: string; label: string }
/** `text` is the adult telling; `alt` the child's (concrete, names kept, no why) and the elder's (the frame as a rule, names she never knew worn away). */
export interface Beat { ord?: number; tick: number; kind: string; text: string; weight: number; frame?: Frame; links?: Link[]; alt?: { child?: string; elder?: string } }
export type Stage = 'story' | 'scar' | 'theory';
/** A child tells what she saw; one who has lived through wounds tells who did it; one whose frame has laden tells the rule. */
export const stageOf = (w: NativeCivilization, p: NativePerson): Stage => juvenile(p, w.ticks) ? 'story' : theoryOf(w, p).mature ? 'theory' : 'scar';
export interface Story { ref: string; title: string; beats: Beat[]; links: Link[]; frame: Frame }
const siteOf = (w: NativeCivilization, id: string) => (w.sites.find(s => s.id === id) as { name?: string } | undefined)?.name ?? 'that place';
const who = (w: NativeCivilization, id: string) => w.people.find(x => x.id === id)?.name ?? 'someone whose name I no longer have';
const ARE: Record<string, string> = { bitter: 'bitter and must be soaked', stringy: 'tough and stringy', spoils: 'soon gone soft' };
const VERB: Record<string, string> = { raw: 'eat it as it comes', leach: 'soak it through first', pound: 'pound it', dry: 'dry it', bury: 'bury it a while', heat: 'put it to the fire' };
const PAST: Record<string, string> = { befoul: 'fouled the water', poison: 'poisoned what others ate', infect: 'brought sickness', take: 'took what was not theirs', steal: 'stole a store', injure: 'hurt someone' };
const times = (n: number) => n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`;
const link = (ref: string, label: string): Link => ({ ref, label });
/** A learnt-skill key said in words: `use:life:23481:cover:site:3` is a use of that living kind, not a string to read out. */
export const skillWord = (w: NativeCivilization, p: NativePerson, k: string) => { const m = /^use:(life:\d+)/.exec(k); return m ? `the use of ${referentName(w, p, m[1]!, false, () => 0.5)}` : k.replace(/:.*/, ''); };
export const refName = (w: NativeCivilization, p: NativePerson, ref: string) => ref.startsWith('life:') ? referentName(w, p, ref, false, () => 0.5) : ref.startsWith('practice:') ? (PRACTICE_NAME[ref.slice(9)] ?? ref.slice(9)) : ref.startsWith('person:') ? who(w, ref.slice(7)) : ref.startsWith('place:') ? siteOf(w, ref.slice(6)) : ref;

/** A plain clause arranged the way her people arrange one: the order of doer, doing and thing; the place before or after; the doer left out where her speech leaves it out; and her own choice among the words for the doing. */
const LEX: Record<string, string[]> = {
  first: ['first came upon', 'first found', 'first met with', 'first took up'], sleep: ['sleep', 'lie down', 'keep my bed'], raised: ['raised', 'reared', 'kept and fed'],
  taught: ['showed me', 'taught me'], chose: ['chose to live among one another', 'took up one hearth', 'set up together', 'agreed to share a fire'],
  get: ['get', 'fetch', 'take', 'gather'],
};
const PRESENT = new Set(['sleep', 'get']);
function say(w: NativeCivilization, p: NativePerson, key: string, c: { S?: string; V?: string; O?: string; at?: string }): string {
  const g = gramOf(w, p), pool = LEX[key], V = pool ? pool[idiom(w, p, `lex:${key}`, pool.length)]! : c.V ?? key;
  return frameClause(g, { S: c.S === 'I' && g.drop === 2 ? '' : c.S ?? '', V, ...(c.O ? { O: c.O } : {}) }, c.at, undefined, PRESENT.has(key));
}
const cap = (t: string) => t.replace(/^\S/, c => c.toUpperCase());

const pick = <T,>(k: string, a: T[]): T => {
  const chosen = a[hash(k) % a.length];
  if (chosen === undefined) throw new Error('A story phrase requires a nonempty pool');
  return chosen;
};
const NEG = new Set(['grudge', 'theirs', 'deed']);
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
/** What is on her mind now, from how her body and days are going: it lifts the kinds of beat that bear on it. */
function pressing(p: NativePerson, now: number): { hurt: number; hunger: number; kind: Record<string, number> } {
  const hunger = clamp01((0.5 - (p.store ?? 0.5)) / 0.5), hurt = clamp01((1 - (p.health ?? 1)) * 0.7 + Math.max(0, -(p.mood ?? 0)) * 0.5);
  const grief = clamp01(p.resent ?? 0), guilt = clamp01(p.guilt ?? 0), tie = clamp01(p.attach ?? 0.5), parent = p.lastBirth !== undefined && now - p.lastBirth < 400 ? 1 : 0;
  return { hurt, hunger, kind: { fed: 1 + 2.5 * hunger + 0.6 * tie, 'lives-on': 1 + 2.5 * hunger, taught: 1 + 0.8 * tie + 0.6 * (p.trials ?? 0), bond: 1 + 0.8 * tie, kids: 1 + 1.6 * parent + 0.4 * tie, mate: 1 + 0.5 * tie, age: 1,
    grudge: 1 + 2 * grief + 1.2 * hurt, theirs: 1 + 1.2 * guilt + 0.8 * hurt, deed: 1 + 1.4 * hurt + 1.6 * guilt + 1.2 * grief, harm: 1 + 1.6 * hurt + 1.5 * hunger, fear: 1 + 1.4 * hurt, where: 1 + 1.2 * hurt + 0.8 * tie } };
}
/** She knows the listener is not from here, so she stops and unpacks the name out of her own materials: how it sounds in her symbols, what the symbol means to her, what passed between them. Nothing here is a kin word of ours. */
const OPEN: ((n: string) => string)[] = [n => `${n} — yes, excuse me, you would not know that name`, n => `I forget you are not from here. You would not know ${n}`, n => `${n}. How would you know that name? I will say who it is`, n => `${n} — let me say who, since you cannot know`];
export function introPerson(w: NativeCivilization, p: NativePerson, id: string): string {
  const o = w.people.find(x => x.id === id); if (!o) return '';
  const name = cap(o.name), ref = `person:${id}`, c = conceptsOf(w, p).filter(x => x.a === ref || x.b === ref).sort((a, b) => b.w - a.w)[0], verb = (k: string) => LEX[k]![idiom(w, p, `lex:${k}`, LEX[k]!.length)]!;
  const did: string[] = [];
  if (p.parentIds?.includes(id)) did.push(`the one who ${verb('raised')} me`); if (o.parentIds?.includes(p.id)) did.push(`the one whom I ${verb('raised')}`);
  if ((p.parentIds ?? []).some(x => o.parentIds?.includes(x))) did.push('the one raised by the same hand as I');
  const bond = (w.bonds ?? []).find(b => (b.a === p.id && b.b === id) || (b.b === p.id && b.a === id)); if (bond) did.push(`the one with whom I ${verb('chose')}${bond.endedAt ? ', until it ended' : ''}`);
  const got = Object.keys(p.learnt ?? {}).filter(k => p.learnt![k]!.from === id)[0]; if (got) did.push(`the one who ${verb('taught')} ${got}`);
  const how = glossOf(p) ?? 'relation', deed = (w.mores?.deeds ?? []).filter(d => d.actor === id && d.found).sort((x, y) => y.tick - x.tick)[0];
  const sym = c ? `In my own words, ${symName(symbolOf(w, p, ref))}; I mean ${c.gloss.replace(new RegExp(`^${o.name},\\s*`, 'i'), '')}.` : '';
  const rel = did.length ? `${name} is ${did.slice(0, 2).join(', and ')}.` : '';
  const dd = deed ? `${name} is the one of whom this is told: ${ren(w, p, name, deed.kind, siteOf(w, deed.siteId), deed.motive)}.` : '';
  const pl = `${name} ${o.diedAt !== undefined ? 'is dead; they slept at' : 'sleeps at'} ${siteOf(w, o.siteId)}.`;
  const company = companyOf(w, p, ref, name), chosen = (how === 'member' ? company ?? rel : how === 'presume' ? '' : how === 'symbol' ? sym || rel : how === 'deed' ? dd || rel || sym : how === 'place' ? pl : rel || sym) || pl;
  const open = how === 'presume' ? `${name}` : turn(w, p, 'intro:open', OPEN, 0)(name);
  return `${open}.${chosen ? ` ${chosen}` : ''}`.replace(/\.\./g, '.');
}
export function storyOf(w: NativeCivilization, p: NativePerson, ref: string, opts: { all?: boolean; noNamed?: boolean } = {}): Story | undefined {
  const th = theoryOf(w, p), beats: Beat[] = [], add = (b: Beat) => beats.push(b);
  const blamed = (said: string, truth: string) => said.startsWith('place:') ? { f: 'place' as Frame, l: link(said, siteOf(w, said.slice(6))), t: `the ground at ${siteOf(w, said.slice(6))}` } : said.startsWith('person:') ? { f: 'person' as Frame, l: link(said, who(w, said.slice(7))), t: who(w, said.slice(7)) } : { f: 'cause' as Frame, l: undefined, t: `the ${truth.replace(/^food:/, '').startsWith('life:') ? 'food itself' : truth}` };
  if (ref.startsWith('life:')) {
    const led = p.ledger?.[ref], name = refName(w, p, ref), first = p.firsts?.find(f => f[2] === ref), top = led && Object.entries(led.at).sort((a, b) => b[1] - a[1])[0]?.[0];
    const same = first && top === first[1];
    if (first) add({ tick: first[0], kind: 'first', text: `${cap(say(w, p, 'first', { S: 'I', O: name, at: siteOf(w, first[1]) }))}${same && led && led.n >= 5 ? `; ${led.n} times since, nearly always there` : ''}`, weight: 1, frame: 'place', links: [link(`place:${first[1]}`, siteOf(w, first[1]))] });
    if (led && led.n >= 5 && !same) add({ tick: led.t1, kind: 'habit', text: `I have had it ${led.n} times${top ? `, nearly all at ${siteOf(w, top)}` : ''}`, weight: 0.8, frame: 'place', links: top ? [link(`place:${top}`, siteOf(w, top))] : [] });
    const tr = troublesOf(w, ref)[0]; if (tr && (p.lessons?.[tr.t]?.on === ref || !name.includes(tr.t === 'spoils' ? 'soft' : tr.t))) { const les = p.lessons?.[tr.t], by = les?.on === ref ? p.learnt?.[les.m]?.from : undefined;
      add({ tick: les?.at ?? 0, kind: 'trouble', text: les?.on === ref ? `I learned to ${VERB[les.m] ?? les.m}${by ? `, from ${who(w, by)}` : ''}, for it is ${ARE[tr.t] ?? tr.t}` : `It is ${ARE[tr.t] ?? tr.t}`, weight: 1.2, frame: 'cause', links: by ? [link(`person:${by}`, who(w, by))] : [] }); }
    const ill = th.wounds.filter(x => x.truth === `food:${ref}`);
    if (ill.length) { const last = ill[ill.length - 1]!, b = blamed(last.said, last.truth);
      add({ tick: last.tick, kind: 'harm', text: `It has made me ill ${times(ill.length)}${b.f === 'cause' ? ', and I knew it was the food itself' : `, and I put it down to ${b.t}`}`, weight: 1.5 + ill.length * 0.2, frame: b.f, links: b.l ? [b.l] : [], alt: { child: `It made me ill ${times(ill.length)}, and I do not know why`, elder: th.frame === 'cause' ? 'It sickens, as such things do' : th.frame === 'place' ? 'It sickens where it is gathered' : 'It sickens by whoever handles it' } }); }
    // What a beast is to her beyond what it gives: that it turned on her, that she has brought it down, and what it is akin to among the beasts she knows.
    const node = w.descent.radiation.nodes.find(n => n.id === ref);
    if (node?.niche === 'ingestor' && led) {
      if ((led.turned ?? 0) >= 1) add({ tick: led.t1, kind: 'turned', text: `It turned on me ${times(led.turned!)} when I went after it`, weight: 1.3 + 0.2 * led.turned!, frame: 'cause' });
      if (led.fed >= 1 && led.work >= 1) add({ tick: led.t1, kind: 'taken', text: `I have brought it down ${times(led.fed)} of the ${times(led.work)} I went after it`, weight: 0.9, frame: 'cause' });
    }
    for (const k of ['taken', 'turned', 'ill'] as const) {
      const fi = firstOf(w, k, ref); if (!fi) continue;
      const mine = fi.by === p.id, nm = mine ? 'I' : who(w, fi.by), vb = k === 'taken' ? 'bring it down' : k === 'turned' ? 'be turned on by it' : 'be sickened by it';
      add({ tick: fi.tick, kind: 'priority', text: `${nm} was the first anywhere to ${vb}, at ${siteOf(w, fi.siteId)}`, weight: mine ? 1.4 : 1.1, frame: 'cause', links: mine ? [] : [link(`person:${fi.by}`, who(w, fi.by)), link(`place:${fi.siteId}`, siteOf(w, fi.siteId))] });
    }
    if (node) { const lk = likeOf(w, p, ref); if (lk) { const kn = refName(w, p, lk.kin), lv = w.descent.radiation.nodes.find(x => x.id === ref)?.extinctAt === undefined;
      add({ tick: 0, kind: 'like', text: lv ? `It is akin to ${kn} in ${inWords(lk.shared)}` : `What was left is like ${kn} in ${inWords(lk.shared)}, and so I take it for a kind of that sort`, weight: 1.1, frame: 'cause', links: [link(lk.kin, kn)] });
      add({ tick: 0, kind: 'unlike', text: `Unlike ${kn}, it differs most in ${inWords(lk.differs)}`, weight: 0.8, frame: 'cause', links: [link(lk.kin, kn)] }); } }
    if (node && node.niche === 'ingestor') {
      const kin = w.descent.radiation.nodes.filter(n => n.id !== ref && n.extinctAt === undefined && n.niche === node.niche && n.parents[0] === node.parents[0] && p.known[n.id]).sort((a, b) => hash(`${p.id}:${ref}:${a.id}`) - hash(`${p.id}:${ref}:${b.id}`))[0];
      if (kin) add({ tick: 0, kind: 'kin', text: `It is of a kind with ${refName(w, p, kin.id)}`, weight: 0.8, frame: 'cause', links: [link(kin.id, refName(w, p, kin.id))] });
    }
    for (const a of useAccounts(w, p, ref, id2 => who(w, id2), id2 => siteOf(w, id2))) add({ tick: a.tick, kind: 'use', text: a.text, weight: a.kept ? 1.25 : 0.9, frame: 'cause', links: [link(`person:${a.finder}`, who(w, a.finder)), link(`place:${a.siteId}`, siteOf(w, a.siteId))] });
  } else if (ref.startsWith('place:')) {
    const id = ref.slice(6), name = siteOf(w, id), mine = th.wounds.filter(x => x.siteId === id);
    if (p.siteId === id) add({ tick: p.bornAt ?? 0, kind: 'home', text: cap(say(w, p, 'sleep', { S: 'I', at: name })), weight: 0.8, frame: 'place' });
    if (mine.length) { const by = mine.reduce<Record<string, number>>((a, x) => (a[x.truth] = (a[x.truth] ?? 0) + 1, a), {}), top = Object.entries(by).sort((a, b) => b[1] - a[1])[0]![0], last = mine[mine.length - 1]!, b = blamed(last.said, last.truth);
      add({ tick: last.tick, kind: 'harm', text: `I have been hurt there ${times(mine.length)}, most by ${top.replace(/^food:life:\d+/, 'what I ate')}${b.f === 'place' ? ', and I say it is the place' : b.f === 'person' ? `, and I say it was ${b.t}` : ', and I say it was the thing itself, not the ground'}`, weight: 1.4 + mine.length * 0.15, frame: b.f, links: b.l ? [b.l] : [], alt: { child: `I was hurt there ${times(mine.length)}, and I do not know why`, elder: th.frame === 'cause' ? `Harm comes there from ${top.replace(/^food:life:\d+/, 'what is eaten')}` : th.frame === 'place' ? `The place holds harm; I have been hurt there ${times(mine.length)}` : 'Harm there comes by someone\'s hand' } }); }
    const fx = (w.fixations ?? []).find(f => f.kind === 'fear' && f.siteId === id && f.holders[p.id] !== undefined); if (fx) add({ tick: fx.since, kind: 'fear', text: `${fx.origin.replace(/^./, c => c.toUpperCase())} there, and we ${fx.response}`, weight: 1.3, frame: 'place' });
    const foods = Object.entries(p.ledger ?? {}).filter(([k, v]) => k.startsWith('life:') && (v.at[id] ?? 0) >= 5).sort((a, b) => (b[1].at[id] ?? 0) - (a[1].at[id] ?? 0)).slice(0, 2);
    if (foods.length) add({ tick: 0, kind: 'foods', text: cap(say(w, p, 'get', { S: 'I', O: foods.map(([k]) => refName(w, p, k)).join(' and '), at: 'there' }).replace(/ at there/, ' there').replace(/^at there, /, 'there, ')), weight: 0.9, frame: 'cause', links: foods.map(([k]) => link(k, refName(w, p, k))) });
    const d = [...(w.mores?.deeds ?? [])].filter(x => x.siteId === id && PAST[x.kind]).sort((a, b) => b.tick - a.tick)[0];
    if (d) { const heard = d.actor !== p.id && (p.bornAt ?? 0) > d.tick; add({ tick: d.tick, kind: 'deed', text: `${heard && d.actor !== p.id ? 'I am told that ' : ''}${ren(w, p, d.actor === p.id ? 'I' : who(w, d.actor), d.kind, undefined, d.motive, heard && d.actor !== p.id)}`, weight: 1.2, frame: 'person', links: d.actor === p.id ? [] : [link(`person:${d.actor}`, who(w, d.actor))], alt: { child: `${d.actor === p.id ? 'I' : `They say ${who(w, d.actor)}`} ${PAST[d.kind]} there`, ...(heard ? { elder: `Someone, before my time, ${PAST[d.kind]} there` } : {}) } }); }
  } else if (ref.startsWith('person:')) {
    const id = ref.slice(7), name = who(w, id), o = w.people.find(x => x.id === id), L = (n: number, b: Beat) => add({ ...b, ord: n });
    if (!o) return undefined;
    // who they are to her
    if (p.parentIds?.includes(id)) L(0, { tick: p.bornAt ?? 0, kind: 'kin', text: cap(say(w, p, 'raised', { S: name, O: 'me' })), weight: 1.3, frame: 'person' });
    else if (o.parentIds?.includes(p.id)) L(0, { tick: o.bornAt ?? 0, kind: 'kin', text: `${name} is my child`, weight: 1.3, frame: 'person' });
    else if (o.parentIds && p.parentIds?.some(x => o.parentIds!.includes(x))) L(0, { tick: 0, kind: 'kin', text: `${name} and I were raised by the same hands`, weight: 1.2, frame: 'person' });
    const gap = (o.bornAt ?? -LEARNING_PERIOD) - (p.bornAt ?? -LEARNING_PERIOD); if (Math.abs(gap) > 1.5 * LEARNING_PERIOD) L(1, { tick: 0, kind: 'age', text: gap < 0 ? pick(`${p.id}:${id}:age`, [`${name} is of the generation before mine`, `${name} was grown when I was small`, `${name} is older than I am, by a generation`]) : pick(`${p.id}:${id}:age`, [`${name} is of the generation after mine`, `${name} was small when I was grown`, `${name} is younger than I am, by a generation`]), weight: 0.5, frame: 'person' });
    const bond = (w.bonds ?? []).find(b => (b.a === p.id && b.b === id) || (b.b === p.id && b.a === id));
    if (bond) L(2, { tick: bond.tick, kind: 'bond', text: `${cap(say(w, p, 'chose', { S: `${name} and I` }))}${bond.endedAt ? ', and it ended' : ''}`, weight: 1.1, frame: 'person' });
    // what passed between them
    const taught = Object.entries(p.learnt ?? {}).filter(([, v]) => v.from === id).map(([k]) => skillWord(w, p, k)); if (taught.length) L(3, { tick: 0, kind: 'taught', text: cap(say(w, p, 'taught', { S: name, O: taught.slice(0, 2).join(' and ') })), weight: 1, frame: 'person', ...(PRACTICE.on && taught.some(k => k in PRACTICE_NAME) ? { links: taught.filter(k => k in PRACTICE_NAME).map(k => link(`practice:${k}`, PRACTICE_NAME[k]!)) } : {}) });
    const shown = Object.entries(o.learnt ?? {}).filter(([, v]) => v.from === p.id).map(([k]) => skillWord(w, o, k)); if (shown.length) L(3, { tick: 0, kind: 'taught', text: `I showed ${name} ${shown.slice(0, 2).join(' and ')}`, weight: 0.9, frame: 'person' });
    const fed = p.expect?.[`by:${id}>fed`]; if (fed && fed.n >= 3) L(4, { tick: 0, kind: 'fed', text: pick(`${p.id}:${id}:fed`, [`${name} fed me when I could not feed myself`, `I ate from ${name}'s hand when I had nothing`, `When I went hungry, ${name} gave me food`, `${name} saw that I was fed`]), weight: 1.1, frame: 'person' });
    const top = o.ledger && Object.entries(o.ledger).filter(([k, v]) => k.startsWith('life:') && v.fed > 0).sort((a, b) => b[1].n - a[1].n)[0]?.[0]; if (top) L(5, { tick: 0, kind: 'lives-on', text: pick(`${p.id}:${id}:on`, [`${name} lives mostly on ${refName(w, p, top)}`, `${refName(w, p, top)} is what ${name} eats most`, `${name} is rarely seen without ${refName(w, p, top)}`]), weight: 0.6, frame: 'cause', links: [link(top, refName(w, p, top))] });
    const kids = w.people.filter(x => x.parentIds?.includes(id) && x.id !== p.id), kin = kids.filter(x => x.diedAt === undefined); if (kids.length >= 2) L(6, { tick: 0, kind: 'kids', text: `${name} raised ${kids.length + (p.parentIds?.includes(id) ? 1 : 0)} children${p.parentIds?.includes(id) ? ', I among them' : ''}${kin.length ? `, of whom ${kin.slice(0, 2).map(x => x.name).join(' and ')} ${kin.length > 2 ? 'and others ' : ''}live` : ', none of whom live'}`, weight: 0.8, frame: 'person', links: kin.slice(0, 2).map(x => link(`person:${x.id}`, x.name)) });
    const mate = (w.bonds ?? []).find(b => !b.endedAt && (b.a === id || b.b === id) && b.a !== p.id && b.b !== p.id); if (mate) { const mid = mate.a === id ? mate.b : mate.a; L(6, { tick: 0, kind: 'mate', text: pick(`${p.id}:${id}:m`, [`${name} keeps house with ${who(w, mid)}`, `${name} shares a fire with ${who(w, mid)}`, `${who(w, mid)} is ${name}'s mate`]), weight: 0.7, frame: 'person', links: [link(`person:${mid}`, who(w, mid))] }); }
    // friction between them
    const g = grudgeOf(p, id), theirs = grudgeOf(o, p.id);
    if (g > 0.1) L(7, { tick: 0, kind: 'grudge', text: pick(`${p.id}:${id}:g`, [`I hold something against ${name} and have not put it down`, `There is a debt between ${name} and me that I carry`, `I have not forgiven ${name}`, `What ${name} did sits with me still`]), weight: 1 + g, frame: 'person' });
    if (theirs > 0.1) L(7, { tick: 0, kind: 'theirs', text: pick(`${p.id}:${id}:t`, [`${name} holds something against me, and I know it`, `${name} has not forgiven me, and says so by silence`, `${name} keeps a count against me`]), weight: 1 + theirs, frame: 'person' });
    const dd = (w.mores?.deeds ?? []).filter(x => PAST[x.kind] && ((x.actor === id && x.victims.includes(p.id)) || (x.actor === p.id && x.victims.includes(id)))).sort((a, b) => b.tick - a.tick)[0];
    if (dd) L(8, { tick: dd.tick, kind: 'deed', text: dd.actor === id ? `${cap(ren(w, p, name, dd.kind, siteOf(w, dd.siteId), dd.motive))}, and it fell on me` : `${cap(ren(w, p, 'I', dd.kind, siteOf(w, dd.siteId), dd.motive))}, and it fell on ${name}`, weight: 1.5, frame: 'person', links: [link(`place:${dd.siteId}`, siteOf(w, dd.siteId))] });
    else { const other = (w.mores?.deeds ?? []).filter(x => PAST[x.kind] && x.actor === id && x.found).sort((a, b) => b.tick - a.tick)[0]; if (other) L(8, { tick: other.tick, kind: 'deed', text: `${cap(ren(w, p, name, other.kind, siteOf(w, other.siteId), other.motive))}, though not against me`, weight: 1.1, frame: 'person', links: [link(`place:${other.siteId}`, siteOf(w, other.siteId))] }); }
    // where they are now, or how they went
    L(9, { tick: o.diedAt ?? 0, kind: 'where', text: o.diedAt !== undefined ? `${name} is dead${o.cause ? `, of ${o.cause === 'age' ? 'old age' : o.cause}` : ''}, and I was ${p.siteId === o.siteId ? 'there' : 'not there'}` : o.siteId === p.siteId ? `${name} sleeps at the same place I do` : `${name} sleeps at ${siteOf(w, o.siteId)}`, weight: o.diedAt !== undefined ? 1.4 : 0.6, frame: 'person', links: [link(`place:${o.siteId}`, siteOf(w, o.siteId))] });
  } else if (ref.startsWith('deed:')) {
    // A kind of deed: what she knows of its being done (to her, by her, where she lives, or told), how the place met it, and what is not done here.
    const kind = ref.slice(5), mine = (w.mores?.deeds ?? []).filter(d => d.kind === kind && PAST[d.kind] && (d.actor === p.id || d.victims.includes(p.id) || d.siteId === p.siteId || d.found)).sort((a, b) => b.tick - a.tick).slice(0, 3);
    mine.forEach(d => { const heard = d.actor !== p.id && !d.victims.includes(p.id) && d.siteId !== p.siteId; add({ tick: d.tick, kind: 'deed', text: `${heard ? 'I am told that ' : ''}${ren(w, p, d.actor === p.id ? 'I' : who(w, d.actor), d.kind, siteOf(w, d.siteId), d.motive, heard)}${d.victims.includes(p.id) ? ', and it fell on me' : d.victims.length ? `, and it fell on ${who(w, d.victims[0]!)}` : ''}`, weight: d.actor === p.id || d.victims.includes(p.id) ? 1.4 : 1, frame: 'person', links: [...(d.actor === p.id ? [] : [link(`person:${d.actor}`, who(w, d.actor))]), link(`place:${d.siteId}`, siteOf(w, d.siteId))] }); if (d.response) add({ tick: d.tick, kind: 'met', text: `The place ${met(w, p, d.response)}`, weight: 0.9, frame: 'place', links: [] }); });
    const norm = (w.mores?.norms ?? []).filter(n => n.kind === kind && n.siteId === p.siteId && n.strength > 0.3)[0]; if (norm && kind in NOT) add({ tick: norm.since, kind: 'custom', text: `Here it is not done to ${NOT[kind as keyof typeof NOT]}`, weight: 1.1, frame: 'cause', links: [] });
  } else if (ref.startsWith('event:')) {
    // A kind of happening in her own life (being fed, being hurt, bonding, births, what she was told): when, where, with whom, concerning what.
    const kind = ref.slice(6), word = EVENT_WORD[kind]; if (!word) return undefined;
    (w.lifeEvents ?? []).filter(e => e.kind === kind && (e.personId === p.id || e.other === p.id)).sort((a, b) => b.tick - a.tick).slice(0, 3).forEach(e => { const o = e.personId === p.id ? e.other : e.personId; add({ tick: e.tick, kind: 'event', text: `${cap(word)}: at ${siteOf(w, e.siteId)}${o ? `, with ${who(w, o)}` : ''}${e.ref && e.ref.startsWith('life:') ? `, concerning ${refName(w, p, e.ref)}` : ''}`, weight: 1, frame: o ? 'person' : 'place', links: [link(`place:${e.siteId}`, siteOf(w, e.siteId)), ...(o ? [link(`person:${o}`, who(w, o))] : []), ...(e.ref?.startsWith('life:') ? [link(e.ref, refName(w, p, e.ref))] : [])] }); });
  } else if (ref.startsWith('practice:') && PRACTICE.on) {
    const k = ref.slice(9); if (k !== 'tracking' && k !== 'returning') return undefined; const L = (n: number, b: Beat) => add({ ...b, ord: n }), ln = p.learnt?.[k]; if (!(p.skills ?? []).includes(k)) return undefined;
    if (ln) { const by = ln.from ? who(w, ln.from) : undefined; L(2, { tick: ln.tick, kind: 'learnt', text: ln.how === 'devised' || !by ? `${cap(HOW[ln.how] ?? HOW['devised'] ?? 'I worked it out for myself')}` : `I ${HOW[ln.how]} ${by}`, weight: 1.1, frame: 'person', ...(ln.from ? { links: [link(`person:${ln.from}`, by!)] } : {}) }); }
    const hr = Math.round(huntRate(p) * 10); L(3, { tick: 0, kind: 'paid', text: `Of the beasts I have gone after, I have taken about ${hr} in ten`, weight: 0.9, frame: 'cause' });
    const here = w.people.filter(x => x.diedAt === undefined && x.siteId === p.siteId && x.id !== p.id && (x.skills ?? []).includes(k)).length; if (here) L(3, { tick: 0, kind: 'kept', text: `${here === 1 ? 'One other here does' : `${here} others here do`} the same`, weight: 0.8, frame: 'person' });
    if (k === 'tracking') { const sg = w.eco?.sites[p.siteId]?.sign, top = sg && Object.entries(sg).sort((a, b) => b[1] - a[1])[0]?.[0]; if (top) L(4, { tick: 0, kind: 'reads', text: `Here I look for the passing of ${refName(w, p, top)}`, weight: 1, frame: 'cause', links: [link(top, refName(w, p, top))] }); }
    if (k === 'returning' && p.lastPatch) L(4, { tick: 0, kind: 'reads', text: `I go back to the ground where I last took game, at ${siteOf(w, p.lastPatch.site)}`, weight: 1, frame: 'place', links: [link(`place:${p.lastPatch.site}`, siteOf(w, p.lastPatch.site))] });
    const rs = reasonOf(w, p, k); if (rs) L(5, { tick: 0, kind: 'reason', text: cap(`I think it works because ${rs.text}${rs.inherited && rs.from ? `, as ${who(w, rs.from)} held` : ''}`), weight: 1.3, frame: th.frame });
  } else return undefined;
  if (!beats.length) add({ tick: 0, kind: 'little', text: `I have little to say of ${refName(w, p, ref)}; nothing has happened to me there that I would carry`, weight: 0.3 });
  // what she dwells on is what her frame makes important
  const now = (w as unknown as { ticks: number }).ticks, P = pressing(p, now), fel = p.felt?.[ref], arousal = clamp01(P.hurt * 0.6 + P.hunger * 0.5 + (fel ? Math.min(1, fel.q.reduce((a, x) => a + Math.abs(x), 0) / 2) * 0.4 : 0));
  const scored = beats.map(b => ({ b, s: b.weight * (1 + (b.frame ? th.share[b.frame] : 0.3)) * (P.kind[b.kind] ?? 1) * (b.tick > 0 ? 1 + 1.2 * Math.exp(-Math.max(0, now - b.tick) / 600) : 1) * (0.85 + 0.3 * ((hash(`${p.id}:${ref}:${b.kind}:${b.tick}`) % 100) / 100)) })).sort((x, y) => y.s - x.s);
  // what presses decides how much she says: the aroused fix on the one thing; the easy range over several
  const cap_ = ref.startsWith('person:') ? 5 : 4, keep = Math.max(1, Math.round(cap_ - arousal * (cap_ - 1.5))), top = scored[0]?.s ?? 1;
  const ranked = opts.all ? scored.map(x => x.b) : scored.filter((x, i) => i < keep && (i === 0 || x.s > 0.45 * top)).map(x => x.b);
  // Whatever the telling names beyond the beats (who and where and what keeps company with it) can be asked about next, if she has a story of it.
  const named = opts.all || opts.noNamed ? [] : companyRefs(w, p, ref).slice(0, 8).filter(l => !ranked.some(b => b.links?.some(x => x.ref === l.ref)) && (l.ref.startsWith('life:') || storyOf(w, p, l.ref, { noNamed: true })?.beats.some(b => b.kind !== 'little'))).slice(0, 4);
  const links = [...new Map([...ranked.flatMap(b => b.links ?? []), ...named.map(l => link(l.ref, l.label))].map(l => [l.ref, l] as const)).values()];
  return { ref, title: refName(w, p, ref), beats: ranked, links, frame: th.frame };
}
/** Her theory said of THIS thing, not as a saying: the same frame reads a food, a place and a person differently. */
const EXPLAIN: Record<Frame, ((n: string, kind: string) => string)[]> = {
  cause: [(n, k) => k === 'place' ? `What does harm at ${n} can be named, and I have named it` : `With ${n} it is the thing itself I look to`, (n) => `If harm comes by ${n}, find what did it and you have found all there is`],
  place: [(n, k) => k === 'place' ? `${n} keeps what was done in it` : `I ask where ${n} was when it happened`, (n) => `Where a thing happens is the ground of it, and ${n} is no different`],
  person: [(n) => `Someone was near ${n}, and I ask who`, (n) => `Harm by ${n} did not come by itself; someone's hand or someone's neglect is in it`],
};
const STRAIN: [string, string][] = [[' There were times I took care and was hurt anyway, and I do not know what to make of that.', ' There were times I took care and was hurt anyway; those do not count against it.'], [' I was careful once and it did no good, and I have not forgotten that.', ' Once I was careful and was hurt; that was the exception.'], [' Care has failed me, and I keep that by me.', ' Care failed me at times, and I put that down to chance.']];
/** One beat as she would say it at her stage of life (a child's concrete version, an elder's rule). */
export const beatText = (w: NativeCivilization, p: NativePerson, b: Beat): string => { const stage = stageOf(w, p); return cap((stage === 'story' ? b.alt?.child : stage === 'theory' ? b.alt?.elder : undefined) ?? b.text); };
/** The story as she would tell it: its beats, then her theory applied; a belief of hers that has failed is doubted if her frame is young, explained away if it is laden. */
export function tellStory(w: NativeCivilization, p: NativePerson, st: Story): string {
  const th = theoryOf(w, p), stage = stageOf(w, p), r = (hash(`${p.id}:${st.ref}:explain`) % 100) / 100, body = st.beats.map((b, i) => { const t = cap((stage === 'story' ? b.alt?.child : stage === 'theory' ? b.alt?.elder : undefined) ?? b.text); return st.ref.startsWith('person:') && NEG.has(b.kind) && i > 0 && st.beats.slice(0, i).every(x => !NEG.has(x.kind)) && st.beats.slice(0, i).some(x => ['bond', 'taught', 'fed', 'kids'].includes(x.kind)) ? `Yet ${t.replace(/^(?!I\b)[A-Z]/, c => c.toLowerCase())}` : t; }).join('. ');
  const line = turn(w, p, `explain:${th.frame}`, EXPLAIN[th.frame], r)(st.title, st.ref.startsWith('place:') ? 'place' : st.ref.startsWith('person:') ? 'person' : 'thing');
  const an = th.anomalies[0], sv = STRAIN[hash(`${p.id}:${st.ref}:strain`) % STRAIN.length]!, strain = an ? sv[th.mature ? 1 : 0] : '';
  const bears = st.beats.some(b => b.kind === 'harm' || b.kind === 'fear' || b.kind === 'deed');
  const intro = st.ref.startsWith('practice:') ? `On ${st.title}:` : st.ref.startsWith('person:') ? introPerson(w, p, st.ref.slice(7)) : st.ref.startsWith('place:') ? (explainThing(w, p, st.ref, st.title) ?? introPlace(w, p, st.ref.slice(6))) : (explainThing(w, p, st.ref, st.title) ?? introFood(st.title));
  // She knows the shape of this telling from the tellings she has read: say so in her own plain words (never a book's).
  const lk = bears && stage !== 'story' ? likeTale(w, p, st.beats) : undefined, shape = lk ? ` It goes the way some tellings go: ${ARC_SAY[lk.arc]}.${lk.shared.length ? ` The ${lk.shared.slice(0, 2).join(' and the ')} keep company with it there too.` : ''}` : '';
  if (st.ref.startsWith('practice:')) return `${intro} ${body}.`;
  return `${intro} ${bears && stage !== 'story' ? `${body}. ${line}.${shape}${strain}` : `${body}.`}`;
}
