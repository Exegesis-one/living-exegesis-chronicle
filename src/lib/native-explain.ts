// Saying what a thing is to someone who does not know it, from the constellation she holds of it (native-constellation.ts): what it goes
// with, where, with whom, and how it sits with her. A person she can place comes with what she knows of them (the knot map, or who told her).
import type { NativeCivilization, NativePerson } from './native-civilization';
import { nativeConcepts } from './native-civilization';
import { referentName } from './native-musing';
import { symbolOf, nameOf as symName, AXES, POLES } from './native-concepts';
import { constellationOf, type Constellation } from './native-constellation';
import { DO } from './native-deed-testimony';
import { hash } from './library';

const cap = (t: string) => t.replace(/^\S/, c => c.toUpperCase());
const list = (xs: string[]) => xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}` : xs[0] ?? '';
const refNameOf = (w: NativeCivilization, p: NativePerson, ref: string) => ref.startsWith('life:') ? referentName(w, p, ref, false, () => 0.5) : ref;
export const EVENT_WORD: Record<string, string> = { told: 'what I was told', fed: 'being fed', witness: 'what I have seen happen', recall: 'remembering', warn: 'warnings', grievance: 'old wrongs', wound: 'being hurt', craft: 'making', bond: 'bonding', birth: 'births', brood: 'bringing up young', imprint: 'what stayed with me', anticipate: 'waiting for something' };
const alive = (w: NativeCivilization, q: NativePerson) => q.diedAt === undefined || q.diedAt > w.ticks;
/** What she knows of a person, short: from the knot map, and failing that from who told her of them. Everyone she has a name for has at least this. */
export function knownAs(w: NativeCivilization, p: NativePerson, o: NativePerson): string {
  if (p.parentIds?.includes(o.id)) return 'who raised me';
  if (o.parentIds?.includes(p.id)) return 'my child';
  if ((p.parentIds ?? []).some(x => o.parentIds?.includes(x))) return 'who shares my parent';
  const bond = (w.bonds ?? []).find(b => (b.a === p.id && b.b === o.id) || (b.b === p.id && b.a === o.id));
  if (bond) return bond.endedAt !== undefined ? 'once my mate' : 'my mate';
  if (p.home && p.home === o.home) return 'who sleeps under my roof';
  const told = p.stories.find(st => st.kind === 'received' && (st.referent === `name:${o.id}` || st.referent === o.id) && st.fromId);
  const teller = told ? w.people.find(x => x.id === told.fromId)?.name : undefined;
  const where = (w.sites.find(x => x.id === o.siteId) as { name?: string } | undefined)?.name;
  if (o.siteId === p.siteId) return alive(w, o) ? 'who lives here' : 'who is dead now';
  return teller ? `of whom ${teller} told me` : where ? `who lives at ${where}` : 'whom I know only by name';
}
/** A member of a constellation in her words; a person comes with what she knows of them. */
export function labelOf(w: NativeCivilization, p: NativePerson, ref: string): string | undefined {
  if (ref.startsWith('event:')) return EVENT_WORD[ref.slice(6)];
  if (ref.startsWith('deed:')) return `what was done there (${DO[ref.slice(5) as keyof typeof DO] ?? ref.slice(5)})`;
  if (ref.startsWith('site:')) return (w.sites.find(x => x.id === ref.slice(5)) as { name?: string } | undefined)?.name;
  if (ref.startsWith('cause:')) return undefined;
  const o = w.people.find(x => x.id === ref); if (o) return `${o.name}, ${knownAs(w, p, o)}`;
  if (ref.startsWith('life:')) return refNameOf(w, p, ref);
  const c = nativeConcepts(w).get(ref); if (c?.describe) return c.describe;
  return symName(symbolOf(w, p, ref));
}

/** How the whole sits with her, in the quality she felt most strongly in it (her imprints on it, averaged). */
export function feelingOf(c: Constellation): string | undefined {
  if (!c.feel) return undefined; let best = -1, v = 0; c.feel.forEach((x, i) => { if (Math.abs(x) > Math.abs(v)) { v = x; best = i; } });
  const ax = AXES[best]; return ax && v ? (POLES as Record<string, [string, string]>)[ax]?.[v > 0 ? 1 : 0] ?? ax : undefined;
}
/** She speaks the visitor's language perfectly and thinks in her own: a tie is said as an English clause with a subject, number-agreed, never as a tag hung on a name. */
const CLAUSE: Record<string, [string, string]> = {
  'who raised me': ['raised me', 'raised me'], 'my child': ['is my child', 'are my children'], 'who shares my parent': ['is my sibling', 'are my siblings'],
  'my mate': ['is my mate', 'are my mates'], 'once my mate': ['was once my mate', 'were once my mates'], 'who sleeps under my roof': ['sleeps under my roof', 'sleep under my roof'],
  'who lives here': ['lives here', 'live here'], 'who is dead now': ['is dead now', 'are dead now'],
};
function clauseOf(names: string[], k: string): string {
  const pl = names.length > 1, subj = list(names), c = CLAUSE[k];
  if (c) return `${subj} ${c[pl ? 1 : 0]}`;
  let m = /^of whom (.+) told me$/.exec(k); if (m) return `${m[1]} told me of ${subj}`;
  m = /^who lives at (.+)$/.exec(k); if (m) return `${subj} ${pl ? 'live' : 'lives'} at ${m[1]}`;
  return `I know ${subj} only by name`;
}
function peopleClause(w: NativeCivilization, p: NativePerson, ids: string[]): string[] {
  const by = new Map<string, string[]>();
  for (const id of ids) { const o = w.people.find(x => x.id === id); if (!o) continue; const k = knownAs(w, p, o); (by.get(k) ?? by.set(k, []).get(k)!).push(o.name); }
  return [...by].map(([k, ns]) => clauseOf(ns, k));
}
/** What she knows a thing from, as sentences a stranger can follow: how she knows it (bodily events first), where and with what it is found, who stands round it, and how it sits with her. */
export function companyOf(w: NativeCivilization, p: NativePerson, ref: string, name: string): string | undefined {
  const isPerson = ref.startsWith('person:'), me = isPerson ? w.people.find(x => x.id === ref.slice(7)) : undefined;
  const focal = isPerson ? ref.slice(7) : ref.startsWith('place:') ? `site:${ref.slice(6)}` : ref, c = constellationOf(w, p, focal); if (!c || !c.members.length) return undefined;
  const lab = (kind: string) => c.members.filter(m => m.kind === kind).map(m => labelOf(w, p, m.ref)).filter(Boolean) as string[];
  const ev = lab('event'), places = lab('place'), things = [...lab('tool'), ...lab('organism'), ...lab('thing')], deeds = lab('deed');
  const ppl = peopleClause(w, p, c.members.filter(m => m.kind === 'person').map(m => m.ref)), fl = feelingOf(c), out: string[] = [];
  if (me) out.push(`${cap(clauseOf([me.name], knownAs(w, p, me)))}.`);
  if (ev.length) out.push(`I know ${isPerson ? 'them' : 'it'} from ${list(ev.slice(0, 2))}.`);
  else if (!me) out.push(`I know ${name} only from what keeps company with it.`);
  if (places.length) out.push(`${isPerson ? 'You will find them' : 'It is found'} at ${list(places.slice(0, 2))}.`);
  if (ppl.length) out.push(`${cap(list(ppl.slice(0, 3)))}.`);
  if (things.length) out.push(`${isPerson ? 'They are' : 'It is'} bound up with ${list(things.slice(0, 3))}.`);
  if (deeds.length) out.push(`There is also ${list(deeds.slice(0, 2))}.`);
  if (fl) out.push(`${isPerson ? 'To me they feel' : 'To me it feels'} ${fl}.`);
  return out.join(' ');
}
/** Every named thing the company clause mentions, as a story ref she could be asked about next (people, places, kinds). */
export function companyRefs(w: NativeCivilization, p: NativePerson, ref: string): { ref: string; label: string }[] {
  const isPerson = ref.startsWith('person:'), focal = isPerson ? ref.slice(7) : ref.startsWith('place:') ? `site:${ref.slice(6)}` : ref, c = constellationOf(w, p, focal), out: { ref: string; label: string }[] = [];
  for (const m of c?.members ?? []) {
    const r = m.ref.startsWith('site:') ? `place:${m.ref.slice(5)}` : m.ref.startsWith('life:') || m.ref.startsWith('event:') || m.ref.startsWith('deed:') ? m.ref : w.people.some(x => x.id === m.ref) ? `person:${m.ref}` : undefined; if (!r || r === ref) continue;
    const l = m.ref.startsWith('life:') ? refNameOf(w, p, m.ref) : m.ref.startsWith('event:') || m.ref.startsWith('deed:') ? labelOf(w, p, m.ref) : m.ref.startsWith('site:') ? labelOf(w, p, m.ref) : w.people.find(x => x.id === m.ref)?.name; if (l) out.push({ ref: r, label: l });
  }
  return out;
}
export function explainThing(w: NativeCivilization, p: NativePerson, ref: string, name: string): string | undefined {
  const c = companyOf(w, p, ref, name), lk = ref.startsWith('life:') ? lookOf(w, p, ref) : undefined;
  const look = lk?.clauses.length ? `${lk.sure < 0.45 ? 'I have only seen it a few times, so take this loosely. ' : lk.sure < 0.7 ? 'As well as I know it: ' : ''}${lk.clauses.map(x => x.replace(/\.$/, '')).join('. ')}.${lk.heedful ? ' I may have some of that wrong; I am telling it in your words, not mine.' : ''}` : '';
  // What it is like, from the ideas she holds of your world's tales and books, by mapping structure (native-analogy.ts): what they share, and what is theirs alone.
  const like = lk?.clauses.length ? likeWhat(w, p, lk.clauses.join('. ')) : undefined, shared = like?.pairs.filter(x => x.r === 1).map(x => x.mine) ?? [];
  const sim = like ? `You may know ${/^[aeiou]/.test(like.idea.focal) ? 'an' : 'a'} ${like.idea.focal} from your own world. This is something like that, in going with ${list(shared)}${like.theirsOnly.length ? `, though yours goes with ${list(like.theirsOnly.slice(0, 2))}, which this does not` : ''}.` : '';
  return c || look ? `${cap(name)} — you will not know it. ${look}${look && sim ? ' ' : ''}${sim}${(look || sim) && c ? ' ' : ''}${c ?? ''}` : undefined;
}

// ── What it looks like, smells like and is good for, as she tells it ────────────────────────────────────────────────────────────────
// The objective make-up is organism-phenotype.ts (grown down the tree from this world's first cell). What a person says of it is what she
// noticed (acuity, and having handled it), minus what she got wrong (the less she has handled it, the likelier a neighbouring state), put
// into English by someone who has the whole dictionary but has never seen Earth's plants: so she says what the structure is and, where the
// dictionary has a word for such a structure, gives it with the hedge her own lens allows.
import { phenotypeOf, STATES, type Char, type Phenotype } from './organism-phenotype';
import { varietyOf, varietyDiff } from './organism-population';
import { lensOf } from './native-inner';
import { likeWhat } from './native-analogy';

const MINERAL: Record<string, string> = { 'silica-heavy': 'glassy-hard', 'ferrous-alkaline': 'iron-hard', 'evaporite-brine': 'salt-crusted', 'carbon-neutral': 'woody' };
/** [plain, technical word she might know it by, what you might compare it to]. */
const SAY: Partial<Record<Char, Record<string, [string, string?, string?]>>> = {
  form: { film: ['a thin skin over the ground'], mat: ['a low mat'], creeping: ['a creeper that lies along the ground', 'prostrate'], tufted: ['a tuft', 'caespitose'], upright: ['a standing plant'], climbing: ['a climber that leans on whatever stands', 'scandent'], drifting: ['a thing that drifts'], burrowing: ['a burrower'], crawling: ['a crawler'], swimming: ['a swimmer'], walking: ['a walker'], flying: ['a flier'] },
  branching: { single: ['one unbranched stem'], forked: ['forking again and again', 'dichotomous'], whorled: ['branches in rings round the stem', 'verticillate'], plumed: ['a feathered spread of branches', 'plumose'], clustered: ['crowded with short branches', 'fasciculate'] },
  head: { single: ['one bloom to a stem'], rowed: ['its blooms set in rows', 'racemose'], tight: ['its blooms packed into one tight head', 'corymbose', 'broccoli'], loose: ['its blooms in loose sprays', 'paniculate'] },
  display: { none: ['no showy parts'], knobs: ['knobbed'], spikes: ['spiked'], plumes: ['plumed'], clusters: ['in showy clusters'] },
  spread: { none: ['it stays where it is'], runners: ['it spreads by runners along the ground', 'stoloniferous'], wind: ['its seed goes on the wind', 'anemochorous'], float: ['its seed floats away'], carried: ['its seed clings and is carried by whatever passes', 'epizoochorous'] },
  store: { none: [''], root: ['a swollen store in its root', 'tuberous'], stem: ['a swollen store in its stem', 'succulent'], seed: ['stored fat in its seed'] },
  fruit: { none: [''], fleshy: ['soft fruit'], dry: ['dry fruit'], pod: ['seed in pods', 'leguminous'] },
  scent: { none: [''], sweet: ['sweet'], resinous: ['resinous'], sour: ['sour'], musky: ['musky'], acrid: ['acrid'] },
  cycle: { brief: ['it lives only a season or less'], seasonal: ['it lives about a year'], 'many-year': ['it lives many years'], 'long-lived': ['it outlives a person', 'perennial'] },
  surface: { smooth: ['smooth-skinned'], ridged: ['ridged'], scaled: ['scaled', 'squamose'], furred: ['furred', 'pubescent'], crusted: ['crusted'] },
  organ: { sheets: ['broad flat sheets that face the light'], threads: ['fine threads'], lobes: ['fat lobes'], spines: ['spines'], filter: ['a mouth that strains what drifts'], jaws: ['jaws'], probe: ['a probing mouth'], beak: ['a beak'] },
};
/** What she says of how big it is, against her own kind's body (the sapient lineage's length). */
function sizeWord(w: NativeCivilization, ph: Phenotype): string {
  const me = phenotypeOf(w, w.descent.body?.ancestorId ?? '')?.length ?? 1.5, r = ph.length / me;
  return r < 0.05 ? 'no bigger than my fist' : r < 0.25 ? 'about as high as my knee' : r < 0.6 ? 'waist-high' : r < 1.3 ? 'as tall as I am' : r < 3 ? 'twice my height' : 'many times my height';
}
export interface Look { clauses: string[]; sure: number; heedful: boolean }
/** Her account of a kind: what she noticed, in English, with the weight she gives it. Undefined if there is nothing in the tree for it. */
export function lookOf(w: NativeCivilization, p: NativePerson, ref: string): Look | undefined {
  // What she knows is the kind as it grows where she lives; where she has handled it elsewhere she can say how that differs.
  const ph = varietyOf(w, ref, p.siteId) ?? phenotypeOf(w, ref); if (!ph) return undefined;
  const lens = lensOf(w, p), led = p.ledger?.[ref], handled = led ? Math.min(1, (led.work + led.fed) / 6) : 0, maker = ph.niche === 'harvester';
  const u = (k: string) => { const h = hash(`${p.id}:${ref}:${k}`); return (h % 10000) / 10000; };
  const useful = new Set<Char>(['fruit', 'store', 'scent', 'spread', 'head', 'cycle']);
  const seen = (ch: Char) => u(`see:${ch}`) < 0.25 + 0.4 * lens.acuity + 0.35 * handled + (useful.has(ch) ? 0.15 : 0);
  const state = (ch: Char): string => {
    // A thing she has not handled is likelier to be taken for its neighbour in the dictionary's order.
    const wrong = u(`err:${ch}`) < (1 - handled) * (1 - lens.acuity) * 0.5, list = STATES[ch] as readonly string[], i = list.indexOf(ph.s[ch]);
    return wrong ? list[(i + 1 + Math.floor(u(`to:${ch}`) * (list.length - 1))) % list.length]! : ph.s[ch];
  };
  const word = (ch: Char, st: string): string | undefined => { const e = SAY[ch]?.[st]; if (!e) return undefined; const learned = lens.retention + lens.openness > 1.1 && e[1]; return e[0] || undefined ? (learned && ch !== 'surface' && ch !== 'display' && ch !== 'scent' ? `${e[0]} (${e[1]})` : e[0]) : undefined; };
  const out: string[] = [], put = (s: string | undefined) => { if (s) out.push(s); };
  const form = seen('form') ? word('form', state('form')) : undefined;
  put(`${cap(`${form ?? (maker ? 'a plant' : 'a beast')}`)}, ${sizeWord(w, ph)}${seen('surface') ? `, ${word('surface', state('surface'))} and ${MINERAL[w.descent.pav.mineralPrecipitation] ?? 'hard'}` : ''}`);
  if (maker) {
    if (seen('branching')) put(`${cap(word('branching', state('branching'))!)}`);
    if (seen('head')) { const st = state('head'), e = SAY.head![st]!; put(cap(e[0])); }
    if (seen('spread')) put(cap(word('spread', state('spread'))!));
    if (seen('store')) { const x = word('store', state('store')); if (x) put(`It keeps ${x}`); }
    if (seen('fruit')) { const x = word('fruit', state('fruit')); if (x) put(`It bears ${x}`); }
  } else {
    if (seen('organ')) put(`It has ${word('organ', state('organ'))}`);
    if (ph.eyes && seen('form')) put(`It has ${ph.eyes} eyes`); if (ph.limbs && seen('form')) put(`and ${ph.limbs} limbs`);
  }
  if (seen('scent')) { const x = word('scent', state('scent')); if (x) put(`It smells ${x}`); }
  if (seen('hue')) put(`Its colour is ${ph.palette[STATES.hue.indexOf(state('hue') as 'a')]}`);
  // Taste and harm are told from having eaten it (or worked it); someone who has only looked cannot say.
  if (ph.chem && handled > 0.15 && u('tasted') < 0.4 + 0.6 * handled) {
    const c = ph.chem, tw = c.bitter > 0.55 ? 'bitter' : c.sweet > 0.5 ? 'sweet' : c.bitter > 0.3 ? 'sharp on the tongue' : 'bland';
    put(`It tastes ${tw}${c.nutrient > 0.6 ? ' and fills you well' : c.nutrient < 0.3 ? ' but does little for hunger' : ''}`);
    if (c.toxic > 0.46) put(`Some of what is in it is poison, ${c.toxic > 0.75 ? 'and not a little' : 'though it takes a good deal to hurt'}`);
  }
  for (const [sid, cnt] of Object.entries(led?.at ?? {}).sort((a, b) => b[1] - a[1])) {
    if (sid === p.siteId || cnt < 1) continue; const there = varietyOf(w, ref, sid), at = (w.sites.find(x => x.id === sid) as { name?: string } | undefined)?.name; if (!there || !at) continue;
    const d = varietyDiff(ph, there)[0]; if (!d || u(`cmp:${sid}`) > 0.3 + 0.7 * handled) continue;
    const t = d.what === 'bitter' ? (d.there === 'more' ? 'more bitter' : 'less bitter') : d.what === 'sweet' ? (d.there === 'more' ? 'sweeter' : 'less sweet') : d.what === 'toxic' ? (d.there === 'more' ? 'worse for poison' : 'milder in poison') : d.what === 'nourish' ? (d.here === 'more' ? 'thinner food' : 'better food') : d.what === 'scent' ? `${d.there}-smelling` : d.what === 'hue' ? `${d.there} in colour` : d.what === 'size' ? (d.here === 'larger' ? 'smaller' : 'larger') : d.here === 'longer' ? 'in season for less time' : 'in season for longer';
    put(`At ${at} it is ${t}`); break;
  }
  if (maker && seen('cycle')) put(cap(word('cycle', state('cycle'))!));
  // How long a window she says it can be taken: she is rarely exact about it unless she has done the taking.
  if ((maker || ph.s.fruit !== 'none') && (handled > 0.2 || seen('fruit'))) { const wk = Math.max(1, Math.round(ph.window * 52 * (1 + (u('win') - 0.5) * 0.6 * (1 - handled)))); put(`${maker ? 'It can be taken' : 'It can be hunted'} only for about ${wk} ${wk === 1 ? 'week' : 'weeks'} of the year, as you count time`); }
  const sure = Math.min(1, 0.2 + 0.5 * handled + 0.3 * lens.acuity); // she hedges when she is unsure of this account, or now and then when she is the kind to
  return { clauses: out, sure, heedful: (lens.skepticism > 0.45 || lens.reflexivity > 0.5) && (sure < 0.7 || hash(`${p.id}:hedge:${ref}`) % 5 === 0) };
}
