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
import { readingOf, canonOf, bump, sameDev, textId, type CodexText, type LineDev } from './native-codex';
import { note } from './native-log';
import { willOf, resentOf } from './native-psyche';
import { slight } from './native-grievance';
import { recordReasonAct } from './native-reasons';

import { lawKept } from './native-keeps';
export const LOGIC = ['defer', 'cite', 'count'] as const, RHETORIC = ['tell', 'ethos', 'pathos', 'coalition'] as const, MOVES = [...LOGIC, ...RHETORIC] as const;
export const isRhetoric = (m: string) => (RHETORIC as readonly string[]).includes(m);
export const DISCOVER = 0.35, RULE_SHARE = 0.6, RULE_RATE = 0.5, RULE_USES = 12, RULE_END_SHARE = 0.3, RULE_EVERY = 32, CHAIN_AT = 1;
export interface Game { n: number; ok: number }
export interface Rule { id: string; move: string; siteId: string; tick: number; until?: number; uses: number; ok: number; excused?: Record<string, number> }
/** The kinds of reason a person can give for not following a rule, grouped by the habit of inference they belong to. */
export const JUSTIFY = { precedent: 'evidence', agreement: 'evidence', standing: 'authority', plea: 'feeling' } as const;
export type Justification = keyof typeof JUSTIFY;
export const HABIT_OF: Record<string, 'evidence' | 'authority' | 'feeling'> = { cite: 'evidence', count: 'evidence', defer: 'authority', ethos: 'authority', tell: 'feeling', pathos: 'feeling', coalition: 'feeling' };

const rate = (g?: Game) => ((g?.ok ?? 0) + 1) / ((g?.n ?? 0) + 2);
/** The inferences a person is accustomed to, read off what she has actually used and how it has worked for her: going back to the evidence (cite, count), deferring to standing (defer, ethos), or being moved by story and feeling (tell, pathos, coalition). Shares sum to 1; a person with no history has no habit. */
export function habitOf(p: NativePerson): Record<'evidence' | 'authority' | 'feeling', number> {
  const h = { evidence: 0, authority: 0, feeling: 0 };
  for (const [k, g] of Object.entries(p.argue ?? {})) for (const m of k.split('+')) if (HABIT_OF[m]) h[HABIT_OF[m]!] += g.n * rate(g) / k.split('+').length;
  const t = h.evidence + h.authority + h.feeling; if (t <= 0) return { evidence: 1 / 3, authority: 1 / 3, feeling: 1 / 3 };
  return { evidence: h.evidence / t, authority: h.authority / t, feeling: h.feeling / t };
}
/** Add to one of a person's argument-game records (creating it), and record that. */
const game = (w: NativeCivilization, p: NativePerson, key: string, dn: number, dok: number) => { const e = (repertoire(p)[key] ??= { n: 0, ok: 0 }); e.n += dn; e.ok += dok; note(w, 'g', p.id, key, dn, dok); };
export const repertoire = (p: NativePerson) => (p.argue ??= {});
const sig = (l: { order: string }, d?: LineDev) => d?.x ? 'x' : `${d?.o ?? l.order}|${d?.m ? 'm' : ''}`;

