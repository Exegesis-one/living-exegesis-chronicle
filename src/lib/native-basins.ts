// What pulls at each place. Not a label a place is given: counted from what its people have done, read at the time and never saved.
// Six pressures, each a tally of recorded things at the place (visits and takings, grudges, working practices, tellings, bonds, hurt), set against the world's own average,
// so a place is said to lean toward one only where it has far more of it than the others do. Nothing here feeds back into the world; it describes.
import type { NativeCivilization } from './native-civilization';

export type Pull = 'visiting' | 'taking' | 'working' | 'telling' | 'pairing' | 'hurt';
export const PULL_WORDS: Record<Pull, string> = { visiting: 'people come and go', taking: 'grudge and taking', working: 'work and know-how', telling: 'telling and song', pairing: 'bonds and kin', hurt: 'hurt and want' };
export interface Lean { pull: Pull; ratio: number }
const LEAN = 1.4, SOME = 3;

export function basinsOf(w: NativeCivilization): Record<string, Lean[]> {
  const ids = w.sites.map(s => s.id), raw: Record<string, Record<Pull, number>> = {}, zero = (): Record<Pull, number> => ({ visiting: 0, taking: 0, working: 0, telling: 0, pairing: 0, hurt: 0 });
  for (const id of ids) raw[id] = zero();
  const home = new Map(w.people.map(p => [p.id, p.siteId])), bump = (s: string | undefined, k: Pull, n = 1) => { const r = s ? raw[s] : undefined; if (r) r[k] += n; };
  for (const e of w.episodes) if (e.visitSiteId) { bump(e.visitSiteId, 'visiting'); bump(home.get(e.actor), 'visiting'); }
  for (const t of w.takings ?? []) { bump(t.atSite, 'taking', 2); bump(t.fromSite, 'taking'); }
  for (const p of w.people) { for (const v of Object.values(p.grudge ?? {})) bump(p.siteId, 'taking', v); bump(p.siteId, 'working', (p.skills?.length ?? 0) * 0.5); bump(p.siteId, 'telling', (p.texts?.length ?? 0) * 0.5); }
  for (const [id, e] of Object.entries(w.eco?.sites ?? {})) { bump(id, 'working', e.access.length); bump(id, 'hurt', e.pain); }
  for (const t of w.codex ?? []) bump(t.siteId, 'telling', 1 + t.performed * 0.1);
  for (const b of w.bonds ?? []) bump(b.siteId, 'pairing');
  const out: Record<string, Lean[]> = {}, n = Math.max(1, ids.length);
  for (const k of Object.keys(PULL_WORDS) as Pull[]) {
    const mean = ids.reduce((a, id) => a + raw[id]![k], 0) / n;
    for (const id of ids) { const v = raw[id]![k]; if (v >= SOME && v >= mean * LEAN && mean > 0) (out[id] ??= []).push({ pull: k, ratio: v / mean }); }
  }
  for (const id of Object.keys(out)) out[id]!.sort((a, b) => b.ratio - a.ratio);
  return out;
}

// ---- The same measure at the scale of one life ----------------------------------------------------
// What a person's days keep returning to: the foods that have fed and occupied them, the trouble they keep meeting and what they learned about it,
// the place that has hurt them, the person they are warmest toward or hold most against, and their young. Read from their own record; never saved.
import { worthOf } from './native-ledger';
import { troublesOf } from './native-preparation';
export interface Concern { kind: 'food' | 'trouble' | 'place' | 'person' | 'grudge' | 'kin'; ref: string; weight: number }
export function concernsOf(w: NativeCivilization, p: import('./native-civilization').NativePerson): Concern[] {
  const out: Concern[] = [], led = p.ledger ?? {};
  const foods = Object.keys(led).filter(k => k.startsWith('life:') && (led[k]!.work > 0 || led[k]!.fed > 0)).map(k => ({ k, v: worthOf(p, k) })).sort((a, b) => b.v - a.v || (a.k < b.k ? -1 : 1));
  for (const f of foods.slice(0, 2)) out.push({ kind: 'food', ref: f.k, weight: f.v });
  const met: Record<string, number> = {}; for (const f of foods.slice(0, 12)) for (const t of troublesOf(w, f.k)) met[t.t] = (met[t.t] ?? 0) + t.v * (1 + Math.log1p(led[f.k]!.work));
  const top = Object.entries(met).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0]; if (top) out.push({ kind: 'trouble', ref: top[0], weight: top[1] / 4 + (p.lessons?.[top[0] as keyof NonNullable<typeof p.lessons>] ? 0.5 : 0) });
  const hurt = Object.entries(p.hurt ?? {}).sort((a, b) => b[1] - a[1])[0]; if (hurt && hurt[1] > 0.05) out.push({ kind: 'place', ref: hurt[0], weight: hurt[1] * 4 });
  const aff = w.affinity ?? {}, mine = Object.entries(aff).filter(([k]) => k.startsWith(`${p.id}>`)).map(([k, v]) => ({ id: k.slice(p.id.length + 1), v })).filter(x => w.people.some(o => o.id === x.id));
  const warm = mine.sort((a, b) => b.v - a.v)[0]; if (warm && warm.v > 0.5) out.push({ kind: 'person', ref: warm.id, weight: warm.v / 2 });
  const sore = Object.entries(p.grudge ?? {}).sort((a, b) => b[1] - a[1])[0]; if (sore && sore[1] > 0.3) out.push({ kind: 'grudge', ref: sore[0], weight: sore[1] });
  for (const k of w.people.filter(o => o.diedAt === undefined && o.parentIds?.includes(p.id)).slice(0, 1)) out.push({ kind: 'kin', ref: k.id, weight: 1 });
  return out.sort((a, b) => b.weight - a.weight || (a.ref < b.ref ? -1 : 1));
}
