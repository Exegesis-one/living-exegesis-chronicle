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
import { note } from './native-log';

/** Learning rate per occasion, strength from which an expectation counts as firm, occasions needed, inherited prior toward care, and how hard a surprise is remembered. */
export const ALPHA = 0.25, FIRM = 0.6, FIRM_N = 3, PRIOR = 0.5, PRIOR_CARE = 0.7, SAL_SURPRISE = 0.6;
/** Analogies she holds: pairs of causes of harm she takes for alike, firm ones only. */
export const analogiesOf = (p: NativePerson) => Object.entries(p.expect ?? {}).filter(([k, e]) => k.endsWith('>alike') && e.s >= ANALOGY_AT).map(([k]) => k.slice(0, -6));
export interface Expect { s: number; n: number; miss: number; last: number }
/** The latest firm expectation that was not met: what was expected (cue and outcome), when, the thing it was about, and the one who failed it. */
export interface Break { cue: string; outcome: string; tick: number; ref?: string; about?: string }
const RUNS = new WeakMap<object, Map<string, (string | number)[]>>();
export const expOf = (p: NativePerson) => (p.expect ??= {});
/** How much a person who expects harm from a cause (from a fable heard, or a wound lived) takes care against it: none at the prior, up to GUARD_MAX when she is sure. Switch for experiments. */
export const GUARD_MAX = 0.4;
export const flags = { guard: true, analogy: true };
/** Analogy: two harms told side by side in a fable are taken for alike (`a~b>alike`, the cues sorted). Once that is firm, what she fears of one she guards against in the other, at ANALOGY of the strength. */
export const ANALOGY = 0.7, ANALOGY_AT = 0.65;
export const alikeKey = (a: string, b: string) => `${a < b ? a : b}~${a < b ? b : a}`;
const ownGuard = (p: NativePerson, cause: string) => { const e = p.expect?.[`${cause}>harm`]; return e ? GUARD_MAX * Math.max(0, (e.s - PRIOR) / (1 - PRIOR)) : 0; };
export function guardOf(p: NativePerson, cause: string): number {
  if (!flags.guard) return 0; let best = ownGuard(p, cause); if (!flags.analogy || !p.expect) return best;
  for (const [k, e] of Object.entries(p.expect)) {
    if (!k.endsWith('>alike') || e.s < ANALOGY_AT) continue; const [a, b] = k.slice(0, -6).split('~'), other = a === cause ? b : b === cause ? a : undefined;
    if (other) best = Math.max(best, ownGuard(p, other) * ANALOGY * (e.s - PRIOR) / (1 - PRIOR));
  }
  return best;
}

/** One occasion of a cue, as a pure step on a person's expectation record (the live engine and the fold both use it). */
export function update(p: { expect?: Record<string, Expect> | undefined; broke?: Break | undefined }, tick: number, cue: string, outcome: string, met: boolean, opts: { ref?: string; about?: string; prior?: number } = {}) {
  const e = ((p.expect ??= {})[`${cue}>${outcome}`] ??= { s: opts.prior ?? PRIOR, n: 0, miss: 0, last: tick }), before = e.s, hit = met ? 1 : 0;
  e.s += ALPHA * (hit - e.s); e.n++; e.last = tick; if (!met) e.miss++;
  const surprise = Math.abs(hit - before), broke = !met && before >= FIRM && e.n >= FIRM_N;
  if (broke) p.broke = { cue, outcome, tick, ...(opts.ref ? { ref: opts.ref } : {}), ...(opts.about ? { about: opts.about } : {}) };
  return { surprise, broke };
}
/** One occasion of a cue, and whether its usual outcome came. Returns how surprising it was (0 to 1) and whether a firm expectation broke. */
export function occasion(w: NativeCivilization, p: NativePerson, cue: string, outcome: string, met: boolean, opts: { ref?: string; about?: string; prior?: number } = {}) {
  // A run of occasions that all came out as expected is one record with a count (a hit can never break an expectation, so nothing is reordered by merging them).
  const runs = (RUNS.get(w.inputs ??= []) ?? RUNS.set(w.inputs, new Map()).get(w.inputs)!), rk = `${p.id}|${cue}|${outcome}`, last = runs.get(rk);
  if (met && last && last[6] === (opts.ref ?? '') && last[7] === (opts.about ?? '') && last[8] === (opts.prior ?? -1)) { last[1] = w.ticks; last[9] = ((last[9] as number | undefined) ?? 1) + 1; }
  else { note(w, 'e', p.id, cue, outcome, met ? 1 : 0, opts.ref ?? '', opts.about ?? '', opts.prior ?? -1); if (met) runs.set(rk, w.inputs[w.inputs.length - 1]!); else runs.delete(rk); }
  const res = update(p, w.ticks, cue, outcome, met, opts);
  if (opts.ref && p.known[opts.ref] && res.surprise > 0.3) touch(w, p, opts.ref, SAL_SURPRISE * res.surprise); // what went against expectation is remembered harder
  return res;
}
/** How firmly this person goes into events expecting them to go one way or the other: the mean decidedness of what she has expectations about (0.3 before she has any). */
export function anticipationOf(p: NativePerson): number {
  const es = Object.values(p.expect ?? {}).filter(e => e.n >= 2); if (!es.length) return 0.3;
  return Math.max(0, Math.min(1, es.reduce((a, e) => a + Math.abs(2 * e.s - 1), 0) / es.length));
}
