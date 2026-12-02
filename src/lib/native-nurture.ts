// Children are taught (default off, `NURTURE.on`). Each cycle a child at a place is taught by one of the grown near her: a parent first, then those in her home, then others at the place, weighted by how well they stand with her.
// The teacher gives her the WORDS she holds for things the child does not yet hold, and the words the teacher now uses where the child still holds an older shared one; the child adopts the teacher's word for it, and the form is copied
// whole (a child learns the form said to her). What comes first: things the child has met herself, things the teacher uses most, things most of the grown here hold. Alongside the words goes the GRAMMAR: the child's order of saying
// each kind of thing moves toward the teacher's, faster than an adult's would, so what the grown have settled is handed on and held. The teacher is recorded on each word she gave (`from`), so a child can say who gave her a word.
// A warmer, steadier teacher gives more. Each generation therefore starts from what the last had gathered, and what was coined in one lifetime is held in the next.
// Rates are this engine's posits. Scholarship (from memory): Tomasello (usage-based acquisition; learning from the speech around the child), Vygotsky (guided learning), Henrich (cumulative culture; vertical transmission), Kirby (iterated learning).
import type { NativeCivilization, NativePerson } from './native-civilization';
import { LEARNING_PERIOD } from './native-power';
import { orderHabit } from './native-grammar';
import { traitOf } from './native-personality';
import { hash } from './library';

export const NURTURE = { on: false, EVERY: 20, WORDS: 4, GRAM: 0.25, LATE: 2 };
const clampH = (x: number) => Math.max(-1, Math.min(1, x));
export function stepNurture(w: NativeCivilization, tick: number) {
  if (!NURTURE.on || tick % NURTURE.EVERY) return; const live = w.people.filter(p => p.diedAt === undefined), age = (p: NativePerson) => p.bornAt === undefined ? Infinity : tick - p.bornAt;
  const kids = live.filter(p => age(p) < NURTURE.LATE * LEARNING_PERIOD), grown = live.filter(p => age(p) >= LEARNING_PERIOD), bySite = new Map<string, NativePerson[]>(); for (const g of grown) (bySite.get(g.siteId) ?? bySite.set(g.siteId, []).get(g.siteId)!).push(g);
  const held = new Map<string, number>(); for (const g of grown) for (const r of Object.keys(g.known ?? {})) held.set(r, (held.get(r) ?? 0) + 1);
  for (const c of kids) { const here = bySite.get(c.siteId)?.filter(q => q.id !== c.id) ?? []; if (!here.length) continue;
    const aff = w.affinity ?? {}, ws = here.map(q => (c.parentIds?.includes(q.id) ? 3 : q.home !== undefined && q.home === c.home ? 2 : 0.6) * (0.3 + Math.max(0, aff[`${c.id}>${q.id}`] ?? 0)) * (0.5 + Math.min(2, Object.keys(q.known ?? {}).length / 60)) * (1 + 0.15 * traitOf(w, q, 'warmth'))), tot = ws.reduce((a, b) => a + b, 0);
    let r = (hash(`${w.descent.seed}:nurt:${c.id}:${tick}`) % 10000) / 10000 * tot, t = here[here.length - 1]!; for (let i = 0; i < here.length; i++) { r -= ws[i]!; if (r <= 0) { t = here[i]!; break; } }
    const young = age(c) < LEARNING_PERIOD ? 1 : 0.5, n = Math.max(1, Math.round(NURTURE.WORDS * young * (1 + 0.15 * traitOf(w, t, 'warmth') + 0.1 * traitOf(w, t, 'steadiness'))));
    const cand: [string, number][] = []; for (const [ref, k] of Object.entries(t.known ?? {})) { const have = c.known?.[ref]; const swap = have && have.form.join('|') !== k.form.join('|') && (held.get(ref) ?? 0) > 0; if (have && !swap) continue;
      cand.push([ref, (swap ? 2 : 0) + (c.ledger?.[ref] ? 2 : 0) + Math.min(2, (k.uses ?? 0) / 3) + Math.min(2, (held.get(ref) ?? 0) / 8) + (hash(`${c.id}:${ref}:${tick}`) % 1000) / 1000]); }
    cand.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])); for (const [ref] of cand.slice(0, n)) { const k = t.known[ref]!; (c.known ??= {})[ref] = { form: [...k.form], receiptId: k.receiptId, heard: true, from: t.id }; }
    for (const [k, sw] of Object.entries(t.sitWords ?? {})) { if (!c.sitWords?.[k] && (c.lived?.[k] ?? 0) >= 1 || (hash(`${c.id}:sw:${k}:${tick}`) % 100) < 25) (c.sitWords ??= {})[k] ??= { form: [...sw.form], from: t.id }; }
    for (const cls of Object.keys(t.order ?? {})) { const h = orderHabit(c, cls), to = t.order![cls]!; (c.order ??= {})[cls] = clampH(h + Math.min(1, NURTURE.GRAM * young * 3) * (to - h)); } }
}
