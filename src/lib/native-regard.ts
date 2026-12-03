// What each person thinks of each other person she knows (default off, `REGARD.on`). Not a score: an impression of how they look and smell, how quick they are, how kind, how far their word
// can be trusted, how easily led, and whether they would help her. Each is built from what she has seen of them, taken in through her own lens, so it can be wrong: she notices one or two
// things in a meeting, sees them through how she already feels about them (a liked person looks cleverer), through how sharp her eyes are, and holds to a first view more firmly as it ages.
// What happened between them is kept as a few episodes that fade; the feeling they left fades far more slowly. So she can dislike someone and not know why. The impression then steers who she
// asks, whom she trusts, whom she allies with and whom she takes from. Truth is read from what each person has actually done (counsel given, betrayals, fit of their ways), never shown to her.
// Rates are posits, bounded. Scholarship (from memory): Asch (impression formation), Thorndike (halo effect), Nisbett & Wilson (telling more than we can know), Zajonc (affect before cognition), Bartlett.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { hash } from './library';
import { lensOf } from './native-inner';
import { juvenile } from './native-grammar';
import { openTo } from './native-disclosure';
import { traitOf } from './native-personality';
import { trustIn } from './native-counsel';
import { mindOf } from './native-mind';

export const REGARD = { on: false, EVERY: 20, MEET: 5, RATE: 0.2, NOISE: 0.35, HALO: 0.35, FORGET: 0.97, FEEL: 0.998, KEEP: 40, TALK: 0.35, GOSSIP: 0.5, EMB: 0.15, BIAS: 0.25 };
export const TRAITS = ['look', 'smell', 'smart', 'caring', 'honest', 'weak', 'helpful'] as const;
export type Trait = typeof TRAITS[number];
/** One thing she remembers between them: what passed, how vivid it still is, and what she has added to it herself (inv = never happened; add = small things she recalls that may not have). */
/** What was actually said: an opinion of a third person (and whether the other took it), a trouble told from one's own recent life, or two ways of working set side by side. */
export interface Said { by: string; kind: 'trait' | 'own' | 'way'; trait?: Trait; v?: number; of?: string; reply?: 'agreed' | 'doubted' | 'neither'; cause?: string; ref?: string; /** how the other met it */ met?: 'comforted' | 'brushed'; /** how she says she bore it, told only to one she trusts */ bore?: string; back?: { cause: string; ref?: string }; way?: string; better?: 'told' | 'heard' }
export interface Episode { t: number; kind: string; s: number; topic?: string; with?: string; dom?: string; add?: string[]; twist?: 'sour' | 'kind'; inv?: boolean; said?: Said }
const TROUBLE = new Set(['loss', 'betrayal', 'shame', 'rejection', 'rivalry', 'failure', 'hardship', 'levy', 'birth', 'gain', 'mastery']), p0 = (a: NativePerson) => 0.3 + Math.min(0.7, a.load ?? 0);
let LASTRX = new Map<string, { cause: string; ref?: string; t: number }>();
export const SLIGHTS = ['looked past me', 'laughed at the wrong moment', 'would not meet my eye', 'spoke over me', 'kept me waiting', 'took the credit', 'said it so others would hear'], WARMTHS = ['stopped what they were doing', 'remembered what I had said before', 'sat with me a while', 'did not hurry me', 'took my side', 'spoke well of me'];
export interface Regard { est: Record<Trait, number>; /** meetings that have shaped it */ n: number; /** how she feels about them, without the reasons */ felt: number; /** what she can still recall of why */ why: Episode[] }
const u = (w: NativeCivilization, ...k: (string | number)[]) => (hash(`${w.descent.seed}:regard:${k.join(':')}`) % 100000) / 100000;
const c01 = (x: number) => Math.max(0, Math.min(1, x)), c11 = (x: number) => Math.max(-1, Math.min(1, x));
export const regardOf = (a: NativePerson, b: string): Regard | undefined => a.regard?.[b];
/** How each has actually treated each other, `b>a`: good minus bad, seen by a. Hidden deceit is not in it: she cannot see what she was not told. */
let DY = new Map<string, number>();
function dyadsOf(w: NativeCivilization) { const m = new Map<string, number>(), add = (k: string, d: number) => m.set(k, (m.get(k) ?? 0) + d);
  for (const c of w.counsel ?? []) { if (c.outcome === 'withheld') add(`${c.advisor}>${c.asker}`, -1); else if (c.result === 'better') add(`${c.advisor}>${c.asker}`, 1); else if (c.result === 'worse' || c.result === 'misread') add(`${c.advisor}>${c.asker}`, -1); }
  for (const x of w.advantage ?? []) { if ((x.kind === 'betrayed' || x.kind === 'exposed' || x.kind === 'withheld') && x.vs) add(`${x.who}>${x.vs}`, -1.5); else if (x.kind === 'prospered' && x.vs) { add(`${x.who}>${x.vs}`, 1); add(`${x.vs}>${x.who}`, 1); } } return m; }
