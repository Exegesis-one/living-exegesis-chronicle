// Person state rebuilt from the log of inputs (native-log.ts) instead of lived through contact by contact. Replaying
// the records in order through the same arithmetic the live engine uses (learnOrder, the expectation step, the counters)
// gives the state exactly where every input was recorded. It is the seed of a chunk engine: a long span of a world can
// be inscribed into its people's lenses in one pass over its log.
import type { NativeCivilization } from './native-civilization';
import { learnOrder, orderHabit, inheritOrder, keyOf, COMPOUND_AT, type Compound } from './native-grammar';
import { update, type Expect, type Break } from './native-expect';
import type { Canon } from './native-codex';
import type { Game } from './native-argument';
import { inheritDisc } from './native-discourse';

const WIN = 0.2, LISTENER_YIELD = 0.35, SPEAKER_YIELD = 0.1;
export interface Folded { id: string; bornAt?: number; order: Record<string, number>; compounds: Record<string, Compound>; expect: Record<string, Expect>; broke?: Break; canon: Canon; argue: Record<string, Game>; telling: Record<string, Game>; disc: Record<string, Game> }

/** Everything before `tick` folded into state and its log dropped: a span of history inscribed into its people. `dropped` and `epochs` keep the account of what was folded. */
export interface Inscribed { tick: number; people: Record<string, Folded>; dropped: number; epochs: { upTo: number; records: number }[] }
const blank = (p: { id: string; bornAt?: number | undefined }): Folded => ({ id: p.id, ...(p.bornAt !== undefined ? { bornAt: p.bornAt } : {}), order: {}, compounds: {}, expect: {}, canon: { song: 0, myth: 0, manual: 0, words: 0, disputes: 0 }, argue: {}, telling: {}, disc: {} });
export function foldPeople(w: NativeCivilization, until = Infinity): Map<string, Folded> {
  const st = new Map<string, Folded>(w.people.map(p => [p.id, w.inscribed?.people[p.id] ? structuredClone(w.inscribed.people[p.id]!) : blank(p)]));
  const us = new Map((w.utterances ?? []).map(u => [u.id, u])), by = new Map(w.people.map(p => [p.id, p]));
  const cmp = (p: Folded, key: string) => (p.compounds[key] ??= { form: [], uses: 0, receiptId: '' });
  for (const rec of w.inputs ?? []) {
    const kind = rec[0] as string, t = rec[1] as number; if (t > until) continue;
    if (kind === 'b') { const c = st.get(rec[2] as string), ps = by.get(rec[2] as string)?.parentIds?.map(i => st.get(i)).filter((x): x is Folded => !!x) ?? []; if (c && ps.length) { c.order = inheritOrder(ps as never, c.id); c.disc = inheritDisc(ps); } }
    else if (kind === 'u') {
      const u = us.get(rec[2] as string); if (!u || u.elided || u.displaced || u.neg) continue;
      const a = st.get(u.actor), l = st.get(u.listener); if (!a || !l) continue;
      const key = keyOf(u.agent, u.patient), lean = u.order === 'agent-first' ? 1 : -1, sp = u.sp ?? 1, hr = u.hr ?? 1;
      if (u.compound) { if (!u.success) { const c = cmp(l, key); c.uses = Math.max(0, c.uses - 1); } else { cmp(a, key).uses++; cmp(l, key).uses++; } continue; }
      if (u.success) {
        if (!u.marked) { learnOrder(a as never, u.class, lean, WIN * sp, t); learnOrder(l as never, u.class, lean, WIN * hr, t); }
        for (const p of [a, l]) cmp(p, key).uses++;
        const own = a.compounds[key]!;
        if (own.uses >= COMPOUND_AT && own.form.length === 0) { own.form = [...u.form]; const lc = l.compounds[key]!; if (lc.uses >= 1 && lc.form.length === 0) lc.form = [...u.form]; }
      } else { const hL = orderHabit(l as never, u.class); learnOrder(l as never, u.class, lean, LISTENER_YIELD * hr, t); learnOrder(a as never, u.class, hL >= 0 ? 1 : -1, SPEAKER_YIELD * sp, t); }
    }
    else if (kind === 'o') { const c = st.get(rec[2] as string); if (!c) continue; learnOrder(c as never, rec[3] as string, rec[4] as number, WIN, t); if (rec[5]) cmp(c, rec[5] as string).uses++; }
    else if (kind === 'v' || kind === 'x') { const p = st.get(rec[2] as string); if (p) learnOrder(p as never, rec[3] as string, rec[4] as number, rec[5] as number, t); }
    else if (kind === 'c') { const p = st.get(rec[2] as string); if (!p) continue; const c = cmp(p, rec[3] as string); if (!c.form.length) { c.form = (rec[4] as string).split('|'); c.uses = Math.max(c.uses, COMPOUND_AT); } }
    else if (kind === 'n') { const p = st.get(rec[2] as string); if (p) { const f = rec[3] as keyof Canon; p.canon[f] = ((p.canon[f] as number) ?? 0) + (rec[4] as number); } }
    else if (kind === 'g') { const p = st.get(rec[2] as string); if (!p) continue; const g = (p.argue[rec[3] as string] ??= { n: 0, ok: 0 }); g.n += rec[4] as number; g.ok += rec[5] as number; }
    else if (kind === 't') { const p = st.get(rec[2] as string); if (!p) continue; const g = (p.telling[rec[3] as string] ??= { n: 0, ok: 0 }); g.n++; g.ok += rec[4] as number; }
    else if (kind === 'd') { const p = st.get(rec[2] as string); if (!p) continue; const g = ((p.disc ??= {})[rec[3] as string] ??= { n: 0, ok: 0 }); g.n++; g.ok += rec[4] as number; }
    else if (kind === 'k') { const p = st.get(rec[2] as string); if (p) delete p.broke; }
    else if (kind === 'e') { const p = st.get(rec[2] as string); if (!p) continue; for (let n = (rec[9] as number | undefined) ?? 1; n > 0; n--) update(p, t, rec[3] as string, rec[4] as string, rec[5] === 1, { ...(rec[6] ? { ref: rec[6] as string } : {}), ...(rec[7] ? { about: rec[7] as string } : {}), ...((rec[8] as number) >= 0 ? { prior: rec[8] as number } : {}) }); }
  }
  return st;
}

/** Fold everything up to `tick` into the people, keep it as the base the remaining log replays onto, and drop those records. The log then stays as long as the span since, however long the world has run. */
export function inscribe(w: NativeCivilization, tick: number) {
  const base = foldPeople(w, tick), keep = (w.inputs ?? []).filter(r => (r[1] as number) > tick), n = (w.inputs ?? []).length - keep.length; if (!n) return;
  w.inscribed = { tick, people: Object.fromEntries(base), dropped: (w.inscribed?.dropped ?? 0) + n, epochs: [...(w.inscribed?.epochs ?? []), { upTo: tick, records: n }] };
  w.inputs = keep;
}
