// Expectation: nothing is taken in bare. Every event a person lives through is met by what she expected of it, and
// what she expects is learned from every earlier time (Rescorla and Wagner's error-driven learning, Friston's
// prediction error, here as an engine hypothesis). An expectation is a cue and what has followed it ("when he goes
// out, food comes home"; "when she holds me, I am fed"; "at this place, that animal is there"), with a strength that
// moves toward what happened each time. A child starts with a prior toward care from the ones who bore it (nursing is
// the first if-then), and an expectation that is firm and then not met is a break: it is remembered harder, it colours
// how the person reads the next events (the lens facet `anticipation`), and it is what a person has to say "not".
// Conditionals and the rest of the operators are meant to grow from the same record, so nothing here names them.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { touch } from './native-memory';

/** Learning rate per occasion, strength from which an expectation counts as firm, occasions needed, inherited prior toward care, and how hard a surprise is remembered. */
export const ALPHA = 0.25, FIRM = 0.6, FIRM_N = 3, PRIOR = 0.5, PRIOR_CARE = 0.7, SAL_SURPRISE = 0.6;
export interface Expect { s: number; n: number; miss: number; last: number }
/** The latest firm expectation that was not met: what was expected (cue and outcome), when, the thing it was about, and the one who failed it. */
export interface Break { cue: string; outcome: string; tick: number; ref?: string; about?: string }
export const expOf = (p: NativePerson) => (p.expect ??= {});

/** One occasion of a cue, and whether its usual outcome came. Returns how surprising it was (0 to 1) and whether a firm expectation broke. */
export function occasion(w: NativeCivilization, p: NativePerson, cue: string, outcome: string, met: boolean, opts: { ref?: string; about?: string; prior?: number } = {}) {
  const e = (expOf(p)[`${cue}>${outcome}`] ??= { s: opts.prior ?? PRIOR, n: 0, miss: 0, last: w.ticks }), before = e.s, hit = met ? 1 : 0;
  e.s += ALPHA * (hit - e.s); e.n++; e.last = w.ticks; if (!met) e.miss++;
  const surprise = Math.abs(hit - before), broke = !met && before >= FIRM && e.n >= FIRM_N;
  if (opts.ref && p.known[opts.ref] && surprise > 0.3) touch(w, p, opts.ref, SAL_SURPRISE * surprise); // what went against expectation is remembered harder
  if (broke) p.broke = { cue, outcome, tick: w.ticks, ...(opts.ref ? { ref: opts.ref } : {}), ...(opts.about ? { about: opts.about } : {}) };
  return { surprise, broke };
}
/** How firmly this person goes into events expecting them to go one way or the other: the mean decidedness of what she has expectations about (0.3 before she has any). */
export function anticipationOf(p: NativePerson): number {
  const es = Object.values(p.expect ?? {}).filter(e => e.n >= 2); if (!es.length) return 0.3;
  return Math.max(0, Math.min(1, es.reduce((a, e) => a + Math.abs(2 * e.s - 1), 0) / es.length));
}