const blank = (): Regard => ({ est: { look: 0, smell: 0, smart: 0, caring: 0, honest: 0, weak: 0, helpful: 0 }, n: 0, felt: 0, why: [] });
interface Facts { good: Map<string, number>; bad: Map<string, number> }
function factsOf(w: NativeCivilization): Facts { const good = new Map<string, number>(), bad = new Map<string, number>(), up = (m: Map<string, number>, k: string) => m.set(k, (m.get(k) ?? 0) + 1);
  for (const c of w.counsel ?? []) { if (c.outcome === 'withheld' || c.outcome === 'misled') up(bad, c.advisor); else if (c.result === 'better') up(good, c.advisor); else if (c.result === 'misread' || c.result === 'worse') up(bad, c.advisor); }
  for (const m of w.advantage ?? []) { if (m.kind === 'betrayed' || m.kind === 'exposed') up(bad, m.who); else if (m.kind === 'prospered') up(good, m.who); } return { good, bad }; }
/** What each is actually like, from what she has done. Looks and smell are not good or bad in themselves: they are given here as features the observer's own taste will read. */
function truth(w: NativeCivilization, b: NativePerson, f: Facts): Record<Trait, number> {
  const L = lensOf(w, b), fits = (b.tech ?? []).map(t => t.fit), mf = fits.length ? fits.reduce((x, y) => x + y, 0) / fits.length : 0.3, g = f.good.get(b.id) ?? 0, d = f.bad.get(b.id) ?? 0;
  const caring = c11(2 * c01(0.4 * (b.attach ?? 0.6) + 0.6 * (0.4 + 0.15 * g - 0.15 * d)) - 1);
  return { look: 0, smell: 0, smart: c11(2 * (0.5 * mf + 0.25 * L.acuity + 0.25 * L.reflexivity) - 1), caring, honest: c11(1 - 0.5 * d + 0.1 * g - 0.3), weak: c11(2.5 * (L.credulity - L.skepticism - 0.75)), helpful: caring };
}
const feat = (w: NativeCivilization, id: string, k: number) => 2 * u(w, 'feat', id, k) - 1;
/** Take in a few things about one another. She notices one or two traits a meeting, through her own eyes. */
function meet(w: NativeCivilization, a: NativePerson, b: NativePerson, tr: Record<Trait, number>, La: ReturnType<typeof lensOf>, tick: number, mates: NativePerson[]) {
  const R = ((a.regard ??= {})[b.id] ??= blank()), aff = ((w.affinity ?? {})[`${a.id}>${b.id}`] ?? 0), bAff = ((w.affinity ?? {})[`${b.id}>${a.id}`] ?? 0);
  for (let j = 0; j < 2; j++) { const t = TRAITS[Math.floor(u(w, 'tr', a.id, b.id, tick, j) * TRAITS.length)]!; let obs: number;
    if (t === 'look') obs = (feat(w, a.id, 1) * feat(w, b.id, 1) + feat(w, a.id, 2) * feat(w, b.id, 2) + feat(w, a.id, 3) * feat(w, b.id, 3)) / 1.7; // taste meets feature
    else if (t === 'smell') obs = -(2 * u(w, 'sm', b.id) - 1) * (0.5 + 0.5 * (2 * u(w, 'sens', a.id) - 1)) - 0.15 * Math.max(0, 1 - (b.health ?? 1));
    else if (t === 'helpful') obs = c11(2 * bAff + 0.4 * tr.caring); else if (t === 'caring' || t === 'honest') obs = 0.5 * tr[t] + 0.5 * c11(2 * bAff + 0.4 * (DY.get(`${b.id}>${a.id}`) ?? 0)); else obs = tr[t];
    const noise = (2 * u(w, 'nz', a.id, b.id, tick, j) - 1) * REGARD.NOISE * (1.25 - La.acuity), halo = t === 'look' || t === 'smell' ? 0 : REGARD.HALO * R.felt + REGARD.BIAS * (2 * u(w, 'bias', a.id, t) - 1), suspect = (t === 'honest' ? -0.2 * La.skepticism : 0) - 0.25 * Math.max(0, -mindOf(w, a).world.kind) * (t === 'honest' || t === 'caring' || t === 'helpful' ? 1 : 0);
    const sample = c11(2 * (obs + halo + suspect) + noise), stiff = 1 / (1 + 0.12 * R.n), contra = Math.sign(sample) !== Math.sign(R.est[t]) && Math.abs(R.est[t]) > 0.3 ? 0.5 + 0.5 * La.openness : 1; // an old view yields slowly to what does not fit it
    R.est[t] = c11(R.est[t] + (REGARD.RATE * stiff + 0.02) * contra * (sample - R.est[t]) + (Math.sign(sample) === Math.sign(R.est[t]) ? 0.03 * Math.sign(sample) * (1 - Math.abs(R.est[t])) : 0)); }
  if (u(w, 'talk', a.id, b.id, tick) < REGARD.TALK) talk(w, a, b, mates, tick);
  R.n++; const e = R.est; R.felt = c11(R.felt + 0.1 * (0.25 * e.look + 0.1 * e.smell + 0.15 * e.smart + 0.25 * e.caring + 0.25 * e.honest + 0.25 * e.helpful - R.felt) + 0.08 * aff);
}
/** Something happened between them: it becomes an episode she can recall for a time, and moves what she thinks and feels, sometimes laying the blame on the wrong trait. */
export function markRegard(w: NativeCivilization, a: NativePerson, ref: string, kind: string, felt: number, positive: boolean, tick: number) {
  const R = ((a.regard ??= {})[ref] ??= blank()), s = positive ? 1 : -1; keep(R, { t: tick, kind, s: 1 }); R.felt = c11(R.felt + s * 0.5 * felt);
  const slip = u(w, 'slip', a.id, ref, tick) < 0.25; // she may blame the wrong thing
  const mv = (t: Trait, d: number) => { R.est[t] = c11(R.est[t] + s * d * felt); };
  if (kind === 'betrayal' || kind === 'shame') { mv(slip ? 'smart' : 'honest', 0.6); mv('caring', 0.3); } else if (kind === 'rejection') { mv('helpful', 0.5); mv('caring', 0.25); } else if (kind === 'rivalry') { mv('smart', -0.3); mv('helpful', 0.3); } else if (kind === 'failure') { mv(slip ? 'honest' : 'smart', 0.4); } else if (kind === 'loss') { mv('caring', 0.4); } else if (kind === 'levy') { mv('caring', 0.4); mv('honest', 0.3); } else { mv('helpful', 0.5); mv('honest', 0.3); mv('caring', 0.3); }
}

