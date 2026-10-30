// Adopted forms change choices; effects are derived, never an extra saved stat system.
import type { AmnesiacState, CharacterCard } from './amnesiac';
import { adoptedReplicators, type CulturalReplicator } from './replicators';

export function ritualDue(n: CulturalReplicator, tick: number): boolean {
  if (n.domain !== 'ritual') return false;
  const interval = n.payload.frequency === 'daily' ? 4 : n.payload.frequency === 'season' ? 12 : 48;
  return tick > n.tick && (tick - n.tick) % interval === 0;
}
export function observanceAt(s: AmnesiacState, c: CharacterCard, tick: number) {
  const node = adoptedReplicators(s, c).find(n => ritualDue(n, tick));
  if (node?.domain !== 'ritual') return undefined;
  const peers = s.characters.filter(p => p.id !== c.id && p.diedAt === undefined && p.communityId === c.communityId && (p.cultural?.positions[node.id]?.adoption ?? 0) > 0.1);
  const kin = new Set([...(c.kin?.parents ?? []), ...(c.kin?.children ?? []), ...(c.kin?.spouseId ? [c.kin.spouseId] : [])]);
  const partner = peers.find(p => node.payload.participation === 'household' ? kin.has(p.id) : node.payload.participation === 'craft' ? p.entries.findLast?.(e => e.field === 'Occupation')?.value === c.entries.findLast?.(e => e.field === 'Occupation')?.value : true);
  return { node, partnerId: partner?.id, workCost: node.payload.frequency === 'daily' ? 1 : 0, morale: partner ? 1 : 0.25 };
}

/** Rival versions of the same form create friction even between former allies. */
export function culturalAlignment(s: AmnesiacState, a: CharacterCard, b: CharacterCard): number {
  const theirs = adoptedReplicators(s, b);
  let agreement = 0, conflict = 0;
  for (const n of adoptedReplicators(s, a)) {
    const rival = theirs.find(m => m.familyId === n.familyId);
    if (!rival) continue;
    const weight = Math.min(a.cultural?.positions[n.id]?.adoption ?? 0, b.cultural?.positions[rival.id]?.adoption ?? 0) * Math.max(n.salience, rival.salience);
    if (rival.id === n.id) agreement += weight; else conflict += weight;
  }
  return Math.max(-1, Math.min(1, (agreement - conflict * 1.5) / 3));
}