// What doing a thing is like for the one who does it (default off, `JOY.on`; needs FILM.on and the acts that call it, native-stalking.ts).
// Nobody is given a liking. An act asks things of the body (nearness to danger, exposure, stillness, concealment, height, company); how each lands depends on who she is: her
// inborn disposition (how bold the body is) and her lens as life has marked it (security, anticipation, openness, reflexivity, skepticism, native-film.ts). The same creeping is a thrill to one
// and a dread to another. Each doing leaves a feel (positive or negative) as a small event in her film, and moves her TASTE for that act, which is only the running feel of it. She leans
// toward the acts she has come to like, besides what has fed her.
// Three things bend her, none of them named:
//   use     the same feel wears with use (tolerance: Solomon & Corbit, opponent process); what is worn comes back as a pull when she has gone without it (craving), so a worn pleasure can
//           become a compulsion.
//   break   a blow past a threshold (a trauma) does not add to the lens, it moves it: security falls, anticipation and wariness rise, the body is kept more watchful, and the acts she was
//           doing when it came are marked against her (conditioning: Pavlov; Bowlby on attachment broken).
//   growing at the turn from child to adult her tastes harden (they are pushed apart) and the body's disposition is moved by a draw that is the person's own, so the adult is not the child
//           (Steinberg on adolescent sensitivity to reward and risk, from memory).
// Every rate is this engine's posit, bounded; which act is a pleasure to whom is the person's own.
import type { NativeCivilization, NativePerson } from './native-civilization';
import type { Cause } from './native-film';
import { lensOf } from './native-inner';
import { disposition, lean } from './native-temperament';
import { affords } from './native-vigilance';
import { hash } from './library';
import { LEARNING_PERIOD } from './native-power';

