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
