// What doing a thing is like for the one who does it (default off, `JOY.on`; needs FILM.on and MIND.on, and the acts that call it: native-stalking.ts, gathering, the care habits).
// Nobody is given a liking. An act asks things of the body (nearness to danger, exposure, stillness, concealment, height, company, tending); how each lands depends on who she is: her inborn
// disposition (how bold the body is), her lens as life has marked it (security, anticipation, openness, reflexivity, skepticism, native-film.ts) and what she has come to want (her
// affiliation drive, native-mind.ts). The same creeping is a thrill to one and a dread to another. Each doing leaves a feel (positive or negative) as a small event in her film and moves
// her TASTE for that act, which is only the running feel of it. She leans toward the acts she has come to like, besides what has fed her.
// Behaviours can hold her. The same feel wears with use (tolerance: Solomon & Corbit, opponent process); an act done to ease her strain feels better the more strain it eases and is
// reached for again (negative reinforcement: Koob & Le Moal); when she has worn an act and goes without it, it pulls (craving) and the going without is itself a strain (withdrawal). Any act can
// do this, not only a substance (native-intoxicant.ts keeps its own substances); it is read off use, never assigned.
// Some things do not add to her lens, they TURN it: a wound that maims, a brush with death, a child born to her, a child lost. Each moves the film by a step, moves the body's disposition
// and what she wants, and (for a blow to her own body) marks the acts she was doing against her (conditioning: Pavlov). A child born to her skews her toward the child: warier, less drawn to
// risk, drawn to tending; the second birth turns her less than the first. At the turn from child to adult her tastes harden and her disposition is moved by her own draw (Steinberg, adolescent
// sensitivity to reward and risk, from memory). Every rate is this engine's posit, bounded; which act is a pleasure to whom is the person's own.
import type { NativeCivilization, NativePerson } from './native-civilization';
import type { Cause } from './native-film';
import { lensOf } from './native-inner';
import { disposition, lean } from './native-temperament';
import { affords } from './native-vigilance';
import { hash } from './library';
import { LEARNING_PERIOD } from './native-power';

