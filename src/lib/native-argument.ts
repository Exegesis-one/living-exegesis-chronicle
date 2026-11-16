// Language games for arguing about shared texts. When two who hold a text read a line differently, one proposes a
// way of settling it. The ways are few and each works only where its conditions hold: DEFER (the one with more
// standing, counted from disputes won, is followed), CITE (both go back to the text itself; works as far as either
// remembers it), COUNT (the readers at the site are counted and the majority reading taken; needs three). A way that
// settles a dispute is kept with its record (n tried, ok settled), taught to whoever is argued with, and a sequence
// that worked (try one, then the other) is kept as one way. Nothing assigns which way wins: that depends on
// memory, how many people live together and who has standing. A way most of a village holds and that mostly works
// becomes a rule there; a reflexive holder may set the rule down as a law text, which children learn early and
// which the next dispute is settled by without discovery or refusal. Rates are bounded engine hypotheses (the idea of
// language games is Wittgenstein's; selection by success is as in the convention games of Steels).
import { hash, rng } from './library';
import type { NativeCivilization, NativePerson } from './native-civilization';
import { lensOf } from './native-inner';
import { readingOf, canonOf, sameDev, type CodexText, type LineDev } from './native-codex';

export const MOVES = ['defer', 'cite', 'count'] as const;
export const DISCOVER = 0.35, RULE_SHARE = 0.6, RULE_RATE = 0.5, RULE_USES = 12, RULE_END_SHARE = 0.3, RULE_EVERY = 32, CHAIN_AT = 1;
export interface Game { n: number; ok: number }
export interface Rule { id: string; move: string; siteId: string; tick: number; until?: number; uses: number; ok: number }

const rate = (g?: Game) => ((g?.ok ?? 0) + 1) / ((g?.n ?? 0) + 2);
export const repertoire = (p: NativePerson) => (p.argue ??= {});
const sig = (l: { order: string; form: string[] }, d?: LineDev) => d?.x ? 'x' : `${d?.o ?? l.order}|${(d?.f ?? l.form).join(' ')}`;

/** Try one way on one line. Returns whether the two now hold the same reading. */
function apply(w: NativeCivilization, move: string, a: NativePerson, b: NativePerson, t: CodexText, i: number, r: () => number): boolean {
  const l = t.lines[i]!, ra = readingOf(a, t.id), rb = readingOf(b, t.id), la = lensOf(w, a), lb = lensOf(w, b);
  const adopt = (p: NativePerson, d?: LineDev) => { const rd = readingOf(p, t.id); if (d) rd[i] = { ...d }; else delete rd[i]; };
  if (move === 'defer') {
    const sa = (a.canon?.wins ?? 0) + (a.bornAt === undefined ? 1 : 0), sb = (b.canon?.wins ?? 0) + (b.bornAt === undefined ? 1 : 0);
    if (sa === sb) return false;
    const [win, lose] = sa > sb ? [a, b] : [b, a]; adopt(lose, readingOf(win, t.id)[i]); canonOf(win).wins = (win.canon?.wins ?? 0) + 1; return true;
  }
  if (move === 'cite') {
    if (r() >= 1 - (1 - la.retention) * (1 - lb.retention)) return false;
    adopt(a); adopt(b); return true;
  }
  if (move === 'count') {
    const at = w.people.filter(p => p.diedAt === undefined && p.siteId === a.siteId && p.texts?.includes(t.id)); if (at.length < 3) return false;
    const tally = new Map<string, { n: number; d?: LineDev }>(); for (const p of at) { const d = p.reading?.[t.id]?.[i], k = sig(l, d); const c = tally.get(k) ?? { n: 0, ...(d ? { d } : {}) }; c.n++; tally.set(k, c); }
    const top = [...tally.values()].sort((x, y) => y.n - x.n); if (top[1] && top[0]!.n === top[1].n) return false;
    adopt(a, top[0]!.d); adopt(b, top[0]!.d); return true;
  }
  return false;
}
const run = (w: NativeCivilization, key: string, a: NativePerson, b: NativePerson, t: CodexText, i: number, r: () => number) => {
  for (const m of key.split('+')) { if (apply(w, m, a, b, t, i, r)) return true; if (sameDev(t.lines[i]!, readingOf(a, t.id)[i], readingOf(b, t.id)[i])) return true; }
  return false;
};

