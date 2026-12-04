// Rules noticed (default off, `RULES.on`): the regularities a person finds in what she tries. Everyone notices some; how many, and how reliably, is her lens (acuity, openness, retention), and study (native-study.ts) is the same
// capacity fed faster. A trial of a changed form that bettered her way, or failed to, is a sample of "for this trouble, more of this helps" (or less); a trial of another material is a sample of what in the material answered the
// trouble (its dryness, strength, mass...). She keeps a signed estimate for each, and a rule is only as sure as it is consistent and has been seen. She USES it where she next meets the trouble: her small change moves the field the
// rule favours, the way it favours (instead of a blind step), and she chooses a material for the trouble by the properties her rules favour. Because a material rule is about the trouble and the properties, not the craft, it
// carries over: what she learned of floods in a dwelling guides her bridge, what she learned of loads in a road guides her pack-saddle (transfer by analogy, Gentner; Arthur on technology as recombination). Rules are told: a neighbour
// whose way she takes, and an author of a text she studies, give her theirs at a discount. Rates are this engine's posits.
// Scholarship (from memory): Gentner (structure-mapping and analogy), Arthur (the nature of technology), Henrich (cumulative culture), Tenenbaum (rational rules / Bayesian concept learning), Simon (satisficing search).
import type { NativeCivilization, NativePerson } from './native-civilization';
import { lensOf } from './native-inner';
import { hash } from './library';

export const RULES = { on: false, LR: 0.35, MAX: 36, ADOPT: 0.45, MINCONF: 0.2, GENERAL: 0.6, EXPLORE: 0.15, STATS: { trials: 0, wins: 0, guided: 0, guidedWins: 0, transfers: 0, adopted: 0, noticed: 0 } };
/** What she has found: for a trouble (p), a key ('f:domain:field' = more of this form helps, or 'm:property' = material with more of this helps), a signed estimate s in [-1, 1] of which way, how often seen (n), and the crafts it was found in (ds). */
export interface Rule { p: string; k: string; s: number; n: number; ds: string[] }
const c01 = (x: number) => Math.max(0, Math.min(1, x));
const u = (w: NativeCivilization, ...k: (string | number)[]) => (hash(`${w.descent.seed}:rule:${k.join(':')}`) % 100000) / 100000;
export const conf = (r: Rule) => Math.abs(r.s) * Math.min(1, r.n / 3);
/** How readily she sees a pattern: her eye, her openness to it, her memory for it, and a good deal more if she has gone to the texts. */
export function recognise(w: NativeCivilization, p: NativePerson): number { const L = lensOf(w, p); return c01(0.25 + 0.35 * L.acuity + 0.2 * L.openness + 0.15 * L.retention + 0.2 * (p.study ? Math.min(1, p.study.words / 60) : 0)); }
const touch = (p: NativePerson, prob: string, key: string, obs: number, d: string, lr: number): Rule => { const L = (p.rules ??= []); let r = L.find(x => x.p === prob && x.k === key); if (!r) { r = { p: prob, k: key, s: 0, n: 0, ds: [] }; L.push(r); RULES.STATS.noticed++; }
  r.s += lr * (obs - r.s); r.n++; if (!r.ds.includes(d)) { r.ds.push(d); if (r.ds.length > 4) r.ds.shift(); }
  if (L.length > RULES.MAX) { L.sort((a, b) => conf(b) - conf(a)); L.length = RULES.MAX; } return r; };