export const JOY = { on: false, W: 0.5, LEARN: 0.15, OUTCOME: 0.25, RELIEF: 0.4, TOL: 0.08, TOLDECAY: 0.995, CRAVE: 0.5, WITHDRAW: 0.02, MAG: 0.3, MAIM: 0.35, NEAR: 0.15, COOL: 300, WINDOW: 200, PUB0: 350, PUBX: 1.5, POLAR: 1.3, QMAX: 400 };
export const JSTATS = { feels: 0, grown: 0, turns: {} as Record<string, number>, withdrawals: 0 };
export interface Joy { t: Record<string, number>; tol: Record<string, number>; last: Record<string, number>; rec: [string, number][]; pub?: true; /** health last seen and the lowest since she was well */ h?: number; low?: number; turned?: Record<string, number>; births?: number; /** uses of each act, and uses since her first child was born */ n?: Record<string, number>; after?: Record<string, number>; /** steps spent craving a worn act she had gone without */ craved?: number; /** her usual interval between doing each act */ gap?: Record<string, number> }
export interface JoyEv { t: number; who: string; cause: Cause; mag: number; what: { act: string } }
type Feat = 'nearness' | 'exposure' | 'speed' | 'stillness' | 'concealment' | 'height' | 'company' | 'tending';
const c01 = (x: number) => Math.max(0, Math.min(1, x));
const u = (w: NativeCivilization, ...k: (string | number)[]) => (hash(`${w.descent.seed}:joy:${k.join(':')}`) % 100000) / 100000;
const VERB: Record<string, string> = { creep: 'crept', ambush: 'waited', rush: 'rushed', gather: 'gathered', huddle: 'huddled', carry: 'carried', burrow: 'burrowed' };
/** What the act asks of her here, read from the ground and what she is doing (never a table per person). */
function featuresOf(w: NativeCivilization, p: NativePerson, act: string): Partial<Record<Feat, number>> {
  const a = affords(w, p.siteId), rel = Math.min(1, a.relief * 3);
  switch (act) {
    case 'rush': return { nearness: 1, exposure: 1, speed: 1 };
    case 'creep': return { nearness: 0.8, exposure: 1 - a.cover, stillness: 1, concealment: a.cover };
    case 'ambush': return { nearness: 0.3, exposure: 1 - rel, stillness: 1, concealment: rel };
    case 'gather': return { exposure: 0.5 * (1 - a.cover), stillness: 0.3, nearness: 0.1 };
    case 'huddle': return { tending: 1, stillness: 0.6, company: 1 };
    case 'carry': return { tending: 1, exposure: 0.6, company: 1 };
    case 'burrow': return { tending: 1, stillness: 0.6, concealment: 1 };
    default: return {};
  }
}
/** How a feature lands on a body, a lens and what she wants: 0 (dreads it) .. 1 (seeks it). */
const APP: Record<Feat, (L: Record<string, number>, m: number, aff: number) => number> = {
  nearness: (L, m) => 0.5 * (1 - L.security!) + 0.5 * m, exposure: (L, _m) => 0.5 * (1 - L.security!) + 0.5 * (1 - L.anticipation!), speed: (_L, m) => m,
  stillness: (L, m) => 0.5 * L.reflexivity! + 0.5 * (1 - m), concealment: (L, _m) => 0.5 * L.skepticism! + 0.5 * (1 - L.openness!), height: (L, m) => 0.5 * m + 0.5 * (1 - L.anticipation!),
  company: (L, _m, a) => 0.35 * L.openness! + 0.15 * L.credulity! + 0.5 * a, tending: (_L, _m, a) => a,
};
/** How doing this act would feel to her now, -1..1, from what it asks and who she is. */
export function feel(w: NativeCivilization, p: NativePerson, act: string, L = lensOf(w, p) as Record<string, number>): number {
  const m = disposition(p, 'mobility'), aff = p.mind?.drive.aff ?? 0.5; let s = 0, n = 0; for (const [k, x] of Object.entries(featuresOf(w, p, act)) as [Feat, number][]) { s += x * (APP[k](L, m, aff) - 0.5) * 2; n += x; } return n > 0 ? s / n : 0;
}
/** Her lean toward an act beyond what it has fed her: the taste she has for it, and a craving if she has worn it and gone without. */
export function joyPull(w: NativeCivilization, p: NativePerson, act: string): number {
  if (!JOY.on || !p.joy) return 0; const j = p.joy, tol = j.tol[act] ?? 0, gone = missed(w, j, act);
  return JOY.W * ((j.t[act] ?? 0) + JOY.CRAVE * Math.max(0, tol - 0.3) * gone);
}
/** How far past her own habit she has gone without an act: 0 until three times her usual interval, 1 at six. */
const missed = (w: NativeCivilization, j: Joy, act: string) => c01(((w.ticks - (j.last[act] ?? w.ticks)) / Math.max(100, j.gap?.[act] ?? 400) - 3) / 3);
const joyOf = (p: NativePerson): Joy => (p.joy ??= { t: {}, tol: {}, last: {}, rec: [] });
/** She did the act, and fed or not: it felt some way, which moves her taste, wears the feel, eases her strain, and leaves a small event in her film. */
export function joyDone(w: NativeCivilization, p: NativePerson, act: string, fed: boolean, L?: Record<string, number>) {
  if (!JOY.on) return; const j = joyOf(p), v0 = feel(w, p, act, L), tol = j.tol[act] ?? 0, strain = c01(p.load ?? 0), ease = v0 > -0.3 ? JOY.RELIEF * strain : 0;
  const v = Math.max(-1, Math.min(1, v0 / (1 + tol) + JOY.OUTCOME * (fed ? 1 : -0.5) + ease)), age = p.bornAt === undefined ? 1e9 : w.ticks - p.bornAt, rate = JOY.LEARN * (age >= JOY.PUB0 && age < LEARNING_PERIOD ? JOY.PUBX : 1);
  j.t[act] = (j.t[act] ?? 0) + rate * (v - (j.t[act] ?? 0)); j.tol[act] = tol + JOY.TOL * (v0 > 0 ? 1 : 0.3) * (1 + 2 * strain); if (j.last[act] !== undefined) { const g = (j.gap ??= {}); g[act] = g[act] === undefined ? w.ticks - j.last[act]! : 0.7 * g[act]! + 0.3 * (w.ticks - j.last[act]!); } j.last[act] = w.ticks; j.rec.push([act, w.ticks]); if (j.rec.length > 12) j.rec.shift(); JSTATS.feels++;
  if (ease > 0 && p.load) p.load = Math.max(0, p.load - 0.5 * ease); (j.n ??= {})[act] = (j.n[act] ?? 0) + 1; if (j.births) (j.after ??= {})[act] = (j.after[act] ?? 0) + 1;
  if (Math.abs(v) > 0.1) { const q = (w.joyEv ??= []); q.push({ t: w.ticks, who: p.id, cause: v > 0 ? 'thrill' : 'dread', mag: Math.abs(v) * JOY.MAG, what: { act: VERB[act] ?? act } }); if (q.length > JOY.QMAX) q.splice(0, q.length - JOY.QMAX); }
}
/** What a turning event moves: the film by a step, the body's disposition, what she wants, how on guard she is, and whether the acts she was doing are marked against her. */
const TURNS: Record<string, { film: Record<string, number>; lean?: Record<string, number>; aff?: number; vig?: number; cond?: boolean }> = {
  maim: { film: { security: -0.25, anticipation: 0.25, skepticism: 0.12, openness: -0.12 }, lean: { mobility: -0.4, sensing: 0.3 }, vig: 0.6, cond: true },
  neardeath: { film: { security: -0.2, anticipation: 0.2, reflexivity: 0.1, openness: -0.08 }, lean: { mobility: -0.3, sensing: 0.25 }, vig: 0.55, cond: true },
  birth: { film: { anticipation: 0.15, security: -0.05, reflexivity: 0.04 }, lean: { mobility: -0.3 }, aff: 0.3, vig: 0.4 },
  childloss: { film: { security: -0.15, anticipation: 0.1, reflexivity: 0.1, openness: -0.05 }, lean: { mobility: -0.15 }, aff: 0.1, vig: 0.5 },
};
export function turn(w: NativeCivilization, p: NativePerson, kind: string, k: number, cap = 0.35) {
  const T = TURNS[kind]; if (!JOY.on || !T) return; const j = joyOf(p), tt = (j.turned ??= {}); if (['maim', 'neardeath'].includes(kind) && w.ticks - (tt[kind] ?? -1e9) < JOY.COOL) return; tt[kind] = w.ticks;
  const f = (p.film ??= {}); for (const [a, d] of Object.entries(T.film)) f[a] = Math.max(-cap, Math.min(cap, (f[a] ?? 0) + d * k));
  for (const [l, d] of Object.entries(T.lean ?? {})) lean(w, p, l as any, d * k);
  if (T.aff && p.mind) p.mind.drive.aff = c01(p.mind.drive.aff + T.aff * k);
  if (T.vig) { const wt = (p.watch ??= { v: 0.08, q: {}, n: {} }); wt.v = Math.max(wt.v, T.vig * Math.min(1, k)); }
  if (T.cond) for (const [act, t] of j.rec) if (w.ticks - t <= JOY.WINDOW) j.t[act] = Math.max(-1, (j.t[act] ?? 0) - 2.4 * 0.25 * k);
  JSTATS.turns[kind] = (JSTATS.turns[kind] ?? 0) + 1;
}
/** A child was born to her (the one who bore it turns most; each birth turns her less than the last), or one of hers died. */
export function lifeEvent(w: NativeCivilization, p: NativePerson, kind: 'birth' | 'childloss', bearer: boolean) {
  if (!JOY.on) return; const j = joyOf(p); if (kind === 'birth') { turn(w, p, 'birth', (bearer ? 1 : 0.4) * Math.pow(0.6, j.births ?? 0)); j.births = (j.births ?? 0) + 1; } else turn(w, p, 'childloss', 1);
}
/** Each ecology step: she is seen for what happened to her body (a wound that maims, a brush with death); the feel wears; strain from going without a worn act; and at the turn from child to adult the tastes harden. */
export function stepJoy(w: NativeCivilization, _tick: number) {
  if (!JOY.on) return;
  for (const p of w.people) { if (p.diedAt !== undefined) continue; const j = p.joy ?? (p.health !== undefined ? joyOf(p) : undefined); if (!j) continue; const h = p.health ?? 1;
    if (j.h !== undefined && j.h - h >= JOY.MAIM) turn(w, p, 'maim', Math.min(1.5, (j.h - h) / JOY.MAIM)); j.h = h;
    if (h < JOY.NEAR) j.low = Math.min(j.low ?? 1, h); else if (h >= 0.5 && j.low !== undefined) { turn(w, p, 'neardeath', 1 + (JOY.NEAR - j.low) / JOY.NEAR * 0.5); j.low = undefined; }
    let crave = 0; for (const k of Object.keys(j.tol)) { j.tol[k] = j.tol[k]! * JOY.TOLDECAY; const tol = j.tol[k]!; if (tol > 0.5) crave += (tol - 0.3) * missed(w, j, k); } if (crave > 0) { p.load = (p.load ?? 0) + JOY.WITHDRAW * Math.min(2, crave); j.craved = (j.craved ?? 0) + 1; JSTATS.withdrawals++; }
    if (!j.pub && p.bornAt !== undefined && w.ticks - p.bornAt >= JOY.PUB0) { j.pub = true; for (const k of Object.keys(j.t)) j.t[k] = Math.max(-1, Math.min(1, j.t[k]! * JOY.POLAR)); lean(w, p, 'mobility', 0.3 * (u(w, 'pub', p.id, 'm') - 0.5)); lean(w, p, 'flexibility', 0.3 * (u(w, 'pub', p.id, 'f') - 0.5)); JSTATS.grown++; } }
}