const lawKey = (w: NativeCivilization, a: NativePerson, b: NativePerson, t: CodexText) => {
  const laws = (w.codex ?? []).filter(x => x.kind === 'law' && x.rule && a.texts?.includes(x.id) && b.texts?.includes(x.id));
  return laws.map(x => x.rule!).sort((x, y) => rate(repertoire(a)[y]) - rate(repertoire(a)[x]))[0]; void t;
};

/** Settle one disputed line between two readers; false if they could not. */
export function settle(w: NativeCivilization, a: NativePerson, b: NativePerson, t: CodexText, i: number, r: () => number): boolean {
  const ga = repertoire(a), gb = repertoire(b), la = lensOf(w, a), law = lawKey(w, a, b, t);
  let key = law ?? Object.keys(ga).sort((x, y) => rate(ga[y]) * (0.9 + 0.2 * r()) - rate(ga[x]) * (0.9 + 0.2 * r()))[0];
  if (!key) {
    if (r() >= DISCOVER) return false;
    const pool = [{ m: 'defer', w: 1 }, { m: 'cite', w: 0.4 + la.reflexivity + la.skepticism }, { m: 'count', w: 0.4 + la.openness }]; let x = r() * pool.reduce((s, p) => s + p.w, 0);
    key = pool.find(p => (x -= p.w) <= 0)?.m ?? 'defer';
  }
  // The other takes it up if it is the law, or in proportion to how open and trusting they are.
  const lb = lensOf(w, b);
  if (!law && !gb[key] && r() >= lb.openness * (0.3 + 0.7 * lb.credulity)) return false;
  let ok = run(w, key, a, b, t, i, r), used = key;
  // A failed way is followed by the best other one; if that works, the pair is kept as one way.
  if (!ok) { const alt = Object.keys(ga).filter(k => k !== key && !key.split('+').includes(k)).sort((x, y) => rate(ga[y]) - rate(ga[x]))[0] ?? MOVES.filter(m => !key.split('+').includes(m))[Math.floor(r() * 2)];
    if (alt && alt.length && !alt.includes('+') && !key.includes('+')) { ok = run(w, alt, a, b, t, i, r); if (ok) { used = `${key}+${alt}`; if (!ga[used]) ga[used] = { n: 0, ok: 0 }; } } }
  for (const [p, g] of [[a, ga], [b, gb]] as const) { const e = (g[used] ??= { n: 0, ok: 0 }); e.n++; if (ok) e.ok++; void p; }
  if (ok) for (const k of used.split('+')) if (!gb[k]) gb[k] = { n: 0, ok: 0 };
  if (law) for (const x of w.rules ?? []) if (x.move === law && !x.until && x.siteId === a.siteId) { x.uses++; if (ok) x.ok++; }
  return ok;
}

/** A way most of a village holds and that mostly works becomes its rule; it lapses when the village drops it. */
export function formRules(w: NativeCivilization) {
  if (w.ticks % RULE_EVERY !== 0) return;
  const alive = w.people.filter(p => p.diedAt === undefined), rules = (w.rules ??= []);
  for (const s of w.sites) {
    const here = alive.filter(p => p.siteId === s.id); if (here.length < 4) continue;
    const moves = new Set(here.flatMap(p => Object.keys(p.argue ?? {})));
    for (const m of moves) {
      const hold = here.filter(p => (p.argue?.[m]?.n ?? 0) >= 3), n = hold.reduce((a, p) => a + p.argue![m]!.n, 0), ok = hold.reduce((a, p) => a + p.argue![m]!.ok, 0), share = hold.length / here.length;
      const cur = rules.find(x => x.siteId === s.id && x.move === m && !x.until);
      if (cur && share < RULE_END_SHARE) cur.until = w.ticks;
      else if (!cur && share >= RULE_SHARE && n >= RULE_USES && ok / n >= RULE_RATE) {
        rules.push({ id: `rule:${w.ticks}:${s.id}:${m}`, move: m, siteId: s.id, tick: w.ticks, uses: 0, ok: 0 });
        w.records.push({ id: `rule:${w.ticks}:${s.id}:${m}`, parents: [s.id, ...hold.slice(0, 3).map(p => p.id)], step: w.ticks, domain: 'usage', process: `a way of settling disputes over texts became a rule (${m})`,
          parts: ['template', 'tether'], values: { share, rate: ok / n }, reason: 'Most of a village has come to settle disputes about their texts one way and it mostly works, so it is what is done there.' });
      }
    }
  }
}

