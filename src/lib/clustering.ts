import type { AmnesiacState, CharacterCard } from './amnesiac';
import { activeInfluences } from './triads';
import { adoptedReplicators, tradeOf } from './replicators';
export interface IdentityCluster { memberIds: string[]; trades: string[]; sharedReplicatorIds: string[]; rivalIds: string[] }
/** Material affiliation comes first; doctrine is not used to assign faction membership. */
export function identityClusters(s: AmnesiacState, communityId: string): IdentityCluster[] {
  const people = s.characters.filter(c => c.communityId === communityId && c.diedAt === undefined);
  const parent = new Map(people.map(c => [c.id, c.id]));
  const root = (id: string): string => { let r = id; while (parent.get(r) && parent.get(r) !== r) r = parent.get(r) ?? r; return r; };
  for (const c of people) for (const e of activeInfluences(s, c)) if (parent.has(e.sourceId) && e.strength > 0.3 && (e.channels.includes('kin') || e.channels.includes('craft'))) {
    const a = root(c.id), b = root(e.sourceId); if (a !== b) parent.set(b, a);
  }
  const groups = new Map<string, CharacterCard[]>();
  for (const c of people) { const r = root(c.id); groups.set(r, [...(groups.get(r) ?? []), c]); }
  return [...groups.values()].filter(g => g.length > 1).map(g => {
    const ids = new Set(g.map(c => c.id)); const counts = new Map<string, number>();
    for (const c of g) for (const n of adoptedReplicators(s, c)) counts.set(n.id, (counts.get(n.id) ?? 0) + 1);
    return { memberIds: [...ids], trades: [...new Set(g.map(tradeOf))], sharedReplicatorIds: [...counts].filter(([, count]) => count >= 2).map(([id]) => id), rivalIds: [...new Set(g.flatMap(c => Object.entries(c.bonds ?? {}).filter(([id, v]) => !ids.has(id) && v < -1).map(([id]) => id)))] };
  });
}