// A clause in their own language. A deed or a custom is held as a frame (what was done, by whom, to whom, here, whether it is denied, how the
// speaker knows) and said from what the speaker holds: her small words (native-slots.ts), her names for people and places, and her own build:
// whether the doer comes before the one it fell on (the order habit of native-grammar.ts), where the verb falls, where the "not" goes, and
// whether the word for how she knows opens or closes the line. Those leans start as an idiosyncrasy of the person (her own hash, or her parents'
// mean with a little of her own) and move toward the people she lives among (speaking like one's neighbours), so a place settles a build of its
// own and two places may not share it. Nothing is said in English here. `unpack` is a separate reader (she speaks English too): it says who and what the native words stand for, from the record, and
// and lays it out in English; it names no one the speaker does not know, and says "someone" where she does not.
import { personaLine, WORD_OF } from './native-persona';
import { practiceNoun } from './native-attune';
import { analogy } from './native-resemblance';
import { nativeConcepts, type NativeCivilization, type NativePerson } from './native-civilization';
import type { Deed, DeedKind, Norm } from './native-deeds';
import { orderHabit } from './native-grammar';
import { hash } from './library';
import { fameNow } from './native-acclaim';

export interface Frame { pred: string; /** an ordinary act of the day (native-days.ts), not a deed: greet, share, mark, swap, mind */ day?: string; /** the practice a bit of knowledge joined, and what it was (an everyday act or a living kind) */ src?: string; /** the thing she handled (a concept of her place); said by the word she holds for it */ objId?: string; dayT?: number; dayHow?: string; /** the deed or custom's own kind, which the English reader unpacks */ kind?: DeedKind; /** whether the speaker knows who did it */ actorKnown?: boolean; victims?: string[]; hidden?: boolean; /** what was taken, fouled, carried (a slot) */ obj?: string; /** why: a motive slot, said after the word for because */ because?: string; agent?: string; patient?: string; siteId?: string; neg?: boolean; know?: 'saw' | 'told' | 'did'; past?: boolean }
export interface Tok { form: string[]; slot: string; gloss: string }
export interface Spoken { frame: Frame; tokens: Tok[]; native: string; interlinear: string; english: string; missing: string[]; /** said without, for want of a word (the object, the reason) */ dropped: string[] }
export const OBJ: Partial<Record<DeedKind, string>> = { steal: 'goods', raid: 'goods', skim: 'goods', hoard: 'goods', take: 'mate', befoul: 'water', poison: 'food', infect: 'sickness', accuse: 'sickness' };
export const WHYSLOT: Record<string, string> = { spite: 'spite', want: 'want', need: 'want', rank: 'rank', careless: 'careless', illness: 'illness' };
export const PRED: Record<DeedKind, string> = { steal: 'take', take: 'take', raid: 'take', skim: 'take', hoard: 'take', injure: 'hurt', poison: 'hurt', befoul: 'foul', infect: 'sicken', accuse: 'accuse' };
const u = (k: string) => (hash(k) % 2001) / 1000 - 1;
const AXES = ['verb', 'neg', 'evid'] as const;

/** Her build of a clause: her own if kept, else what she would start from (her parents' mean, or her own hash). */
export function leanOf(w: NativeCivilization, p: NativePerson): { verb: number; neg: number; evid: number } {
  if (p.lean) return p.lean;
  const par = (p.parentIds ?? []).map(id => w.people.find(q => q.id === id)).filter((q): q is NativePerson => !!q);
  const out = { verb: 0, neg: 0, evid: 0 };
  for (const a of AXES) out[a] = par.length ? Math.max(-1, Math.min(1, par.reduce((s, q) => s + leanOf(w, q)[a], 0) / par.length + 0.3 * u(`${p.id}:lean:${a}`))) : u(`${p.id}:lean:${a}`);
  return out;
}
/** Speaking like those one lives among: each person's build moves a little toward the mean of her place. */
export function conform(w: NativeCivilization, here: NativePerson[], rate: number) {
  if (here.length < 3) return; const cur = here.map(p => leanOf(w, p)), mean = { verb: 0, neg: 0, evid: 0 };
  for (const l of cur) for (const a of AXES) mean[a] += l[a] / here.length;
  here.forEach((p, i) => { p.lean = { verb: 0, neg: 0, evid: 0 }; for (const a of AXES) p.lean[a] = cur[i]![a] + rate * (mean[a] - cur[i]![a]); });
}

