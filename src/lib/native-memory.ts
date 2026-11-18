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
import { worthOf } from './native-ledger';
/** What a life keeps returning to is held longer: a trace is kept in proportion to how much its thing has fed and occupied the person, or how warm they are toward its person. The basin is the compression: what lies in it is kept, the rest goes first. (0: off) */
export const BASIN_KEEP = { v: 0 };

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
  if (BASIN_KEEP.v) a += BASIN_KEEP.v * Math.min(1, worthOf(p, ref) / 2 + Math.max(0, w.affinity?.[`${p.id}>${ref}`] ?? 0) / 3);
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
// ---- Held texts are chunks in the same memory --------------------------------------------------
// A person who holds a text holds it as a plot of episodes. Each episode is one slot until the text has been
// rehearsed (performed, or heard again): then runs of SPAN episodes are consolidated into one chunk, and runs of
// those into another, up to a depth their retention allows. So a text's cost falls with rehearsal and grows with
// length much more slowly than length does: what a person can hold is bounded by the number of chunks, not lines.
export const SPAN_BASE = 3, SPAN_RETENTION = 2, LEVEL_BASE = 1, LEVEL_RETENTION = 3, REHEARSAL_BASE = 3;
export const textRef = (id: string) => `text:${id}`;
export const spanOf = (retention: number) => SPAN_BASE + Math.round(SPAN_RETENTION * retention);
export const levelOf = (p: NativePerson, id: string, retention: number) =>
  Math.min(LEVEL_BASE + Math.floor(LEVEL_RETENTION * retention), Math.floor(Math.log1p(p.mem?.t[textRef(id)]?.n ?? 0) / Math.log(REHEARSAL_BASE)));
/** Slots a held text takes in this person's memory. */
export function textCost(p: NativePerson, t: { id: string; lines: readonly unknown[] }, retention: number): number {
  const lines = Math.max(1, (t.lines as readonly { th?: string }[]).filter(l => !l.th).length); // a line that follows from a theme is not held, it is worked out again in each telling
  return Math.max(1, Math.ceil(lines / Math.pow(spanOf(retention), levelOf(p, t.id, retention))));
}
/** Slots in use (words plus texts) and the person's capacity. */
export function memoryUse(w: NativeCivilization, p: NativePerson, byId: Map<string, { id: string; lines: readonly unknown[] }> = new Map((w.codex ?? []).map(t => [t.id, t]))) {
  const ret = lensOf(w, p).retention; let used = Object.keys(p.known).length + (p.skills?.length ?? 0);
  for (const id of p.texts ?? []) { const t = byId.get(id); if (t) used += textCost(p, t, ret); }
  return { used, cap: budgetOf(w, p) };
}
export function dropSkill(w: NativeCivilization, p: NativePerson, k: string, a: number) {
  p.skills = (p.skills ?? []).filter(x => x !== k); if (p.mem) delete p.mem.t[`skill:${k}`]; noteLife(w, 'lapse', p, a, undefined, `skill:${k}`);
}
export function dropText(w: NativeCivilization, p: NativePerson, id: string, a: number) {
  p.texts = (p.texts ?? []).filter(x => x !== id); if (p.mem) delete p.mem.t[textRef(id)]; if (p.reading) delete p.reading[id];
  noteLife(w, 'lapse', p, a, undefined, textRef(id));
}
/** Before a text is performed: if it has faded below this person's floor they no longer have it. */
export function recallText(w: NativeCivilization, p: NativePerson, id: string): boolean {
  if (!(p.texts ?? []).includes(id)) return false;
  if (!p.mem?.t[textRef(id)]) touch(w, p, textRef(id), SAL_FIRST);
  const a = activation(w, p, textRef(id)); if (a < floorOf(w, p)) { dropText(w, p, id, a); return false; }
  return true;
}

type Item = { kind: 'word' | 'text' | 'skill'; ref: string; c: number; a: number };
const itemsOf = (w: NativeCivilization, p: NativePerson, byId: Map<string, { id: string; lines: readonly unknown[] }>): Item[] => {
  const ret = lensOf(w, p).retention;
  return [...Object.keys(p.known).map(r => ({ kind: 'word' as const, ref: r, c: 1, a: activation(w, p, r) })),
    ...(p.skills ?? []).map(k => ({ kind: 'skill' as const, ref: k, c: 1, a: activation(w, p, `skill:${k}`) })),
    ...(p.texts ?? []).flatMap(id => { const t = byId.get(id); return t ? [{ kind: 'text' as const, ref: id, c: textCost(p, t, ret), a: activation(w, p, textRef(id)) }] : []; })];
};
const drop = (w: NativeCivilization, p: NativePerson, i: Item) => { if (i.kind === 'text') dropText(w, p, i.ref, i.a); else if (i.kind === 'skill') dropSkill(w, p, i.ref, i.a); else forget(w, p, i.ref, i.a); };
/** Free `need` slots for something new by dropping the weakest thing held (never `keep`); false if that is not enough. */
export function makeRoom(w: NativeCivilization, p: NativePerson, need: number, keep: string): boolean {
  const byId = new Map((w.codex ?? []).map(t => [t.id, t])), cap = budgetOf(w, p), items = itemsOf(w, p, byId); let used = items.reduce((x, i) => x + i.c, 0);
  for (const i of items.filter(x => x.ref !== keep).sort((x, y) => x.a - y.a)) { if (used + need <= cap) break; used -= i.c; drop(w, p, i); }
  return used + need <= cap;
}
/** Every BUDGET_EVERY contacts, anyone over their budget (words, practices and the chunks of the texts they hold) loses the weakest. */
export function enforceBudget(w: NativeCivilization) {
  if (w.ticks % BUDGET_EVERY !== 0) return;
  const byId = new Map((w.codex ?? []).map(t => [t.id, t]));
  for (const p of w.people) {
    if (p.diedAt !== undefined) continue;
    const cap = budgetOf(w, p), items = itemsOf(w, p, byId); let used = items.reduce((x, i) => x + i.c, 0); if (used <= cap) continue;
    for (const i of items.sort((x, y) => x.a - y.a)) { if (used <= cap) break; used -= i.c; drop(w, p, i); }
  }
}
void hash; void c01;
