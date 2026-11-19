// What a person says when she is found out, and whether she is believed. Found out, she may own it, deny it, or lay it on another; which she tries comes from what each would cost her (how hard her place is on such a deed,
// what she can expect to be believed, whether she can bear to lie: her cohesion and memory, her guilt) and what she can expect of those who hear her. Whether she is believed depends on how far each listener has found her word to hold
// before (counts of claims that held and claims that did not, per listener and speaker: a Beta mean), her standing, and how plain the trace is. A denial that is believed may be found false later, and then she is worse off than if she had owned it,
// and those who believed her trust less. The sim knows what happened; the listeners do not, and only claims that are later shown true or false move trust. Counts, not histories: small, readable, deterministic.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { hash } from './library';
import { express } from './native-temperament';
import { willOf } from './native-psyche';
import { grudgeOf } from './native-grievance';
import { standingOf } from './native-power';

export const CLAIMS = { on: false, EVID: 0.12, KEEP: 4000 };
export type Said = 'confessed' | 'denied' | 'blamed' | 'caught';
export interface Trust { o: number; b: number }
const u = (...k: (string | number)[]) => (hash(k.join(':')) % 100000) / 100000;
const c01 = (x: number) => Math.max(0, Math.min(1, x));
/** How far a listener takes a speaker's word: the mean of a Beta(1,1) prior updated by claims that held (o) and failed (b). */
export const credence = (w: NativeCivilization, l: string, s: string) => { const t = w.trust?.[`${l}>${s}`]; return t ? (t.o + 1) / (t.o + t.b + 2) : 0.5; };
export function noteClaim(w: NativeCivilization, listeners: NativePerson[], speaker: string, held: boolean, weight = 1) {
  const tr = (w.trust ??= {}); for (const q of listeners) { const k = `${q.id}>${speaker}`, t = (tr[k] ??= { o: 0, b: 0 }); if (held) t.o += weight; else t.b += weight; }
  const ks = Object.keys(tr); if (ks.length > CLAIMS.KEEP) for (const k of ks.slice(0, ks.length - CLAIMS.KEEP)) delete tr[k];
}
export interface Answer { said: 'confessed' | 'denied' | 'blamed'; believed: boolean; target?: NativePerson }
/** What she says, and whether it carries. `keen` is how sharp those around her are; `tight` how hard her place is on such a thing. */
export function answer(w: NativeCivilization, deedId: string, actor: NativePerson, watchers: NativePerson[], keen: number, tight: number, serious: boolean): Answer {
  const seed = w.descent.seed, n = Math.max(1, watchers.length), cred = watchers.reduce((t, q) => t + credence(w, q.id, actor.id), 0) / n, stand = standingOf(w, actor), E = c01(CLAIMS.EVID + 0.5 * keen);
  const S = 0.3 + 0.5 * tight + (serious ? 0.2 : 0), cons = (express(w, actor, 'cohesion') + express(w, actor, 'memory')) / 2, guile = (willOf(w, actor) + express(w, actor, 'manipulation')) / 2;
  const Pa = c01(cred * (0.6 + stand) - E + 0.35), kin = (q: NativePerson) => actor.parentIds?.includes(q.id) || q.parentIds?.includes(actor.id);
  const pool = watchers.filter(q => !kin(q)), target = pool.sort((a, b) => grudgeOf(actor, b.id) - grudgeOf(actor, a.id) || standingOf(w, a) - standingOf(w, b))[0];
  const Pb = target ? c01(cred * (0.6 + stand) - 0.5 * E + 0.15 - 0.2 * credence(w, watchers[0]?.id ?? '', target.id)) : 0;
  const uc = -0.9 * S + 0.3 * cons + 0.4 * (actor.guilt ?? 0), ud = -(1 - Pa) * 1.3 * S - Pa * 0.5 * S * 0.5 - 0.1 * cons + 0.2 * guile, ub = target ? -(1 - Pb) * 1.5 * S - Pb * 0.5 * S * 0.6 - 0.2 * cons - 0.1 + 0.2 * guile : -9;
  const pick = [['confessed', uc], ['denied', ud], ['blamed', ub]] as const, noise = (k: string) => 0.1 * (u(seed, k, deedId) - 0.5), best = pick.map(([k, v]) => [k, v + noise(k)] as const).sort((a, b) => b[1] - a[1])[0]![0];
  const p = best === 'denied' ? Pa : best === 'blamed' ? Pb : 1;
  return { said: best, believed: best === 'confessed' ? true : u(seed, 'believe', deedId) < p, ...(best === 'blamed' && target ? { target } : {}) };
}