const show = (f: string[]) => (f.every(x => x.length <= 3) ? f.join('') : f.join('-'));
const NOUN: Record<string, string> = { doer: 'one', kin: 'my kin' };
/** The frame said by `p`, in her words and her build. Anything she has no word for is listed in `missing`, and the clause is then not said. */
export function say(w: NativeCivilization, p: NativePerson, fr: Frame): Spoken {
  const missing: string[] = [], tok = (slot: string, gloss: string): Tok | undefined => { const h = p.slots?.[slot]; if (!h) { if (!missing.includes(slot)) missing.push(slot); return undefined; } return { form: h.f, slot, gloss }; };
  const nm = (id: string | undefined, role: string): Tok | undefined => {
    if (!id) return undefined; if (id === p.id) return tok('self', 'I');
    const k = p.known[`name:${id}`]; const who = w.people.find(q => q.id === id)?.name ?? 'someone';
    return k ? { form: k.form, slot: 'name', gloss: who } : tok('doer', role === 'agent' ? 'the doer' : 'the one it fell on');
  };
  const dropped: string[] = [], opt = (slot: string | undefined, gloss: string): Tok | undefined => { if (!slot) return undefined; const h = p.slots?.[slot]; if (!h) { dropped.push(slot); return undefined; } return { form: h.f, slot, gloss }; };
  const lean = leanOf(w, p), O = fr.objId ? (p.known[fr.objId] ? { form: p.known[fr.objId]!.form, slot: 'name', gloss: nativeConcepts(w).get(fr.objId)?.describe ?? 'the thing' } as Tok : (dropped.push('thing'), undefined)) : opt(fr.obj, (fr.obj ?? '').toUpperCase()), BQ = fr.because ? opt('because', 'BECAUSE') : undefined, RS = BQ ? opt(fr.because, (fr.because ?? '').toUpperCase()) : undefined, A = nm(fr.agent, 'agent'), P = nm(fr.patient, 'patient'), V = tok(fr.pred, fr.pred.toUpperCase());
  const N = fr.neg ? tok('not', 'NOT') : undefined, E = fr.know && fr.know !== 'did' ? tok(fr.know, fr.know.toUpperCase()) : undefined, B = fr.past ? tok('before', 'BEFORE') : undefined;
  const L = fr.siteId ? (p.known[`name:${fr.siteId}`] ? { form: p.known[`name:${fr.siteId}`]!.form, slot: 'name', gloss: w.sites.find(s => s.id === fr.siteId)?.name ?? 'the place' } : tok('here', 'here')) : undefined;
  if (missing.length || !V) return { frame: fr, tokens: [], native: '', interlinear: '', english: '', missing, dropped };
  // The core: verb first, between, or last; the doer before or after the one it fell on by her own habit.
  const agentFirst = orderHabit(p, 'person>person') > 0, [x, y] = agentFirst ? [A, P] : [P, A];
  const verbed: (Tok | undefined)[] = lean.verb < -0.33 ? [V, O, x, y] : lean.verb > 0.33 ? [x, y, O, V] : [x, V, O, y]; // the object stays beside its verb
  const vi = verbed.indexOf(V), withNeg = lean.neg > 0 ? [...verbed.slice(0, vi + 1), N, ...verbed.slice(vi + 1)] : [...verbed.slice(0, vi), N, ...verbed.slice(vi)];
  const withTime = withNeg.flatMap(t => t === V && B ? (lean.neg > 0 ? [t, B] : [B, t]) : [t]);
  const core = [...withTime, L, ...(BQ && RS ? [BQ, RS] : [])].filter((t): t is Tok => !!t), tokens = E ? (lean.evid < 0 ? [E, ...core] : [...core, E]) : core;
  return { frame: fr, tokens, native: tokens.map(t => show(t.form)).join(' '), interlinear: tokens.map(t => t.gloss).join(' '), english: unpack(w, p, fr), missing, dropped };
}
const WHY_EN: Record<string, string> = { spite: 'out of spite', want: 'out of want', rank: 'to be above the rest', careless: 'out of carelessness', illness: 'being ill' };
const HAND: Record<string, string> = { digit1: 'One', digit2: 'Two', digit3: 'Three', digit4: 'Four', digit5: 'Five', spread: 'Spread', fist: 'Fist', flat: 'Flat', point: 'Point', hook: 'Hook', pinch: 'Pinch' };
const LOCUS: Record<string, string> = { space: 'Air', arm: 'Arm', trunk: 'Chest', head: 'Head', eye: 'Eye', mouth: 'Mouth', hand: 'Hand' };
const CLICK: Record<string, string> = { 'ǀ': 'Tsk', 'ǁ': 'Tlk', 'ǃ': 'Tok', 'ʘ': 'Mup' };
const cap = (x: string) => x ? x[0]!.toUpperCase() + x.slice(1) : x;
/** A name said in a way that cannot be written in English letters, put into letters she could say aloud: a voiced name is joined and capitalised (kå te: Kåte); a name of clicks is spoken by the sound of each click (Tlk-Mup-Tok); a name made in signs is glossed the way signed names are, by handshape and where it is made (Spread-Air Four-Air). */
export function renderName(raw: string): string {
  const parts = raw.split(/\s+/).filter(Boolean); if (!parts.length) return 'a name I no longer have';
  if (parts.every(x => x.includes('@'))) return parts.map(x => { const [h, l] = x.split('@'); return `${HAND[h!] ?? cap(h!)}-${LOCUS[l!] ?? cap(l!)}`; }).join(' ');
  if (parts.every(x => [...x].every(c => CLICK[c]))) return parts.map(x => [...x].map(c => CLICK[c]).join('-')).join('-');
  return cap(parts.map(x => x.includes('@') ? x.split('@').map(y => HAND[y] ?? LOCUS[y] ?? y).join('-') : [...x].map(c => CLICK[c] ?? c).join('')).join(''));
}
const spoken = (raw: string) => !/[@ǀǁǃʘ]/.test(raw);
/** What a person is known by besides the name, read off the record and never invented: the office she holds, what she has made, what was done to her, whose child she is. `not` leaves out the deed the clause is already about. */
export function epithetOf(w: NativeCivilization, speaker: NativePerson, q: NativePerson, not?: DeedKind): string | undefined {
  const sees = (d: Deed) => d.found || d.actor === speaker.id || d.victims.includes(speaker.id);
  if ((q.judged ?? 0) >= 3) return 'who sits in judgment';
  if ((q.stewed ?? 0) > 0 && (q.skimmed ?? 0) === 0) return 'who keeps the common store';
  const did = (w.mores?.deeds ?? []).filter(d => d.actor === q.id && sees(d) && d.kind !== not), last = did[did.length - 1];
  if (last) { const E: Record<string, string> = { befoul: 'who fouled the water', poison: 'the poisoner', steal: 'who took what was stored', raid: 'the raider', skim: 'who took from the common store', infect: 'who carried the sickness', injure: 'who struck another down', take: 'who took a mate', accuse: 'who named another for the sickness', hoard: 'who kept a store while others went without' }; return E[last.kind]; }
  if ((q.scars ?? 0) > 0.4) return 'the scarred';
  if (fameNow(w, q) > 0.1) return 'the praised';
  const par = (q.parentIds ?? []).map(id => w.people.find(x => x.id === id)).find((x): x is NativePerson => !!x);
  if (par) return `child of ${renderName(par.name)}`;
  return q.siteId !== speaker.siteId ? `of ${renderName(w.sites.find(x => x.id === q.siteId)?.name ?? '')}` : undefined;
}
/** How she names someone: by what they are to her (mother, brother, mate), then by name in letters, and by a title where the name alone would not tell them apart or cannot be said in letters; "someone" where she does not know who it was. */
export function named(w: NativeCivilization, p: NativePerson, id: string | undefined, known = true, not?: DeedKind): string {
  if (!id) return 'someone'; if (id === p.id) return 'I'; if (!known) return 'someone'; const q = w.people.find(x => x.id === id); if (!q) return 'someone';
  const sx = q.sex, boy = sx === 'male', girl = sx === 'female', pick = (m: string, f: string, n: string) => boy ? m : girl ? f : n;
  const sib = (p.parentIds ?? []).some(x => q.parentIds?.includes(x)), rel = p.parentIds?.includes(id) ? pick('my father', 'my mother', 'my parent') : q.parentIds?.includes(p.id) ? pick('my son', 'my daughter', 'my child') : sib ? pick('my brother', 'my sister', 'my sibling') : (w.bonds ?? []).some(b => !b.endedAt && (b.a === p.id && b.b === id || b.b === p.id && b.a === id)) ? 'my mate' : '';
  const nm = renderName(q.name), twin = w.people.some(x => x.id !== id && x.diedAt === undefined && renderName(x.name) === nm);
  const ep = !spoken(q.name) || twin ? epithetOf(w, p, q, not) : undefined;
  return `${rel ? rel + ', ' : ''}${nm}${ep ? `, ${ep},` : ''}`;
}
/** The reader: she speaks English as well as her own tongue, so she unpacks it. Where her words say "the doer" or "the one it fell on" she says who, and where "took" or "carried" she says what was done and to what. Nothing is added that the record does not hold: if she does not know who did it, she says someone did. */
export function unpack(w: NativeCivilization, p: NativePerson, fr: Frame): string {
  if (fr.day) return unpackDay(w, p, fr, fr.dayT, fr.dayHow);
  const me = fr.agent === p.id, who = named(w, p, fr.agent, fr.actorKnown ?? true, fr.kind), whom = fr.patient ? (fr.patient === p.id ? 'me' : named(w, p, fr.patient)) : undefined, his = (id?: string, plain = who) => id === p.id ? 'my' : `${plain}'s`;
  const victimsOf = (fr.victims ?? []).length > 1 ? `${whom} and ${(fr.victims!.length - 1)} other${fr.victims!.length > 2 ? 's' : ''}` : whom, her = whom ? `${whom}'s` : "another's";
  const did: Record<string, string> = { steal: `took what ${her === "another's" ? 'another' : whom} had stored`, raid: `raided ${whom ? 'the people of ' + whom : 'a neighbouring people'} and carried off their stores`, skim: 'took more than a share from what the place held in common', hoard: 'kept a store while others went without',
    take: `took the mate of ${whom ?? 'another'}`, befoul: `fouled the water${whom ? ' that ' + whom + ' drank' : ''}`, poison: `put poison in the food of ${whom ?? 'another'}`, infect: `carried sickness to ${victimsOf ?? 'those who lived close'}`, accuse: 'was named for the sickness', injure: `struck ${whom ?? 'another'} down` };
  const not: Record<string, string> = { steal: 'take what another has stored', raid: 'raid a neighbouring people', skim: 'take more than a share of what is held in common', hoard: 'keep a store while others go without', take: "take another's mate", befoul: 'foul the water', poison: "put poison in anyone's food", infect: 'go among the well while sick', accuse: 'name one for sickness without knowing', injure: 'raise a hand against another' };
  const kind = fr.kind ?? 'injure', place = fr.siteId ? (fr.siteId === p.siteId ? 'here' : `at ${renderName(w.sites.find(s => s.id === fr.siteId)?.name ?? 'that place')}`) : '', why = fr.because && fr.kind !== 'accuse' ? `, ${WHY_EN[fr.because] ?? ''}` : '';
  const know = fr.know === 'saw' ? 'I saw it. ' : fr.know === 'told' ? 'I was told. ' : '', long = fr.past ? 'Long ago, ' : '';
  const lead = place ? (place === 'here' ? 'Here, ' : place[0]!.toUpperCase() + place.slice(1) + ', ') : '', body = fr.neg ? `${lead || 'Here, '}one does not ${not[kind]}` : `${lead}${long ? long.toLowerCase() : ''}${who} ${did[kind]}${why}`;
  void his; return (know + body + '.').replace(/\s+/g, ' ').replace(/ ,/g, ',').replace(/,{2,}/g, ',').replace(/,\./g, '.').replace(/, (here|at )/g, ' $1').replace(/(^|\. )([a-z])/g, (_m, a, c) => a + c.toUpperCase());
}
export const frameOfDeed = (p: NativePerson, d: Deed, now: number): Frame => ({ kind: d.kind, actorKnown: d.found || d.actor === p.id || d.victims.includes(p.id), victims: d.victims, hidden: !!d.hidden && !d.found, pred: PRED[d.kind], ...(OBJ[d.kind] ? { obj: OBJ[d.kind] } : {}), ...(d.motive ? { because: WHYSLOT[d.motive] } : {}), agent: d.actor, ...(d.victims[0] ? { patient: d.victims[0] } : {}), siteId: d.siteId, know: d.actor === p.id ? 'did' : p.siteId === d.siteId ? 'saw' : 'told', past: now - d.tick > 2048 });
export const frameOfNorm = (n: Norm): Frame => ({ kind: n.kind, pred: PRED[n.kind], ...(OBJ[n.kind] ? { obj: OBJ[n.kind] } : {}), siteId: n.siteId, neg: true });

