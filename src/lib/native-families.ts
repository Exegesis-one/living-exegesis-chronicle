import type { NativeCivilization, NativePerson } from './native-civilization';

/** Families from real parent edges only: each person belongs to the line of their oldest recorded ancestor (a founder heads their own line). */
export function familyRootOf(w: NativeCivilization, p: NativePerson): string {
  const byId = new Map(w.people.map(q => [q.id, q])); let at = p; const seen = new Set<string>();
  for (;;) { if (seen.has(at.id)) return at.id; seen.add(at.id); const up = (at.parentIds ?? []).map(id => byId.get(id)).find(Boolean) ?? (at.lineId ? byId.get(at.lineId) : undefined); if (!up || up.id === at.id) return at.id; at = up; }
}
export function familiesOf(w: NativeCivilization): { rootId: string; members: NativePerson[] }[] {
  const g = new Map<string, NativePerson[]>();
  for (const p of w.people) { const r = familyRootOf(w, p); g.set(r, [...(g.get(r) ?? []), p]); }
  return [...g.entries()].map(([rootId, members]) => ({ rootId, members: members.sort((a, b) => (a.bornAt ?? -1) - (b.bornAt ?? -1)) }))
    .sort((a, b) => b.members.length - a.members.length || a.rootId.localeCompare(b.rootId));
}
