// Building strata: a place keeps each successive identity it has held. Matter and site persist while meaning drifts.
// Pure and deterministic. Only actual lifecycle transitions append an epoch; legacy buildings without epochs derive their first.
import type { SettlementBuilding } from './amnesiac';

export interface BuildingEpoch { use: string; name: string; builderId: string; year: number; tick: number; mode: 'built' | 'repurposed' | 'reclaimed' }

/** The recorded identity stack; a building without saved epochs is its founding use (and its one recorded former use). */
export function epochsOf(b: SettlementBuilding): BuildingEpoch[] {
  if (b.epochs?.length) return b.epochs;
  const first: BuildingEpoch = { use: b.formerUse ?? b.use ?? b.kind, name: b.name, builderId: b.builderId, year: 0, tick: b.completedTick ?? b.startedTick, mode: 'built' };
  return b.formerUse ? [first, { use: b.use ?? b.kind, name: b.name, builderId: b.builderId, year: 0, tick: b.completedTick ?? b.startedTick, mode: 'repurposed' }] : [first];
}

export function withEpoch(b: SettlementBuilding, e: BuildingEpoch): BuildingEpoch[] { return [...epochsOf(b), e]; }

// Reclaimed second lives: what an abandoned shell's form affords to people with no use for its purpose.
const RECLAIM: [RegExp, string, string][] = [
  [/mill|wheel|flume/, 'race ground', 'its old race channel is run as a course'],
  [/kiln|oven|forge|smith/, 'shrine', 'offerings are left in the cold hearth'],
  [/well|cistern/, 'singing floor', 'voices carry in its stone hollow'],
  [/chapel|church|shrine|rectory/, 'brewery', 'its cool nave holds the vats'],
  [/barn|granary|byre|shed/, 'dance floor', 'its long floor is cleared for dancing'],
  [/jail|lock/, 'meeting room', 'neighbours sit where prisoners once did'],
  [/inn|alehouse|tavern|saloon/, 'boundary house', 'travellers are counted at its door'],
];
export function reclaimedUse(b: Pick<SettlementBuilding, 'use' | 'kind'>): { use: string; detail: string } {
  const text = `${b.use ?? ''} ${b.kind}`.toLowerCase();
  const hit = RECLAIM.find(([re]) => re.test(text));
  return hit ? { use: hit[1], detail: hit[2] } : { use: 'gathering ground', detail: 'people meet among its standing walls' };
}

/** Deterministic: some ruins are reclaimed in place for a social use instead of being quarried. */
export function isReclaimed(b: Pick<SettlementBuilding, 'id'>, residents: number): boolean {
  if (residents < 3) return false;
  let h = 2166136261;
  for (const ch of `${b.id}#reclaim`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return (h >>> 0) % 3 === 0;
}

/** The identity an observer knows the place by: the oldest stratum still current when they were eight. */
export function rememberedEpoch(b: SettlementBuilding, observerBornYear: number): BuildingEpoch {
  const ep = epochsOf(b), seen = observerBornYear + 8;
  for (let i = 0; i < ep.length; i++) if (i === ep.length - 1 || ep[i + 1].year > seen) return ep[i];
  return ep[ep.length - 1];
}
