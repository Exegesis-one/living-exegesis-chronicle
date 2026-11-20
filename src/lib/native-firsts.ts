// The world's first of a thing: who first brought a beast down, who was first turned on by it, who was first sickened by a food. Each is written once, the
// first time it happens anywhere, as a record the telling can read; nothing is assigned. What a first is worth (prestige, a claim, a rebuke to outsiders)
// is read from these records and from who keeps the matching use, never stored here.
import type { NativeCivilization, NativePerson } from './native-civilization';

export type FirstKind = 'taken' | 'turned' | 'ill';
export interface First { kind: FirstKind; ref: string; by: string; siteId: string; tick: number }
const seen = new WeakMap<object, Set<string>>();
const keys = (w: NativeCivilization) => { let s = seen.get(w); if (!s) { s = new Set(w.records.filter(r => r.id.startsWith('first:')).map(r => r.id)); seen.set(w, s); } return s; };

/** Writes the record the first time, and says whether this was it. */
export function noteFirst(w: NativeCivilization, p: NativePerson, kind: FirstKind, ref: string): boolean {
  const id = `first:${kind}:${ref}`, s = keys(w); if (s.has(id)) return false; s.add(id);
  const what = kind === 'taken' ? 'brought down' : kind === 'turned' ? 'was turned on by' : 'was sickened by';
  w.records.push({ id, parents: [p.siteId, p.id, ref], step: w.ticks, domain: 'usage', process: `first in the world: ${what} ${ref}`, parts: [], values: {}, reason: `${p.name} was the first anywhere who ${what} ${ref}.` } as never);
  return true;
}
export const firstOf = (w: NativeCivilization, kind: FirstKind, ref: string): First | undefined => {
  const r = w.records.find(x => x.id === `first:${kind}:${ref}`); if (!r) return undefined;
  return { kind, ref, by: r.parents[1]!, siteId: r.parents[0]!, tick: r.step };
};
