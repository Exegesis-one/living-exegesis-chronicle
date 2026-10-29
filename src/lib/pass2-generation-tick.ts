// Warm derived claims on the existing active-time cadence; no saved counter or duplicate timer.
import type { AmnesiacState, Community } from './amnesiac';
import { crystallizeIdentity, GENERATION_TICKS, type CommunityClaim } from './semiosis';
const cache = new WeakMap<AmnesiacState, Map<string, CommunityClaim[]>>();
export function communityClaimsOf(s: AmnesiacState, g: Community): CommunityClaim[] {
  const bucket = cache.get(s) ?? new Map<string, CommunityClaim[]>();
  const hit = bucket.get(g.id);
  if (hit) return hit;
  const claims = crystallizeIdentity(s, g);
  bucket.set(g.id, claims); cache.set(s, bucket);
  return claims;
}
export function runCrystallizationPass(s: AmnesiacState): AmnesiacState {
  if (s.world && s.world.ticks % GENERATION_TICKS === 0)
    for (const g of s.world.communities) communityClaimsOf(s, g);
  return s;
}
/** Death is already saved on character cards; warrant integrity is read, never mutated. */
export function checkWarrantIntegrityOnDeath(s: AmnesiacState, claim: CommunityClaim): CommunityClaim {
  const linkedEntityIds = claim.linkedEntityIds.filter(id => s.characters.some(c => c.id === id && c.diedAt === undefined));
  return { ...claim, linkedEntityIds, warrantIntact: linkedEntityIds.length > 0,
    provenance: linkedEntityIds.length ? claim.provenance : 'schema_rationalization' };
}