export const JOY = { on: false, W: 0.5, LEARN: 0.15, OUTCOME: 0.25, TOL: 0.08, TOLDECAY: 0.995, CRAVE: 0.5, MAG: 0.3, TRAUMA: 1.5, COOL: 300, QUAKE: 0.25, WINDOW: 200, PUB0: 350, PUBX: 1.5, POLAR: 1.3, QMAX: 400 };
export const JSTATS = { feels: 0, ruptures: 0, grown: 0, felt: {} as Record<string, number[]>, rup: {} as Record<string, number> };
export interface Joy { t: Record<string, number>; tol: Record<string, number>; last: Record<string, number>; rec: [string, number][]; pub?: true; breaks?: number; brokeAt?: number }
export interface JoyEv { t: number; who: string; cause: Cause; mag: number; what: { act: string } }
type Feat = 'nearness' | 'exposure' | 'speed' | 'stillness' | 'concealment' | 'height' | 'company';
const c01 = (x: number) => Math.max(0, Math.min(1, x));
const u = (w: NativeCivilization, ...k: (string | number)[]) => (hash(`${w.descent.seed}:joy:${k.join(':')}`) % 100000) / 100000;
/** What the act asks of her here, read from the ground and what she is doing (never a table per person). */
function featuresOf(w: NativeCivilization, p: NativePerson, act: string): Partial<Record<Feat, number>> {
  const a = affords(w, p.siteId), rel = Math.min(1, a.relief * 3);
  switch (act) {
    case 'rush': return { nearness: 1, exposure: 1, speed: 1 };
    case 'creep': return { nearness: 0.8, exposure: 1 - a.cover, stillness: 1, concealment: a.cover };
    case 'ambush': return { nearness: 0.3, exposure: 1 - rel, stillness: 1, concealment: rel };
    default: return {};
  }
}
/** How a feature lands on a body and a lens: 0 (dreads it) .. 1 (seeks it). */
const APP: Record<Feat, (L: Record<string, number>, m: number) => number> = {
  nearness: (L, m) => 0.5 * (1 - L.security!) + 0.5 * m, exposure: (L, _m) => 0.5 * (1 - L.security!) + 0.5 * (1 - L.anticipation!), speed: (_L, m) => m,
  stillness: (L, m) => 0.5 * L.reflexivity! + 0.5 * (1 - m), concealment: (L, _m) => 0.5 * L.skepticism! + 0.5 * (1 - L.openness!), height: (L, m) => 0.5 * m + 0.5 * (1 - L.anticipation!), company: (L, _m) => 0.5 * L.openness! + 0.5 * L.credulity!,
};
/** How doing this act would feel to her now, -1..1, from what it asks and who she is. */
export function feel(w: NativeCivilization, p: NativePerson, act: string, L = lensOf(w, p) as Record<string, number>): number {
  const m = disposition(p, 'mobility'); let s = 0, n = 0; for (const [k, x] of Object.entries(featuresOf(w, p, act)) as [Feat, number][]) { s += x * (APP[k](L, m) - 0.5) * 2; n += x; } return n > 0 ? s / n : 0;
}
/** Her lean toward an act beyond what it has fed her: the taste she has for it, and a craving if she has worn it and gone without. */
export function joyPull(w: NativeCivilization, p: NativePerson, act: string): number {
  if (!JOY.on || !p.joy) return 0; const j = p.joy, tol = j.tol[act] ?? 0, gone = Math.min(1, (w.ticks - (j.last[act] ?? w.ticks)) / 400);
  return JOY.W * ((j.t[act] ?? 0) + JOY.CRAVE * Math.max(0, tol - 0.3) * gone);
}
/** She did the act, and fed or not: it felt some way, which moves her taste, wears the feel, and leaves a small event in her film. */
export function joyDone(w: NativeCivilization, p: NativePerson, act: string, fed: boolean, L?: Record<string, number>) {
  if (!JOY.on) return; const j = (p.joy ??= { t: {}, tol: {}, last: {}, rec: [] }), v0 = feel(w, p, act, L), tol = j.tol[act] ?? 0, v = Math.max(-1, Math.min(1, v0 / (1 + tol) + JOY.OUTCOME * (fed ? 1 : -0.5)));
  const age = p.bornAt === undefined ? 1e9 : w.ticks - p.bornAt, rate = JOY.LEARN * (age >= JOY.PUB0 && age < LEARNING_PERIOD ? JOY.PUBX : 1);
  j.t[act] = (j.t[act] ?? 0) + rate * (v - (j.t[act] ?? 0)); j.tol[act] = tol + JOY.TOL * (v0 > 0 ? 1 : 0.3); j.last[act] = w.ticks; j.rec.push([act, w.ticks]); if (j.rec.length > 12) j.rec.shift(); JSTATS.feels++;
  if (Math.abs(v) > 0.1) { const q = (w.joyEv ??= []); q.push({ t: w.ticks, who: p.id, cause: v > 0 ? 'thrill' : 'dread', mag: Math.abs(v) * JOY.MAG, what: { act: act === 'creep' ? 'crept' : act === 'ambush' ? 'waited' : 'rushed' } }); if (q.length > JOY.QMAX) q.splice(0, q.length - JOY.QMAX); }
}
/** A blow past the threshold: it moves the lens rather than adding to it, keeps the body watchful, and marks the acts she was doing against her. */
export function rupture(w: NativeCivilization, p: NativePerson, felt: number, cap: number, cause = '') {
  const h = (JSTATS.felt[cause] ??= [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]); h[Math.min(9, Math.floor(felt / 0.2))]!++; const j0 = p.joy; if (felt <= JOY.TRAUMA || (j0?.brokeAt !== undefined && w.ticks - j0.brokeAt < JOY.COOL)) return; JSTATS.rup[cause] = (JSTATS.rup[cause] ?? 0) + 1;
  const q = JOY.QUAKE * Math.min(1, 0.5 + (felt - JOY.TRAUMA) / 0.5), f = (p.film ??= {}), mv = (k: string, d: number) => { f[k] = Math.max(-cap, Math.min(cap, (f[k] ?? 0) + d)); };
  mv('security', -q); mv('anticipation', q); mv('skepticism', 0.5 * q); mv('openness', -0.5 * q);
  const j = (p.joy ??= { t: {}, tol: {}, last: {}, rec: [] }); if (cause === 'hardship') for (const [act, t] of j.rec) if (w.ticks - t <= JOY.WINDOW) j.t[act] = Math.max(-1, (j.t[act] ?? 0) - 2.4 * q);
  lean(w, p, 'mobility', -0.4 * q); lean(w, p, 'sensing', 0.3 * q); const wt = (p.watch ??= { v: 0.08, q: {}, n: {} }); wt.v = Math.max(wt.v, 0.6);
  j.breaks = (j.breaks ?? 0) + 1; j.brokeAt = w.ticks; JSTATS.ruptures++;
}
/** Each ecology step: the feel wears off with time; and at the turn from child to adult the tastes harden and the disposition is moved by her own draw. */
export function stepJoy(w: NativeCivilization, _tick: number) {
  if (!JOY.on) return;
  for (const p of w.people) { const j = p.joy; if (!j || p.diedAt !== undefined) continue; for (const k of Object.keys(j.tol)) j.tol[k] = j.tol[k]! * JOY.TOLDECAY;
    if (!j.pub && p.bornAt !== undefined && w.ticks - p.bornAt >= JOY.PUB0) { j.pub = true; for (const k of Object.keys(j.t)) j.t[k] = Math.max(-1, Math.min(1, j.t[k]! * JOY.POLAR)); lean(w, p, 'mobility', 0.3 * (u(w, 'pub', p.id, 'm') - 0.5)); lean(w, p, 'flexibility', 0.3 * (u(w, 'pub', p.id, 'f') - 0.5)); JSTATS.grown++; } }
}
