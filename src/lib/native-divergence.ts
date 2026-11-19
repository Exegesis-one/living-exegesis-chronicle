// Where two places stopped being alike. Read off the record, never stored: each place's custom is the set of things that arose there and when (a norm against a deed, a fear or rite, the first ground by which a dead person's goods passed, the first way a found deed was met), each with the event that began it.
// Two places are compared only once each has at least two things of its own; they are said to have SPLIT at the first moment their sets are far apart (Jaccard distance of 0.6 or more over at least three things between them), and the thing whose arrival tipped them is named with what came before it. Places that never get that far apart have not split.
// This is the tool for tuning basins on finished worlds: a split with an obvious cause is a believable divergence; a world where no places split has basins that are too deep, one where all split at once has basins too shallow.
import type { NativeCivilization } from './native-civilization';

export interface Mark { feature: string; t: number; site: string; because: string }
export interface Split { a: string; b: string; at?: number; tipping?: Mark; distance: number; shared: string[]; only: Record<string, string[]>; before?: Record<string, string[]> }
const SPLIT_AT = 0.6, MIN_UNION = 3, MIN_EACH = 2;
const nameOf = (w: NativeCivilization, id: string) => w.sites.find(s => s.id === id)?.name ?? id;
const who = (w: NativeCivilization, id: string | undefined) => w.people.find(p => p.id === id)?.name ?? 'someone';
/** Everything that arose at each place, with when and what began it. */
export function marksOf(w: NativeCivilization): Mark[] {
  const out: Mark[] = [], seen = new Set<string>(), add = (m: Mark) => { const k = `${m.site}|${m.feature}`; if (!seen.has(k)) { seen.add(k); out.push(m); } };
  for (const n of w.mores?.norms ?? []) if (n.strength >= 0.25) add({ feature: `norm:${n.kind}`, t: n.since, site: n.siteId, because: `${who(w, n.by)}'s ${n.kind} deed, and how the place met it` });
  for (const f of w.fixations ?? []) if (f.strength >= 0.05) add({ feature: `${f.kind}:${f.response}`, t: f.since, site: f.siteId, because: f.origin });
  for (const e of [...(w.property?.estates ?? [])].sort((a, b) => a.tick - b.tick)) add({ feature: `inherits:${e.ground}`, t: e.tick, site: e.siteId, because: `the death of ${who(w, e.from)}` });
  for (const d of [...(w.mores?.deeds ?? [])].sort((a, b) => a.tick - b.tick)) if (d.response) add({ feature: `answers:${d.response}`, t: d.foundAt ?? d.tick, site: d.siteId, because: `${who(w, d.actor)}'s ${d.kind} deed` });
  return out.sort((a, b) => a.t - b.t);
}
export function divergenceOf(w: NativeCivilization): Split[] {
  const marks = marksOf(w), ids = w.sites.map(s => s.id), res: Split[] = [];
  const at = (site: string, t: number) => new Set(marks.filter(m => m.site === site && m.t <= t).map(m => m.feature));
  const dist = (A: Set<string>, B: Set<string>) => { const u = new Set([...A, ...B]); let i = 0; for (const x of A) if (B.has(x)) i++; return { d: u.size ? 1 - i / u.size : 0, u: u.size }; };
  const end = Math.max(0, ...marks.map(m => m.t));
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    const a = ids[i]!, b = ids[j]!, times = [...new Set(marks.filter(m => m.site === a || m.site === b).map(m => m.t))].sort((x, y) => x - y);
    let split: number | undefined; for (const t of times) { const SA = at(a, t), SB = at(b, t), r = dist(SA, SB); if (SA.size >= MIN_EACH && SB.size >= MIN_EACH && r.u >= MIN_UNION && r.d >= SPLIT_AT) { split = t; break; } }
    const A = at(a, end), B = at(b, end), r = dist(A, B), s: Split = { a, b, distance: +r.d.toFixed(2), shared: [...A].filter(x => B.has(x)), only: { [a]: [...A].filter(x => !B.has(x)), [b]: [...B].filter(x => !A.has(x)) } };
    if (split !== undefined) { s.at = split; const first = marks.filter(m => (m.site === a || m.site === b) && m.t <= split! && !((m.site === a ? at(b, split!) : at(a, split!)).has(m.feature))).sort((x, y) => y.t - x.t)[0]; // the latest thing one has that the other lacks, as of the split
    if (first) s.tipping = first; s.before = { [a]: [...at(a, split - 1)], [b]: [...at(b, split - 1)] }; }
    res.push(s);
  }
  return res;
}
/** One line for a pair, for the scorecard and the page. */
export function sayDivergence(w: NativeCivilization, s: Split): string {
  const A = nameOf(w, s.a), B = nameOf(w, s.b);
  if (s.at === undefined && (s.only[s.a]!.length + s.shared.length < MIN_EACH || s.only[s.b]!.length + s.shared.length < MIN_EACH)) return `${A} and ${B}: too little recorded to compare`;
  if (s.at === undefined) return `${A} and ${B}: not split (distance ${s.distance}); alike in ${s.shared.length} things`;
  return `${A} and ${B}: split at ${s.at} when ${nameOf(w, s.tipping?.site ?? s.a)} took up ${s.tipping?.feature ?? '?'} (${s.tipping?.because ?? 'cause not recorded'}); now ${s.distance} apart`;
}
