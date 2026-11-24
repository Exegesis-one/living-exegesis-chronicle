// A clause in their own language. A deed or a custom is held as a frame (what was done, by whom, to whom, here, whether it is denied, how the
// speaker knows) and said from what the speaker holds: her small words (native-slots.ts), her names for people and places, and her own build:
// whether the doer comes before the one it fell on (the order habit of native-grammar.ts), where the verb falls, where the "not" goes, and
// whether the word for how she knows opens or closes the line. Those leans start as an idiosyncrasy of the person (her own hash, or her parents'
// mean with a little of her own) and move toward the people she lives among (speaking like one's neighbours), so a place settles a build of its
// own and two places may not share it. Nothing is said in English here. `unpack` is a separate reader (she speaks English too): it says who and what the native words stand for, from the record, and
// and lays it out in English; it names no one the speaker does not know, and says "someone" where she does not.
import type { NativeCivilization, NativePerson } from './native-civilization';
import type { Deed, DeedKind, Norm } from './native-deeds';
import { orderHabit } from './native-grammar';
import { hash } from './library';

export interface Frame { pred: string; /** the deed or custom's own kind, which the English reader unpacks */ kind?: DeedKind; /** whether the speaker knows who did it */ actorKnown?: boolean; victims?: string[]; hidden?: boolean; /** what was taken, fouled, carried (a slot) */ obj?: string; /** why: a motive slot, said after the word for because */ because?: string; agent?: string; patient?: string; siteId?: string; neg?: boolean; know?: 'saw' | 'told' | 'did'; past?: boolean }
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
  const lean = leanOf(w, p), O = opt(fr.obj, (fr.obj ?? '').toUpperCase()), BQ = fr.because ? opt('because', 'BECAUSE') : undefined, RS = BQ ? opt(fr.because, (fr.because ?? '').toUpperCase()) : undefined, A = nm(fr.agent, 'agent'), P = nm(fr.patient, 'patient'), V = tok(fr.pred, fr.pred.toUpperCase());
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
/** How she names someone: by what they are to her (mother, brother, mate) and then by name; "someone" where she does not know who it was. */
export function named(w: NativeCivilization, p: NativePerson, id: string | undefined, known = true): string {
  if (!id) return 'someone'; if (id === p.id) return 'I'; if (!known) return 'someone'; const q = w.people.find(x => x.id === id); if (!q) return 'someone';
  const sx = q.sex, boy = sx === 'male', girl = sx === 'female', pick = (m: string, f: string, n: string) => boy ? m : girl ? f : n;
  const sib = (p.parentIds ?? []).some(x => q.parentIds?.includes(x)), rel = p.parentIds?.includes(id) ? pick('my father', 'my mother', 'my parent') : q.parentIds?.includes(p.id) ? pick('my son', 'my daughter', 'my child') : sib ? pick('my brother', 'my sister', 'my sibling') : (w.bonds ?? []).some(b => !b.endedAt && (b.a === p.id && b.b === id || b.b === p.id && b.a === id)) ? 'my mate' : '';
  return rel ? `${rel}, ${q.name}` : q.name;
}
/** The reader: she speaks English as well as her own tongue, so she unpacks it. Where her words say "the doer" or "the one it fell on" she says who, and where "took" or "carried" she says what was done and to what. Nothing is added that the record does not hold: if she does not know who did it, she says someone did. */
export function unpack(w: NativeCivilization, p: NativePerson, fr: Frame): string {
  const me = fr.agent === p.id, who = named(w, p, fr.agent, fr.actorKnown ?? true), whom = fr.patient ? named(w, p, fr.patient) : undefined, his = (id?: string, plain = who) => id === p.id ? 'my' : `${plain}'s`;
  const victimsOf = (fr.victims ?? []).length > 1 ? `${whom} and ${(fr.victims!.length - 1)} other${fr.victims!.length > 2 ? 's' : ''}` : whom, her = whom ? `${whom}'s` : "another's";
  const did: Record<string, string> = { steal: `took what ${her === "another's" ? 'another' : whom} had stored`, raid: `raided ${whom ? whom + "'s people" : 'a neighbouring people'} and carried off their stores`, skim: 'took more than a share from what the place held in common', hoard: 'kept a store while others went without',
    take: `took ${her} mate`, befoul: `fouled the water${whom ? ' that ' + whom + ' drank' : ''}`, poison: `put poison in ${her} food`, infect: `carried sickness to ${victimsOf ?? 'those who lived close'}`, accuse: `named ${whom ?? 'another'} for the sickness`, injure: `struck ${whom ?? 'another'} down` };
  const not: Record<string, string> = { steal: 'take what another has stored', raid: 'raid a neighbouring people', skim: 'take more than a share of what is held in common', hoard: 'keep a store while others go without', take: "take another's mate", befoul: 'foul the water', poison: "put poison in anyone's food", infect: 'go among the well while sick', accuse: 'name one for sickness without knowing', injure: 'raise a hand against another' };
  const kind = fr.kind ?? 'injure', place = fr.siteId ? (fr.siteId === p.siteId ? 'here' : `at ${w.sites.find(s => s.id === fr.siteId)?.name ?? 'that place'}`) : '', why = fr.because ? `, ${WHY_EN[fr.because] ?? ''}` : '';
  const know = fr.know === 'saw' ? 'I saw it. ' : fr.know === 'told' ? 'I was told. ' : '', long = fr.past ? 'Long ago, ' : '';
  const body = fr.neg ? `${place ? place[0]!.toUpperCase() + place.slice(1) : 'Here'} one does not ${not[kind]}` : `${long}${who} ${did[kind]}${place ? ' ' + place : ''}${why}`;
  void his; return (know + body + '.').replace(/\s+/g, ' ').replace(/ ,/g, ',').replace(/^([a-z])/, c => c.toUpperCase());
}
export const frameOfDeed = (p: NativePerson, d: Deed, now: number): Frame => ({ kind: d.kind, actorKnown: d.found || d.actor === p.id || d.victims.includes(p.id), victims: d.victims, hidden: !!d.hidden && !d.found, pred: PRED[d.kind], ...(OBJ[d.kind] ? { obj: OBJ[d.kind] } : {}), ...(d.motive ? { because: WHYSLOT[d.motive] } : {}), agent: d.actor, patient: d.victims[0], siteId: d.siteId, know: d.actor === p.id ? 'did' : p.siteId === d.siteId ? 'saw' : 'told', past: now - d.tick > 2048 });
export const frameOfNorm = (n: Norm): Frame => ({ kind: n.kind, pred: PRED[n.kind], ...(OBJ[n.kind] ? { obj: OBJ[n.kind] } : {}), siteId: n.siteId, neg: true });
