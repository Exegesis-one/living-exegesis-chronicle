// What grows and lives about a place: the living kinds within a few steps of the site's own lineage in the tree. Kept apart from native-ecology.ts so that
// modules which only need to know what is there (native-uses.ts) do not pull the whole ecology in.
import type { NativeCivilization } from './native-civilization';
const NEAR = new WeakMap<object, Map<string, string[]>>(), KIDS = new WeakMap<object, { byId: Map<string, { id: string; parents?: string[]; population: number; extinctAt?: number }>; kids: Map<string, string[]> }>();
export function kindsNear(w: NativeCivilization, siteId: string): string[] {
  const key = w.descent.radiation; let m = NEAR.get(key); if (!m) NEAR.set(key, m = new Map()); const hit = m.get(siteId); if (hit) return hit;
  let t = KIDS.get(key); if (!t) { const byId = new Map<string, any>(), kids = new Map<string, string[]>(); for (const n of key.nodes) { byId.set(n.id, n); for (const pa of n.parents ?? []) { const a = kids.get(pa) ?? []; a.push(n.id); kids.set(pa, a); } } KIDS.set(key, t = { byId, kids }); }
  const eid = (w.sites.find(x => x.id === siteId) as { ecologyId?: string } | undefined)?.ecologyId, { byId, kids } = t, seen = new Set<string>(eid ? [eid] : []); let layer = eid ? [eid] : [];
  for (let d = 0; d < 5; d++) { const next: string[] = []; for (const id of layer) { for (const pa of byId.get(id)?.parents ?? []) if (!seen.has(pa)) { seen.add(pa); next.push(pa); } for (const k of kids.get(id) ?? []) if (!seen.has(k)) { seen.add(k); next.push(k); } } layer = next; }
  const out = [...seen].filter(id => { const n = byId.get(id); return n && n.population > 0 && n.extinctAt === undefined; }).sort(); m.set(siteId, out); return out;
}
