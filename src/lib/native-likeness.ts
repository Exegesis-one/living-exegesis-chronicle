// Likeness: what is out of reach is understood by what is at hand. A person who finds the remains of a kind that is gone sets it beside the living kinds she
// knows of its own sort, and takes the nearest by body (the traits of the lineage); what it shares most with that kin, and where it differs most, are
// what she can say of it. Nothing is assigned: the kin, the shared trait and the difference are read from the bodies, per person, from what she knows.
import type { NativeCivilization, NativePerson } from './native-civilization';

export const LIKE = { on: true, /** a kin is only taken if the bodies are this close (mean trait gap) */ MAX: 0.35 };
export interface Likeness { kin: string; shared: string; differs: string; gap: number }
const IN: Record<string, string> = { mobility: 'how it ran', size: 'its bulk', sensing: 'its watching', branching: 'how it spread', cohesion: 'how it held together', harvest: 'how it drank the light', ingestion: 'its mouth', memory: 'how it learned', manipulation: 'its grip', flexibility: 'how it bent' };
export const inWords = (trait: string) => IN[trait] ?? `its ${trait}`;
const cache = new WeakMap<object, Map<string, Likeness | null>>();

/** The living kind she knows that this one is nearest to, and in what. */
export function likeOf(w: NativeCivilization, p: NativePerson, id: string): Likeness | undefined {
  if (!LIKE.on) return undefined;
  const ns = w.descent.radiation.nodes, n = ns.find(x => x.id === id); if (!n) return undefined;
  const key = `${p.id}:${id}`; let m = cache.get(ns); if (!m) { m = new Map(); cache.set(ns, m); }
  if (m.has(key)) return m.get(key) ?? undefined;
  let best: Likeness | undefined;
  for (const o of ns) {
    if (o.id === id || o.extinctAt !== undefined || o.niche !== n.niche || !p.known[o.id]) continue;
    const ks = Object.keys(n.traits).filter(k => k in o.traits); if (!ks.length) continue;
    const d = ks.map(k => [k, Math.abs((n.traits as Record<string, number>)[k]! - (o.traits as Record<string, number>)[k]!)] as const).sort((a, b) => a[1] - b[1] || (a[0] < b[0] ? -1 : 1));
    const gap = d.reduce((s, x) => s + x[1], 0) / d.length;
    if (gap > LIKE.MAX || (best && best.gap <= gap)) continue;
    best = { kin: o.id, shared: d[0]![0], differs: d[d.length - 1]![0], gap };
  }
  m.set(key, best ?? null); return best;
}