/** A trial of a changed form, and how it came out. */
export function noteForm(w: NativeCivilization, p: NativePerson, d: string, prob: string, field: string, dir: 1 | -1, ok: boolean, guided: boolean, tick: number) {
  RULES.STATS.trials++; if (ok) RULES.STATS.wins++; if (guided) { RULES.STATS.guided++; if (ok) RULES.STATS.guidedWins++; }
  if (u(w, 'nf', p.id, d, field, tick) < recognise(w, p)) touch(p, prob, `f:${d}:${field}`, ok ? dir : -0.5 * dir, d, RULES.LR);
}
/** A trial of another material: what in it answered the trouble or did not. */
export function noteMaterial(w: NativeCivilization, p: NativePerson, d: string, prob: string, from: Record<string, number>, to: Record<string, number>, ok: boolean, tick: number) {
  RULES.STATS.trials++; if (ok) RULES.STATS.wins++; if (u(w, 'nm', p.id, d, tick) >= recognise(w, p)) return;
  for (const k of Object.keys(to)) { const dl = (to[k] ?? 0) - (from[k] ?? 0); if (Math.abs(dl) > 0.12) { const o = (dl > 0 ? 1 : -1) * (ok ? 1 : -0.5); touch(p, prob, `m:${k}`, o, d, RULES.LR); touch(p, '*', `m:${k}`, o, d, RULES.LR * 0.7); } }
}
/** The change her rules favour for this trouble in this craft, if she is sure enough and not trying something else. */
export function guide(w: NativeCivilization, p: NativePerson, d: string, prob: string, tick: number): { field: string; dir: 1 | -1; conf: number } | undefined {
  if (!RULES.on || !p.rules?.length || u(w, 'ex', p.id, d, tick) < RULES.EXPLORE) return undefined; let best: Rule | undefined;
  for (const r of p.rules) if (r.p === prob && r.k.startsWith(`f:${d}:`) && conf(r) >= RULES.MINCONF && (!best || conf(r) > conf(best))) best = r;
  return best ? { field: best.k.split(':')[2]!, dir: best.s > 0 ? 1 : -1, conf: conf(best) } : undefined;
}
/** How well a material's properties suit what her rules say answers this trouble (counts a transfer when the rules come from another craft). */
export function propScore(p: NativePerson, prob: string, d: string, props: Record<string, number>): number {
  if (!RULES.on || !p.rules?.length) return 0; let s = 0, specific = false;
  for (const r of p.rules) if (r.p === prob && r.k.startsWith('m:') && conf(r) >= RULES.MINCONF) { specific = true; s += r.s * Math.min(1, r.n / 3) * ((props[r.k.slice(2)] ?? 0.5) - 0.5); }
  // nothing specific to this trouble: what has generally answered troubles, from every craft she has tried (this is what carries over)
  let general = 0, away = false; for (const r of p.rules) if (r.p === '*' && r.k.startsWith('m:') && conf(r) >= RULES.MINCONF) { general += RULES.GENERAL * r.s * Math.min(1, r.n / 3) * ((props[r.k.slice(2)] ?? 0.5) - 0.5); if (r.ds.some(x => x !== d)) away = true; }
  if (!specific && general !== 0 && away) RULES.STATS.transfers++; return specific ? s : s + general;
}
/** She has had a rule from another, at a discount, as far as she trusts them and is able to take it in. */
export function adopt(w: NativeCivilization, a: NativePerson, b: NativePerson, trust: number, tick: number, only?: string) {
  if (!RULES.on || !b.rules?.length) return; const take = RULES.ADOPT * trust * recognise(w, a); let got = 0;
  for (const r of [...b.rules].sort((x, y) => conf(y) - conf(x))) { if (got >= 2 || conf(r) < 0.4 || (only && !r.k.includes(only))) continue; if (u(w, 'ad', a.id, b.id, r.p, r.k, tick) >= take) continue;
    const mine = (a.rules ??= []).find(x => x.p === r.p && x.k === r.k); if (mine) { mine.s += take * (r.s - mine.s); mine.n = Math.max(mine.n, 1); } else { a.rules.push({ p: r.p, k: r.k, s: r.s * 0.7, n: 1, ds: [...r.ds] }); if (a.rules.length > RULES.MAX) { a.rules.sort((x, y) => conf(y) - conf(x)); a.rules.length = RULES.MAX; } }
    got++; RULES.STATS.adopted++; }
}