/** A reflexive holder of a way that is a rule where she lives sets it down as a law text (no lines; it names the way). */
export function composeLaw(w: NativeCivilization, a: NativePerson, r: () => number): CodexText | undefined {
  if (lensOf(w, a).reflexivity < 0.35) return;
  const rule = (w.rules ?? []).find(x => !x.until && x.siteId === a.siteId && (a.argue?.[x.move]?.n ?? 0) >= 3 && !(w.codex ?? []).some(t => t.kind === 'law' && t.rule === x.move && t.siteId === a.siteId));
  if (!rule || r() >= 0.5) return;
  return { id: `text:${w.ticks}:${a.id}`, kind: 'law', author: a.id, tick: w.ticks, siteId: a.siteId, lines: [], rule: rule.move, performed: 0, taught: 0 };
}

/** Hearing a law: the way goes into the hearer's own repertoire with a little standing, as far as they trust it. */
export function hearLaw(w: NativeCivilization, h: NativePerson, t: CodexText, r: () => number): number {
  const lens = lensOf(w, h); canonOf(h).law = (h.canon?.law ?? 0) + (h.bornAt !== undefined ? 2 : 1);
  if (!t.rule || r() >= 0.5 + 0.5 * lens.credulity) return 0;
  const g = repertoire(h); let taught = 0;
  for (const m of t.rule.split('+')) if (!g[m]) { g[m] = { n: 2, ok: 1 }; taught++; }
  return taught;
}

export interface ArgumentReport { users: number; moves: { move: string; holders: number; n: number; ok: number }[]; rules: number; liveRules: number; laws: number; sitesWithRule: number; dominant: Record<string, string>; chains: number }
export function argumentReport(w: NativeCivilization): ArgumentReport {
  const alive = w.people.filter(p => p.diedAt === undefined), agg = new Map<string, { holders: number; n: number; ok: number }>();
  for (const p of alive) for (const [m, g] of Object.entries(p.argue ?? {})) { const e = agg.get(m) ?? { holders: 0, n: 0, ok: 0 }; e.holders++; e.n += g.n; e.ok += g.ok; agg.set(m, e); }
  const moves = [...agg.entries()].map(([move, v]) => ({ move, ...v })).sort((x, y) => y.n - x.n);
  const dominant: Record<string, string> = {};
  for (const s of w.sites) { const here = alive.filter(p => p.siteId === s.id), tally = new Map<string, number>(); for (const p of here) for (const [m, g] of Object.entries(p.argue ?? {})) tally.set(m, (tally.get(m) ?? 0) + g.n); const top = [...tally.entries()].sort((x, y) => y[1] - x[1])[0]; if (top) dominant[s.id] = top[0]; }
  const rules = w.rules ?? [];
  return { users: alive.filter(p => Object.keys(p.argue ?? {}).length).length, moves, rules: rules.length, liveRules: rules.filter(x => !x.until).length, laws: (w.codex ?? []).filter(t => t.kind === 'law').length, sitesWithRule: new Set(rules.filter(x => !x.until).map(x => x.siteId)).size, dominant, chains: moves.filter(m => m.move.includes('+')).length };
}
void hash; void rng;
