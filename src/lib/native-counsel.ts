// People ask one another how to deal with what is wrong with their days (default off, `COUNSEL.on`). When a way of hers answers a pressing problem poorly, she does not copy a
// neighbour at random: she goes to someone she thinks well of, whom she trusts, and who is known to have got on better. Whether she takes what is offered depends on how far she
// trusts the one who offers it and on her attachment and epistemic lens (skepticism and credulity). What she takes she then tries, and how it served her goes back into what she thinks of the one
// who advised her (trust held or failed; liking up or down). Every asking is a row, so the people have a history with each other that has consequences. Rates are this engine's posits, bounded.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { learnedOf } from './native-study';
import { traitOf } from './native-personality';
import { lensOf } from './native-inner';
export const COUNSEL = { on: false, KEEP: 6000, WARY: 0.52, REFUSE: 0.55, LIKE: 0.04 };
export type Outcome = 'took' | 'refused' | 'joined' | 'brought' | 'withheld' | 'misled';
export interface Counsel { id?: string; t: number; site: string; asker: string; advisor: string; domain: string; /** the pressing problem she took to them */ problem: string; outcome: Outcome; /** the way offered (its id, and its name as she heard it) */ offered?: string; name?: string; /** how the taking turned out against the way she had */ result?: 'better' | 'worse' | 'same' | 'misread'; /** how far the advisor stood from her in trust when she asked (0..1) */ trust: number }
export const counselOf = (w: NativeCivilization, id: string) => (w.counsel ?? []).filter(c => c.asker === id || c.advisor === id);
export const counselSourceId = (c: Counsel) => c.id ?? `counsel:${[c.t, c.asker, c.advisor, c.domain, c.problem, c.offered ?? c.name ?? ''].map(x => encodeURIComponent(String(x))).join(':')}`;
/** How far a listener takes an advisor's word: the mean of a Beta(1,1) prior updated by what held (o) and what failed (b). */
export function trustIn(w: NativeCivilization, a: string, b: string): number { const v = (w.trust ?? {})[`${a}>${b}`]; return v ? (v.o + 1) / (v.o + v.b + 2) : 0.5; }
const c01 = (x: number) => Math.max(0, Math.min(1, x));
export function noteCounsel(w: NativeCivilization, c: Counsel) { if (!COUNSEL.on) return; if (!c.id) c.id = counselSourceId(c); const a = (w.counsel ??= []); a.push(c); if (a.length > COUNSEL.KEEP) a.splice(0, a.length - COUNSEL.KEEP); }
/** What came of it: trust in the advisor held or failed, and liking moved. */
export function settleCounsel(w: NativeCivilization, c: Counsel, result: 'better' | 'worse' | 'same' | 'misread') {
  c.result = result; const tr = ((w.trust ??= {})[`${c.asker}>${c.advisor}`] ??= { o: 0, b: 0 }), aff = (w.affinity ??= {}), k = `${c.asker}>${c.advisor}`;
  if (result === 'better') { tr.o++; aff[k] = c01((aff[k] ?? 0) + COUNSEL.LIKE); } else if (result === 'worse' || result === 'misread') { tr.b++; aff[k] = c01((aff[k] ?? 0) - COUNSEL.LIKE * 1.5); }
}
/** Whom she goes to: among those here, weighted by how well she thinks of them, trusts them, and how much better their way answers than hers. */
export function pickAdvisor(w: NativeCivilization, p: NativePerson, here: NativePerson[], fitOf: (q: NativePerson) => number, mine: number, r: number): NativePerson | undefined {
  const aff = w.affinity ?? {}, ws = here.map(q => Math.max(0, 0.08 + (aff[`${p.id}>${q.id}`] ?? 0) * 1.2 + (trustIn(w, p.id, q.id) - 0.5) * 0.8 + Math.max(0, fitOf(q) - mine) * 1.5 + 0.25 * ((p.regard?.[q.id]?.est.smart ?? 0) + (p.regard?.[q.id]?.est.helpful ?? 0)) + 0.4 * learnedOf(q))), tot = ws.reduce((a, b) => a + b, 0); if (tot <= 0) return undefined;
  let x = r * tot; for (let i = 0; i < here.length; i++) { x -= ws[i]!; if (x <= 0) return here[i]; } return here[here.length - 1];
}
/** Will she take it from this one? Trust, disposition and epistemic lens all shape the wager. */
export const takes = (w: NativeCivilization, p: NativePerson, q: NativePerson, r: number, lens = lensOf(w, p)) => { const wary = (p.attach ?? 0.6) < COUNSEL.WARY ? 1.3 : 0.8; return r >= COUNSEL.REFUSE * (1 - trustIn(w, p.id, q.id)) * wary * (1 - 0.25 * (p.regard?.[q.id]?.est.honest ?? 0)) * (1 - 0.1 * traitOf(w, p, 'openness')) * (0.75 + 0.5 * lens.skepticism) * (1.25 - 0.5 * lens.credulity); };