/** Try one way on one line. Returns whether the two now hold the same reading. */
function apply(w: NativeCivilization, move: string, a: NativePerson, b: NativePerson, t: CodexText, i: number, r: () => number): boolean {
  const l = t.lines[i]!, la = lensOf(w, a), lb = lensOf(w, b);
  const adopt = (p: NativePerson, d?: LineDev) => { const rd = readingOf(p, t.id); if (d) rd[i] = { ...d }; else delete rd[i]; };
  if (move === 'defer') {
    const sa = (a.canon?.wins ?? 0) + (a.bornAt === undefined ? 1 : 0), sb = (b.canon?.wins ?? 0) + (b.bornAt === undefined ? 1 : 0);
    if (sa === sb) return false;
    const [win, lose] = sa > sb ? [a, b] : [b, a]; adopt(lose, readingOf(win, t.id)[i]); bump(w, win, 'wins', 1); return true;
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
  // Rhetoric advances the proposer's own reading: the hearer is moved (or not), nothing is agreed on.
  const win = (p: NativePerson) => { bump(w, p, 'wins', 1); };
  const carry = () => { adopt(b, readingOf(a, t.id)[i]); win(a); return true; };
  if (move === 'tell') {
    const n = Math.max(0, ...(a.texts ?? []).map(id => (w.codex ?? []).find(x => x.id === id && x.kind !== 'law')?.lines.length ?? 0));
    if (r() >= (0.1 + 0.07 * Math.min(10, n)) * (0.4 + 0.6 * lb.credulity) * (1 - 0.6 * lb.skepticism)) return false;
    bump(w, b, 'myth', 1); return carry();
  }
  if (move === 'ethos') {
    const warm = Math.max(0, w.affinity?.[`${b.id}>${a.id}`] ?? 0);
    return r() < (0.08 + 0.6 * warm + 0.08 * Math.min(4, a.canon?.wins ?? 0)) * (0.5 + 0.5 * lb.openness) && carry();
  }
  if (move === 'pathos') {
    if (r() < (0.1 + 0.5 * (1 - lb.security) + 0.3 * Math.max(0, -(b.mood ?? 0))) * (1 - 0.5 * lb.skepticism)) return carry();
    if (lb.skepticism > 0.4) slight(w, b, a.id, 0.06, l.agent); // a hearer who sees through it holds it against the speaker
    return false;
  }
  if (move === 'coalition') {
    const at = w.people.filter(p => p.diedAt === undefined && p.siteId === a.siteId && p.id !== a.id && p.id !== b.id && p.texts?.includes(t.id));
    const aff = (x: NativePerson, y: NativePerson) => w.affinity?.[`${x.id}>${y.id}`] ?? 0;
    const sa = at.filter(p => aff(p, a) > aff(p, b)).length, sb = at.length - sa;
    if (sa + sb < 2 || sa === sb) return false;
    if (sa > sb) return carry(); adopt(a, readingOf(b, t.id)[i]); win(b); return true;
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

/** A person who would settle this her own way, against the law, gives a reason. Her reason is whichever she has to give and is used to giving; the other takes it as far as it is the kind of reason they are used to, and a kind that has been accepted before against this rule (three times) is accepted as a standing exception. Returns the kind accepted. */
function justify(w: NativeCivilization, a: NativePerson, b: NativePerson, t: CodexText, i: number, rule: Rule | undefined, r: () => number): Justification | undefined {
  const l = t.lines[i]!, la = lensOf(w, a), lb = lensOf(w, b), ha = habitOf(a), hb = habitOf(b), wins = (p: NativePerson) => p.canon?.wins ?? 0;
  const mine = readingOf(a, t.id)[i], at = w.people.filter(p => p.diedAt === undefined && p.siteId === a.siteId && p.texts?.includes(t.id));
  const have: Justification[] = [];
  if ((a.texts ?? []).some(id => id !== t.id && (w.codex ?? []).some(x => x.id === id && x.kind !== 'law' && x.lines.some(m => m.class === l.class && m.order !== (mine?.o ?? l.order))))) have.push('precedent');
  if (at.filter(p => sig(l, p.reading?.[t.id]?.[i]) === sig(l, mine)).length >= 3) have.push('agreement');
  if (wins(a) > wins(b)) have.push('standing');
  if ((a.mood ?? 0) < 0 || la.security < 0.4) have.push('plea');
  if (!have.length) return;
  const why = have.sort((x, y) => ha[JUSTIFY[y]] - ha[JUSTIFY[x]])[0]!, kind = JUSTIFY[why];
  const standing = (rule?.excused?.[why] ?? 0) >= 3;
  const p = standing ? 0.9 : (0.15 + 0.6 * hb[kind]) * (kind === 'feeling' ? 1 - 0.5 * lb.skepticism : 1);
  if (r() >= p) return;
  if (rule) (rule.excused ??= {})[why] = (rule.excused[why] ?? 0) + 1;
  return why;
}

/** Settle one disputed line between two readers; false if they could not. */
export function settle(w: NativeCivilization, a: NativePerson, b: NativePerson, t: CodexText, i: number, r: () => number): boolean {
  const ga = repertoire(a), gb = repertoire(b), la = lensOf(w, a), law = lawKey(w, a, b, t);
  const before = JSON.stringify(readingOf(b, t.id)[i] ?? null), topic = { kind: 'concept' as const, ref: `text:${t.id}:${i}` };
  const will = willOf(w, a), bias = (m: string) => m.split('+').some(isRhetoric) ? 0.8 + 0.6 * will : 1.2 - 0.6 * will;
  const own = Object.keys(ga).sort((x, y) => rate(ga[y]) * bias(y) * (0.9 + 0.2 * r()) - rate(ga[x]) * bias(x) * (0.9 + 0.2 * r()))[0];
  let key = law ?? own, excused: Justification | undefined;
  // Her own way is better than the law by her own record: she may give a reason for going her own way.
  if (law && own && own !== law && rate(ga[own]) > rate(ga[law]) * 1.2) { excused = justify(w, a, b, t, i, (w.rules ?? []).find(x => x.move === law && !x.until && x.siteId === a.siteId), r); if (excused) key = own; }
  if (!key) {
    if (r() >= DISCOVER) return false;
    const long = Math.max(0, ...(a.texts ?? []).map(id => (w.codex ?? []).find(x => x.id === id && x.kind !== 'law')?.lines.length ?? 0));
    const pool = [{ m: 'defer', w: 1 }, { m: 'cite', w: 0.4 + la.reflexivity + la.skepticism }, { m: 'count', w: 0.4 + la.openness },
      { m: 'tell', w: 0.2 + 0.5 * la.reflexivity + (long >= 3 ? 0.5 : 0) }, { m: 'ethos', w: 0.2 + 0.6 * la.security }, { m: 'pathos', w: 0.15 + resentOf(a) + will }, { m: 'coalition', w: 0.2 + 0.5 * la.openness + 0.3 * will }]; let x = r() * pool.reduce((s, p) => s + p.w, 0);
    key = pool.find(p => (x -= p.w) <= 0)?.m ?? 'defer';
  }
  // The other takes it up if it is the law, or in proportion to how open and trusting they are.
  const lb = lensOf(w, b);
  const rhet = key.split('+').some(isRhetoric);
  if (!law && !rhet && !gb[key] && r() >= lb.openness * (0.3 + 0.7 * lb.credulity)) return false;
  let ok = run(w, key, a, b, t, i, r), used = key;
  // A failed way is followed by the best other one; if that works, the pair is kept as one way.
  if (!ok) { const alt = Object.keys(ga).filter(k => k !== key && !key.split('+').includes(k)).sort((x, y) => rate(ga[y]) - rate(ga[x]))[0] ?? (() => { const rest = MOVES.filter(m => !key.split('+').includes(m)); return rest[Math.floor(r() * rest.length)]; })();
    if (alt && alt.length && !alt.includes('+') && !key.includes('+')) { ok = run(w, alt, a, b, t, i, r); if (ok) { used = `${key}+${alt}`; if (!ga[used]) game(w, a, used, 0, 0); } } }
  const usedRhet = used.split('+').some(isRhetoric);
  for (const p of usedRhet ? [a] : [a, b]) game(w, p, used, 1, ok ? 1 : 0);
  recordReasonAct(w, a.id, b.id, 'challenge', topic, [t.id], w.ticks, 0.65);
  recordReasonAct(w, a.id, b.id, excused === 'precedent' ? 'counterexample' : 'reason', topic, [t.id], w.ticks, ok ? 0.75 : 0.45);
  if (ok && before !== JSON.stringify(readingOf(b, t.id)[i] ?? null)) recordReasonAct(w, b.id, a.id, 'revision', topic, [t.id], w.ticks, 0.8);
  // Logic is agreed on, so the other holds it too; a persuaded hearer may take the trick up.
  if (ok) for (const k of used.split('+')) if (!gb[k] && (!isRhetoric(k) || r() < 0.3 * lb.openness)) game(w, b, k, 0, 0);
  if (law) for (const x of w.rules ?? []) if (x.move === law && !x.until && x.siteId === a.siteId) { x.uses++; if (ok && !excused) x.ok++; }
  if (excused) w.records.push({ id: `excuse:${w.ticks}:${a.id}:${b.id}`, parents: [a.id, b.id, t.id], step: w.ticks, domain: 'usage', process: `a rule set aside with a reason (${excused})`, parts: ['template', 'tether'], values: {}, reason: 'She would settle it her own way against the village rule, gave a reason of a kind the other is used to, and it was allowed.' });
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
      if (cur && share < RULE_END_SHARE && !lawKept(w, s.id, m)) cur.until = w.ticks;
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
  return { id: textId(w, a.id), kind: 'law', author: a.id, tick: w.ticks, siteId: a.siteId, lines: [], rule: rule.move, performed: 0, taught: 0 };
}

/** Hearing a law: the way goes into the hearer's own repertoire with a little standing, as far as they trust it. */
export function hearLaw(w: NativeCivilization, h: NativePerson, t: CodexText, r: () => number): number {
  const lens = lensOf(w, h); bump(w, h, 'law', h.bornAt !== undefined ? 2 : 1);
  if (!t.rule || r() >= (lawKept(w, h.siteId, t.rule) ? 1 : 0.5 + 0.5 * lens.credulity)) return 0;
  const g = repertoire(h); let taught = 0;
  for (const m of t.rule.split('+')) if (!g[m]) { game(w, h, m, 2, 1); taught++; }
  return taught;
}

export interface ArgumentReport { rhetoricShare: number; bySize: { size: number; dominant: string }[]; users: number; moves: { move: string; holders: number; n: number; ok: number }[]; rules: number; liveRules: number; laws: number; sitesWithRule: number; dominant: Record<string, string>; chains: number }
export function argumentReport(w: NativeCivilization): ArgumentReport {
  const alive = w.people.filter(p => p.diedAt === undefined), agg = new Map<string, { holders: number; n: number; ok: number }>();
  for (const p of alive) for (const [m, g] of Object.entries(p.argue ?? {})) { const e = agg.get(m) ?? { holders: 0, n: 0, ok: 0 }; e.holders++; e.n += g.n; e.ok += g.ok; agg.set(m, e); }
  const moves = [...agg.entries()].map(([move, v]) => ({ move, ...v })).sort((x, y) => y.n - x.n);
  const dominant: Record<string, string> = {};
  for (const s of w.sites) { const here = alive.filter(p => p.siteId === s.id), tally = new Map<string, number>(); for (const p of here) for (const [m, g] of Object.entries(p.argue ?? {})) tally.set(m, (tally.get(m) ?? 0) + g.n); const top = [...tally.entries()].sort((x, y) => y[1] - x[1])[0]; if (top) dominant[s.id] = top[0]; }
  const rules = w.rules ?? [], tot = moves.reduce((a, m) => a + m.n, 0), rh = moves.filter(m => m.move.split('+').some(isRhetoric)).reduce((a, m) => a + m.n, 0);
  const bySize = w.sites.map(s => ({ size: alive.filter(p => p.siteId === s.id).length, dominant: dominant[s.id] ?? '' })).filter(x => x.dominant);
  return { rhetoricShare: +(rh / Math.max(1, tot)).toFixed(2), bySize, users: alive.filter(p => Object.keys(p.argue ?? {}).length).length, moves, rules: rules.length, liveRules: rules.filter(x => !x.until).length, laws: (w.codex ?? []).filter(t => t.kind === 'law').length, sitesWithRule: new Set(rules.filter(x => !x.until).map(x => x.siteId)).size, dominant, chains: moves.filter(m => m.move.includes('+')).length };
}
void hash; void rng;