const keep = (R: Regard, e: Episode) => { R.why.push(e); if (R.why.length > 8) { let lo = 0; R.why.forEach((x, i) => { if (x.s < R.why[lo]!.s) lo = i; }); R.why.splice(lo, 1); } };
/** They talk. What about is read from what they share: a third person each knows (gossip: what she thinks of them is passed on, and trusted as far as she trusts the teller), a way of working both hold, or only the day. */
function talk(w: NativeCivilization, a: NativePerson, b: NativePerson, mates: NativePerson[], tick: number) {
  const Ra = ((a.regard ??= {})[b.id] ??= blank()), Rb = ((b.regard ??= {})[a.id] ??= blank()), gos = mates.filter(q => q.id !== a.id && q.id !== b.id && Math.abs(a.regard?.[q.id]?.felt ?? 0) > 0.2);
  // her own trouble, told to one she trusts: what troubles her is told, the other meets it kindly or makes little of it, and being met kindly eases what she carries (social support buffers strain: Cohen & Wills)
  const tr = LASTRX.get(a.id); if (tr && tick - tr.t < 600 && TROUBLE.has(tr.cause) && !Ra.why.some(e => e.topic === 'trouble' && e.said?.cause === tr.cause && e.said?.ref === tr.ref && e.t >= tr.t) && u(w, 'tell', a.id, b.id, tick) < 0.1 + 0.7 * openTo(w, a, b.id) * Math.min(1, 0.4 + (p0(a))) ) {
    const comf = u(w, 'comf', a.id, b.id, tick) < Math.max(0.15, Math.min(0.95, 0.68 + 0.15 * traitOf(w, b, 'warmth') + 0.3 * Rb.felt)), bore = (w.reactions ?? []).find(r => r.who === a.id && r.t === tr.t && r.cause === tr.cause)?.channel;
    const said: Said = { by: a.id, kind: 'own', cause: tr.cause, ...(tr.ref ? { ref: tr.ref } : {}), met: comf ? 'comforted' : 'brushed', ...(bore && openTo(w, a, b.id) > 0.5 ? { bore } : {}) }, aff = (w.affinity ??= {}), k = `${a.id}>${b.id}`;
    aff[k] = Math.max(0, Math.min(1, (aff[k] ?? 0) + (comf ? 0.03 : -0.03))); Ra.felt = c11(Ra.felt + (comf ? 0.05 : -0.05)); if (comf) { a.load = Math.max(0, (a.load ?? 0) * 0.96); Rb.felt = c11(Rb.felt + 0.02); }
    keep(Ra, { t: tick, kind: 'talk', s: 0.7, topic: 'trouble', said }); keep(Rb, { t: tick, kind: 'talk', s: 0.7, topic: 'trouble', said }); return; }
  if (gos.length && u(w, 'gos', a.id, b.id, tick) < REGARD.GOSSIP) { const c = gos[Math.floor(u(w, 'gc', a.id, b.id, tick) * gos.length)]!, mine = a.regard![c.id]!, t = TRAITS.filter(x => x !== 'look' && x !== 'smell').sort((x, y) => Math.abs(mine.est[y]) - Math.abs(mine.est[x]))[0]!, Rc = ((b.regard ??= {})[c.id] ??= blank()), wt = 0.3 * trustIn(w, b.id, a.id) / (1 + 0.1 * Rc.n);
    const before = Rc.est[t], said: Said = { by: a.id, kind: 'trait', trait: t, v: mine.est[t], of: c.id, reply: Math.abs(before) < 0.15 || Math.abs(mine.est[t]) < 0.15 ? 'neither' : Math.sign(before) === Math.sign(mine.est[t]) ? 'agreed' : 'doubted' };
    Rc.est[t] = c11(Rc.est[t] + wt * (mine.est[t] - Rc.est[t])); Rc.felt = c11(Rc.felt + 0.3 * wt * mine.felt); keep(Rc, { t: tick, kind: 'told', s: 0.6, with: a.id, said });
    keep(Ra, { t: tick, kind: 'talk', s: 0.6, topic: 'gossip', with: c.id, said }); keep(Rb, { t: tick, kind: 'talk', s: 0.6, topic: 'gossip', with: c.id, said }); return; }
  const dom = (a.tech ?? []).map(t => t.domain).find(d => (b.tech ?? []).some(t => t.domain === d)), e: Episode = { t: tick, kind: 'talk', s: 0.5, topic: dom ? 'craft' : 'day', ...(dom ? { dom } : {}) };
  if (dom) { const ta = (a.tech ?? []).filter(t => t.domain === dom).sort((x, y) => y.fit - x.fit)[0], tb = (b.tech ?? []).filter(t => t.domain === dom).sort((x, y) => y.fit - x.fit)[0]; if (ta && tb) e.said = { by: a.id, kind: 'way', way: dom, better: ta.fit >= tb.fit ? 'told' : 'heard' }; }
  else { const x = LASTRX.get(a.id), y = LASTRX.get(b.id); if (x && tick - x.t < 400) e.said = { by: a.id, kind: 'own', cause: x.cause, ...(x.ref ? { ref: x.ref } : {}), ...(y && tick - y.t < 400 ? { back: { cause: y.cause, ...(y.ref ? { ref: y.ref } : {}) } } : {}) }; }
  keep(Ra, { ...e }); keep(Rb, { ...e });
}
/** What she makes of what she remembers, in the way she already feels: a thing is added that may not have happened, a kindness is read as show or a slight as meant well, and where the reason has faded one is supplied. */
function colour(w: NativeCivilization, a: NativePerson, R: Regard, id: string, tick: number, cred: number) {
  const sign = Math.sign(R.felt), pool = sign < 0 ? SLIGHTS : WARMTHS; if (Math.abs(R.felt) < 0.25) return;
  for (const e of R.why) { if (e.kind === 'told') continue; const pos = e.kind === 'kindness' || e.kind === 'gain' || e.kind === 'birth' || e.kind === 'mastery'; if (!e.twist && ((pos && sign < 0) || (!pos && ['betrayal', 'shame', 'rejection', 'rivalry', 'failure'].includes(e.kind) && sign > 0)) && u(w, 'tw', a.id, id, e.t) < 0.5) e.twist = sign < 0 ? 'sour' : 'kind';
    if ((e.add?.length ?? 0) < 2 && u(w, 'emb', a.id, id, tick, e.t) < REGARD.EMB * Math.abs(R.felt) * (0.6 + cred)) { (e.add ??= []).push(pool[Math.floor(u(w, 'ea', a.id, id, e.t, e.add?.length ?? 0) * pool.length)]!); e.s = Math.min(1, e.s + 0.1); break; } }
  if (!R.why.length && R.n >= 3 && u(w, 'conf', a.id, id, tick) < 0.3) R.why.push({ t: tick - Math.floor(u(w, 'ct', a.id, id, tick) * 400), kind: 'recalled', s: 0.6, topic: 'day', add: [pool[Math.floor(u(w, 'cx', a.id, id, tick) * pool.length)]!], inv: true });
}
export function stepRegard(w: NativeCivilization, tick: number) {
  if (!REGARD.on || tick % REGARD.EVERY || !w.sites.length) return; const kids = w.people.filter(p => p.diedAt === undefined && juvenile(p, tick)), live = w.people.filter(p => p.diedAt === undefined && !juvenile(p, tick)), by = new Map<string, NativePerson[]>(), f = factsOf(w), T = new Map<string, Record<Trait, number>>();
  DY = dyadsOf(w); LASTRX = new Map(); for (const r of w.reactions ?? []) { const c = LASTRX.get(r.who); if (!c || r.t >= c.t) LASTRX.set(r.who, { cause: r.cause, ...(r.ref ? { ref: r.ref } : {}), t: r.t }); } for (const p of live) (by.get(p.siteId) ?? by.set(p.siteId, []).get(p.siteId)!).push(p); const tr = (b: NativePerson) => T.get(b.id) ?? (T.set(b.id, truth(w, b, f)), T.get(b.id)!);
  for (const a of kids) { const home = live.filter(q => a.home !== undefined && q.home === a.home); for (const q of home) { meet(w, a, q, tr(q), lensOf(w, a), tick, home); const Rq = q.regard; if (Rq && u(w, 'inh', a.id, q.id, tick) < 0.3) { const ids = Object.keys(Rq).filter(id => Math.abs(Rq[id]!.felt) > 0.3 && id !== a.id); if (ids.length) { const c = ids[Math.floor(u(w, 'inc', a.id, q.id, tick) * ids.length)]!, mine = Rq[c]!, Rc = ((a.regard ??= {})[c] ??= blank()); for (const t of TRAITS) Rc.est[t] = c11(Rc.est[t] + 0.35 * (mine.est[t] - Rc.est[t])); Rc.felt = c11(Rc.felt + 0.2 * mine.felt); keep(Rc, { t: tick, kind: 'told', s: 0.7, with: q.id }); } } } }
  for (const a of live) { const mates = (by.get(a.siteId) ?? []).filter(q => q.id !== a.id), La = lensOf(w, a), met = new Set<string>();
    for (const q of mates) if (a.home !== undefined && q.home === a.home) met.add(q.id); for (let j = 0; j < REGARD.MEET && mates.length; j++) met.add(mates[Math.floor(u(w, 'who', a.id, tick, j) * mates.length)]!.id);
    for (const id of met) { const b = mates.find(q => q.id === id); if (b) meet(w, a, b, tr(b), La, tick, mates); }
    if (a.regard) { for (const [id, R] of Object.entries(a.regard)) { for (const e of R.why) e.s *= REGARD.FORGET; R.why = R.why.filter(e => e.s > 0.12); R.felt *= REGARD.FEEL; }
      for (const [id, R] of Object.entries(a.regard)) colour(w, a, R, id, tick, La.credulity);
      const ks = Object.entries(a.regard); if (ks.length > REGARD.KEEP) for (const [id] of ks.sort((x, y) => Math.abs(x[1].felt) + 0.01 * x[1].n - Math.abs(y[1].felt) - 0.01 * y[1].n).slice(0, ks.length - REGARD.KEEP)) delete a.regard[id]; } }
}
/** Impressions across the people at a place of one person, for checking how far they differ and how far they are right. */
export const regardsOf = (w: NativeCivilization, id: string) => w.people.map(p => [p, p.regard?.[id]] as const).filter(x => x[1]);
