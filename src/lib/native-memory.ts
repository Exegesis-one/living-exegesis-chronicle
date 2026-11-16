// A person's knowledge as a sparse associative network, with a budget. Each known word has a trace (uses, last use,
// salience); words said together are linked (Hebbian, strengthened each time they co-occur); a word's activation is
// its salience and use, less the time since it was last used, plus what its linked neighbours lend it (spreading
// activation). Salient moments (a first meeting, a form that was misread, a wound) are the knots: consolidated, so
// they decay slowly. A word whose activation falls below the person's threshold is forgotten and must be learned
// again from someone; over budget, the weakest go first. The threshold and the budget come from the retention
// facet of the lens. This is simulated, lossy, in-world memory (the 'Mind' tier of docs/ontology/compression-
// architecture.md); it is not engine storage compression. Rates are bounded engine hypotheses.
// Draws come from their own hash stream, so the contact history this listens to keeps its order.
import { hash } from './library';
import type { NativeCivilization, NativePerson } from './native-civilization';
import { lensOf } from './native-inner';
import { noteLife } from './native-power';

export interface Trace { last: number; n: number; sal: number }
export interface PersonMemory { t: Record<string, Trace>; link: Record<string, number> }

/** Activation lost per tick since last use (scaled down by salience), the floor under which a word is forgotten (retention lowers it), the budget of words a person can hold, and how often the budget is enforced. */
export const DECAY = 0.0004, FORGET_FLOOR = -0.35, BUDGET_BASE = 200, BUDGET_RETENTION = 300, BUDGET_EVERY = 96;
/** Salience of a first meeting, a misread form, an ordinary success; Hebbian step; spread from linked neighbours. */
export const SAL_FIRST = 0.5, SAL_MISREAD = 0.3, SAL_PLAIN = 0.05, HEBB = 0.15, SPREAD = 0.3;
const pk = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);
const c01 = (x: number) => Math.max(0, Math.min(1, x));

export const memOf = (p: NativePerson): PersonMemory => (p.mem ??= { t: {}, link: {} });
/** Copy for a working world: traces are replaced, never edited in the input. */
export const cloneMem = (m: PersonMemory | undefined): PersonMemory | undefined => m && { t: Object.fromEntries(Object.entries(m.t).map(([k, v]) => [k, { ...v }])), link: { ...m.link } };

export function touch(w: NativeCivilization, p: NativePerson, ref: string, sal: number) {
  const m = memOf(p), t = m.t[ref];
  m.t[ref] = { last: w.ticks, n: (t?.n ?? 0) + 1, sal: Math.max(t?.sal ?? 0, sal) };
}
/** Words said together grow linked. */
export function link(p: NativePerson, a: string, b: string) { const m = memOf(p), k = pk(a, b); m.link[k] = Math.min(2, (m.link[k] ?? 0) + HEBB); }

export function activation(w: NativeCivilization, p: NativePerson, ref: string, context: readonly string[] = []): number {
  const t = p.mem?.t[ref]; if (!t) return 0.3; // known before any trace was kept: treated as just met
  let a = t.sal + 0.35 * Math.log1p(t.n) - DECAY * (w.ticks - t.last) * (1 - 0.7 * t.sal);
  for (const c of context) if (c !== ref) a += SPREAD * (p.mem?.link[pk(ref, c)] ?? 0);
  return a;
}
const floorOf = (w: NativeCivilization, p: NativePerson) => FORGET_FLOOR - 0.5 * lensOf(w, p).retention;
export const budgetOf = (w: NativeCivilization, p: NativePerson) => Math.round(BUDGET_BASE + BUDGET_RETENTION * lensOf(w, p).retention);

function forget(w: NativeCivilization, p: NativePerson, ref: string, a: number) {
  delete p.known[ref]; if (p.mem) delete p.mem.t[ref];
  noteLife(w, 'lapse', p, a, undefined, ref);
}
/** Before a word is used: if it has faded below this person's floor they no longer have it. */
export function recallOrForget(w: NativeCivilization, p: NativePerson, ref: string, context: readonly string[]): boolean {
  if (!p.known[ref]) return false;
  if (!p.mem?.t[ref]) touch(w, p, ref, SAL_FIRST); // learned some other way (context, a told story, founding): its clock starts now
  const a = activation(w, p, ref, context);
  if (a < floorOf(w, p)) { forget(w, p, ref, a); return false; }
  return true;
}
/** Every BUDGET_EVERY contacts, anyone over their budget loses the weakest words. */
export function enforceBudget(w: NativeCivilization) {
  if (w.ticks % BUDGET_EVERY !== 0) return;
  for (const p of w.people) {
    if (p.diedAt !== undefined) continue;
    const refs = Object.keys(p.known), cap = budgetOf(w, p); if (refs.length <= cap) continue;
    const ranked = refs.map(r => [r, activation(w, p, r)] as const).sort((x, y) => x[1] - y[1]);
    for (const [r, a] of ranked.slice(0, refs.length - cap)) forget(w, p, r, a);
  }
}
void hash; void c01;
