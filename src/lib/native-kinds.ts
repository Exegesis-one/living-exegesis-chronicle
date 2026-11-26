// How a land kind behaves toward whoever goes after it, read from the lineage's own traits and parts (default off, `KINDS.on`; nothing baked, nothing assigned). Where a trait is plain (a kind that does not
// move, one that senses and remembers) the class follows from it; where a part is present (a store, a bud) it names what the body holds. Each class is a different trouble: a tall plant is out of reach, one with
// a store keeps its food under the ground or in a hard case, a woody one resists the edge, a runner outruns, a wary one learns from every kill, a sessile one is easy and poor.
import type { NativeCivilization } from './native-civilization';
export const KINDS = { on: false };
export interface PlantClass { tall: boolean; stored: boolean; woody: boolean; low: boolean }
export interface GameClass { runner: boolean; wary: boolean; sessile: boolean; small: boolean }
const memo = new WeakMap<object, Map<string, unknown>>();
const node = (w: NativeCivilization, id: string) => w.descent.radiation.nodes.find(n => n.id === id);
function cached<T>(w: NativeCivilization, key: string, f: () => T): T { const m = memo.get(w.descent.radiation.nodes) ?? memo.set(w.descent.radiation.nodes, new Map()).get(w.descent.radiation.nodes)!; if (!m.has(key)) m.set(key, f()); return m.get(key) as T; }
export const plantClass = (w: NativeCivilization, id: string): PlantClass | undefined => cached(w, 'p:' + id, () => { const n = node(w, id); if (!n) return undefined; const t = n.traits as unknown as Record<string, number>, parts = n.parts as string[];
  return { tall: (t['size'] ?? 0.5) >= 0.9, low: (t['size'] ?? 0.5) < 0.7, stored: parts.includes('store'), woody: (t['flexibility'] ?? 0.5) < 0.35 }; });
export const gameClass = (w: NativeCivilization, id: string): GameClass | undefined => cached(w, 'g:' + id, () => { const n = node(w, id); if (!n) return undefined; const t = n.traits as unknown as Record<string, number>, mob = t['mobility'] ?? 0;
  return { runner: mob >= 0.7, wary: mob >= 0.5 && ((t['sensing'] ?? 0) >= 0.5 || (t['memory'] ?? 0) >= 0.5), sessile: mob < 0.1, small: (t['size'] ?? 0.5) < 0.5 }; });