/** Which of a few ways of putting it, taken the same way every time for the same act (an act is not said differently each time it is retold, but two acts are not said alike). */
const pickv = <T,>(key: string, xs: T[]): T => xs[hash(key) % xs.length]!;
/** What each practice her people have worked out comes to when someone does it to a thing of hers (English reader's words for the practices; the practices themselves are the world's). */
const DO: Record<string, string[]> = {
  gather: ['gathered %', 'went out for %', 'picked over %'], tending: ['tended %', 'kept watch over %', 'looked after %'], herding: ['herded %', 'kept % together'], fire: ['kept the fire going with %', 'fed the fire with %'],
  carry: ['carried %', 'hauled %'], float: ['floated % on the water', 'set % afloat'], ride: ['rode %'], tracking: ['tracked %', 'followed the sign of %'], returning: ['went out and came back by way of %'],
  trapping: ['set a trap for %', 'baited a trap with %'], driving: ['drove %', 'drove % before her'], vessel: ['made a vessel using %', 'shaped a vessel with %'], filter: ['strained water through %'],
  well: ['dug at the well, using %'], channel: ['cut the channel, using %', 'cleared the channel with %'], seep: ['drew water from the seep, using %'], 'fetch upstream': ['fetched water from upstream with %'] };
const MARK = ['made a mark with %', 'scratched a sign with %', 'drew something with %', 'left a mark on %'];
const PRACT: Record<string, string> = { host: 'her feasts', steal: 'her thieving', poison: 'her poisoning', gather: 'her gathering', hunt: 'her hunting', trade: 'her trading', farm: 'her farming', herd: 'her herding', fish: 'her fishing', mark: 'her marking' };
const BRING: Record<string, string> = { mark: 'the marks she makes', play: 'her play and tricks', mind: 'her way with the young', swap: 'her bargaining', greet: 'her way of greeting', wash: 'her washing', share: 'her sharing', eat: 'her cooking', hands: 'hands she paid', device: 'what she had made before' };
const PURPOSE: Record<string, string> = { defend: 'to keep others away', distract: 'to turn eyes away', carry: 'to carry loads', find: 'to find what was needed', persuade: 'to speak well of the house', conceal: 'to hide what she did', feed: 'to feed more', signal: 'to make the name known', follow: 'to follow along', fear: 'to put fear in others' };
const OCCW: Record<string, string> = { gather: 'gathers for the place', hunt: 'hunts for the place', farm: 'tends the plots', herd: 'keeps the herd', fish: 'fishes the water', trade: 'goes between households with goods', mark: 'makes the marks', host: 'gives the feasts', serve: 'works for another', collect: 'takes a share from the rest', steal: 'takes what is not hers' };
const FEASTOF = ['gave a feast of % for everyone here', 'fed the whole place on %', 'laid out a feast of %'], FEASTEDOF = ['fed us all on %', 'gave a feast of % and all ate', 'laid % before us'];
const FEASTS = ['gave a feast for everyone here', 'fed the whole place at a feast', 'laid out a feast for all of us'], FEASTED = ['fed us all at a feast', 'laid a feast before us', 'gave a feast and all ate'];
const GREET = ['greeted %', 'called out to %', 'nodded to %', 'sat down beside %'], GIVE = ['gave food to %', 'put food in the hands of %', 'shared food with %'], SWAP = ['swapped goods with %', 'traded with %', 'bargained with %'], MIND = ['minded %', 'kept an eye on %', 'sat with %'];
/** The ordinary acts, said in English by one who was there: who, to whom or of what, and how long ago. */
function unpackDay(w: NativeCivilization, p: NativePerson, fr: Frame, t?: number, how?: string): string {
  const key = `${fr.agent}:${fr.day}:${fr.patient ?? ''}:${fr.objId ?? ''}:${t ?? ''}`, who = named(w, p, fr.agent), whom = fr.patient ? (fr.patient === p.id ? 'me' : named(w, p, fr.patient)) : undefined;
  const c = fr.objId ? nativeConcepts(w).get(fr.objId) : undefined, like = c && (c.kind === 'organism' || c.kind === 'remains') ? analogy(w, c.id) : undefined, thing = c ? (like ? (c.kind === 'remains' ? `the remains of ${like}` : `${like}`) : c.describe.replace(/, kin to .*$/, '')) : undefined, ago = t === undefined ? 0 : w.ticks - t;
  const lead = fr.siteId && fr.siteId !== p.siteId ? `At ${renderName(w.sites.find(s => s.id === fr.siteId)?.name ?? 'that place')}, ` : pickv(key + 'l', ago > 480 ? ['Some seasons back, ', 'Not this year, ', 'Long enough ago, '] : ago > 80 ? ['This season, ', 'Lately, ', 'Not long ago, '] : ['Here, ', 'Today, ', 'Just now, ']);
  const set = (xs: string[], x: string | undefined) => x ? pickv(key + 'v', xs).replace('%', x) : undefined;
  const body = fr.day === 'learn' ? ((): string => { const [dom, ps] = (fr.src ?? '|').split('|'), parts = (ps ?? '').split(',').filter(Boolean).map(x => x === 'beast' ? (thing ? `${thing} she kept` : 'a beast she kept') : (BRING[x] ?? 'something she knew')), lead = pickv(key + 'n', ['brought', 'put', 'made use of', 'joined']); return `${lead} ${parts.join(' and ')} ${PURPOSE[dom ?? ''] ?? 'to her ends'} in ${PRACT[how ?? ''] ?? 'her work'}`; })() : fr.day === 'fib' ? (whom ? pickv(key + 'b', ['told % what was not so', 'swore to % it was another\'s doing', 'said to % it was none of hers', 'gave % a tale and had it believed']).replace('%', whom) : 'told a tale that was not so') : fr.day === 'filch' ? set(['took a little from %\'s store', 'slipped food from %', 'helped herself to what was %\'s'], whom ?? 'a neighbour') : fr.day === 'tease' ? set(['mocked %', 'made sport of %', 'taunted %', 'would not leave % be'], whom ?? 'a neighbour') : fr.day === 'watch' ? pickv(key + 'w', ['sat up watching the path and would not sleep', 'counted her store twice and counted it again', 'would not turn her back on anyone', 'saw an enemy in every shadow', 'kept to herself and listened']) : fr.day === 'surge' ? pickv(key + 'u', ['spoke all night of what she would do', 'could not be made to sit still', 'swore she would do the work of three', 'laughed and planned and slept little', 'said nothing could stop her now']) : fr.day === 'low' ? pickv(key + 'o', ['lay all day and would not rise', 'said it was no use', 'turned away from her food', 'sat looking at nothing']) : fr.day === 'please' ? set(['gave of her own share to %, to be thanked', 'brought % what was asked and more', 'made sure % was pleased', 'would do anything % asked'], whom ?? 'another') : fr.day === 'levy' || fr.day === 'levied' ? set(['took a share from %', 'made % hand over a part', 'claimed a share from %'], whom ?? 'a neighbour') : fr.day === 'hire' || fr.day === 'hired' ? set(['took % on to follow along', 'paid % to follow about', 'kept % about the place and fed them'], whom ?? 'two of the poorer') : fr.day === 'judge' || fr.day === 'judged' ? set(['made % make good what was owed, and took a fee', 'heard the quarrel and made % pay for it', 'ruled against % and took a fee for the ruling'], whom ?? 'one of them') : fr.day === 'ply' ? `${who === 'I' ? 'am' : 'is'} the one who ${OCCW[fr.src ?? ''] ?? 'does what is needed'}` : fr.day === 'fair' ? pickv(key + 'r', ['is the fairest to look at here', 'is called handsome by many', 'turns every head']) : fr.day === 'ail' ? pickv(key + 'a', ['lay sick and could not rise', 'was weak with sickness', 'could hardly stand']) : fr.day === 'teach' || fr.day === 'taught' ? set(['showed % the way of ' + practiceNoun(fr.src ?? 'it'), 'took % in hand and went through ' + practiceNoun(fr.src ?? 'it') + ' with them', 'taught % how to go about ' + practiceNoun(fr.src ?? 'it')], whom ?? 'a younger one') : fr.day === 'circle' ? ((): string => { const what = thing ?? practiceNoun(fr.src ?? 'it'); return pickv(key + 'cc', [`keeps company with others who care for ${what}`, `has found others who share a liking for ${what}`, `sits with those who talk of ${what}`]); })() : fr.day === 'ramble' || fr.day === 'absorbed' ? ((): string => { const what = thing ?? practiceNoun(fr.src ?? 'it'); return fr.day === 'ramble' ? pickv(key + 'm', [`spoke at length of ${what} to anyone who stopped`, `could not be turned from ${what}, whoever was listening`, `went on about ${what} well past the point where others had gone quiet`]) : pickv(key + 'q', [`spent the whole day with ${what} and forgot to eat`, `would not leave ${what} until dark`, `was so taken up with ${what} that the day went by unnoticed`]); })() : fr.day === 'charm' ? pickv(key + 'h', ['held the whole gathering with a word', 'made everyone feel they were the one being spoken to', 'could turn a room with a smile']) : fr.day === 'plain' ? pickv(key + 'p', ['said what was on her mind, and no one knew quite how to take it', 'did what she thought right and cared little how it looked', 'kept to her own ways, and let the others keep theirs']) : fr.day === 'switch' ? ((): string => { const [a, b, ga, gb] = (fr.src ?? '').split('|'); return `was ${WORD_OF(a ?? 'guard')} with the ${ga === 'strong' ? 'strong' : ga} and ${WORD_OF(b ?? 'guard')} with the ${gb === 'small' ? 'small' : gb}`; })() : fr.day === 'persona' ? personaLine(fr.src ?? 'withdraw', key) : fr.day === 'show' ? pickv(key + 's', ['walked where all would be sure to see', 'made sure she was looked at', 'stood in the light and was admired', 'came down the path slowly, to be seen']) : fr.day === 'work' ? set(DO[how ?? 'gather'] ?? DO['gather']!, thing) : fr.day === 'mark' ? set(MARK, thing)
    : fr.day === 'feast' ? (thing ? pickv(key + 'f', FEASTOF).replace('%', thing) : pickv(key + 'f', FEASTS)) : fr.day === 'feasted' ? (thing ? pickv(key + 'g', FEASTEDOF).replace('%', thing) : pickv(key + 'g', FEASTED)) : fr.day === 'greet' ? set(GREET, whom ?? 'a stranger') : fr.day === 'share' ? set(GIVE, whom ?? 'one who had little') : fr.day === 'swap' ? (thing ? pickv(key + 'w', ['swapped % with', 'traded % to', 'offered % to']).replace('%', thing) + ' ' + (whom ?? 'a neighbour') : set(SWAP, whom ?? 'a neighbour')) : fr.day === 'mind' ? set(MIND, whom ?? 'the young') : undefined;
  let out = (lead + `${who} ${body ?? 'did something small'}.`).replace(/\s+/g, ' ').trim(); if (who === 'I') out = out.replace(/\bI (has|sits|keeps)\b/g, (_m, v) => 'I ' + (v === 'has' ? 'have' : v.slice(0, -1))).replace(/\bshe was\b/g, 'I was').replace(/\bshe\b/g, 'I').replace(/\bherself\b/g, 'myself').replace(/\bher own\b/g, 'my own').replace(/\bher\b/g, 'my'); return out.replace(/,\./g, '.').replace(/what was me's/g, 'what was mine').replace(/\bme's\b/g, 'my').replace(/\b(my (?:parent|sibling|child|mate|partner)), ([^,.]+?) (gave|told|took|made|said|would|was|put|swore|worked|kept|sat|saw|could|lay|counted|walked|came|stood|laughed|spoke|pressed|dressed|hung|praised|blamed|left|hid|went|claimed|heard|paid|ruled|brought|joined)\b/g, '$1, $2, $3');
}
export const DAYPRED: Record<string, { pred: string; obj?: string }> = { greet: { pred: 'greet' }, share: { pred: 'give', obj: 'eat' }, mark: { pred: 'mark' }, swap: { pred: 'swap', obj: 'goods' }, mind: { pred: 'mind' }, feast: { pred: 'give', obj: 'eat' }, learn: { pred: 'learn' }, fib: { pred: 'fib' }, filch: { pred: 'filch' }, tease: { pred: 'tease' }, show: { pred: 'show' }, persona: { pred: 'persona' }, switch: { pred: 'switch' }, ramble: { pred: 'ramble' }, teach: { pred: 'teachact' }, taught: { pred: 'taught' }, circle: { pred: 'circle' }, absorbed: { pred: 'absorbed' }, charm: { pred: 'charm' }, plain: { pred: 'plain' }, judge: { pred: 'judge' }, judged: { pred: 'judged' }, ply: { pred: 'ply' }, fair: { pred: 'fair' }, ail: { pred: 'ail' }, levy: { pred: 'levy' }, levied: { pred: 'levied' }, hire: { pred: 'hire' }, hired: { pred: 'hired' }, watch: { pred: 'watch' }, surge: { pred: 'surge' }, low: { pred: 'low' }, please: { pred: 'please' }, feasted: { pred: 'eat' }, work: { pred: 'gather' } };
