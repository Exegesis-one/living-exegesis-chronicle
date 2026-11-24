// A clause in their own language. A deed or a custom is held as a frame (what was done, by whom, to whom, here, whether it is denied, how the
// speaker knows) and said from what the speaker holds: her small words (native-slots.ts), her names for people and places, and her own build:
// whether the doer comes before the one it fell on (the order habit of native-grammar.ts), where the verb falls, where the "not" goes, and
// whether the word for how she knows opens or closes the line. Those leans start as an idiosyncrasy of the person (her own hash, or her parents'
// mean with a little of her own) and move toward the people she lives among (speaking like one's neighbours), so a place settles a build of its
// own and two places may not share it. Nothing is said in English here. `translate` is a separate reader: it reads the tokens back by what each
// slot was coined for and lays them out in English, and it marks anything the speaker had no word for.
import type { NativeCivilization, NativePerson } from './native-civilization';
import type { Deed, DeedKind, Norm } from './native-deeds';
import { orderHabit } from './native-grammar';
import { hash } from './library';

export interface Frame { pred: string; /** what was taken, fouled, carried (a slot) */ obj?: string; /** why: a motive slot, said after the word for because */ because?: string; agent?: string; patient?: string; siteId?: string; neg?: boolean; know?: 'saw' | 'told' | 'did'; past?: boolean }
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
  return { frame: fr, tokens, native: tokens.map(t => show(t.form)).join(' '), interlinear: tokens.map(t => t.gloss).join(' '), english: translate(fr, A, P, L, O, BQ && RS ? RS : undefined), missing, dropped };
}
const OBJ_EN: Record<string, string> = { goods: 'what was laid by', mate: 'the mate', water: 'the water', food: 'the food', sickness: 'the sickness' };
const WHY_EN: Record<string, string> = { spite: 'out of spite', want: 'for want', rank: 'to be above the rest', careless: 'out of carelessness', illness: 'being ill' };
/** The reader: lays the tokens out in English by what each slot was coined for. It is the only place English is used, and says "someone" where the speaker had no name or "another" where nobody is named. */
export function translate(fr: Frame, A?: Tok, P?: Tok, L?: Tok, O?: Tok, R?: Tok): string {
  const a = A?.gloss ?? 'someone', pa = P?.gloss, ob = O ? OBJ_EN[O.slot] ?? O.gloss : undefined, neg = !!fr.neg, who = A ? a : 'one', dos = neg ? 'does not ' : '';
  const verb: Record<string, [string, string]> = { take: ['took', 'take'], hurt: ['hurt', 'hurt'], foul: ['fouled', 'foul'], sicken: ['carried', 'carry'], accuse: ['named', 'name'], die: ['died', 'die'], give: ['gave', 'give'] };
  const v = verb[fr.pred] ?? [fr.pred, fr.pred], vv = neg ? v[1] : v[0];
  const rest = fr.pred === 'take' ? `${ob ?? 'something'}${pa ? ' from ' + pa : ' from another'}` : fr.pred === 'foul' ? `${ob ?? 'the water'}${pa ? ' of ' + pa : ''}` : fr.pred === 'sicken' ? `${ob ?? 'sickness'}${pa ? ' to ' + pa : ' to another'}` : fr.pred === 'accuse' ? `${pa ?? 'another'} as sick` : fr.pred === 'hurt' ? `${pa ?? 'another'}${ob ? ' through ' + ob : ''}` : `${pa ?? ''}`;
  const why = R ? `, ${WHY_EN[R.slot] ?? R.gloss}` : '', know = fr.know === 'saw' ? 'I saw it: ' : fr.know === 'told' ? 'I was told: ' : '', long = fr.past ? 'long ago, ' : '', place = L?.gloss && L.gloss !== 'here' ? ` at ${L.gloss}` : L ? ' here' : '';
  return `${know}${long}${who} ${dos}${vv} ${rest}${place}${why}.`.replace(/\s+/g, ' ').replace(/ \./, '.').replace(/^([a-z])/, c => c.toUpperCase());
}
export const frameOfDeed = (p: NativePerson, d: Deed, now: number): Frame => ({ pred: PRED[d.kind], ...(OBJ[d.kind] ? { obj: OBJ[d.kind] } : {}), ...(d.motive ? { because: WHYSLOT[d.motive] } : {}), agent: d.actor, patient: d.victims[0], siteId: d.siteId, know: d.actor === p.id ? 'did' : p.siteId === d.siteId ? 'saw' : 'told', past: now - d.tick > 2048 });
export const frameOfNorm = (n: Norm): Frame => ({ pred: PRED[n.kind], ...(OBJ[n.kind] ? { obj: OBJ[n.kind] } : {}), siteId: n.siteId, neg: true });
