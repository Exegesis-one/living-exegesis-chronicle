import type { C1Agent, C1State } from './c1-resource-lab';

/** A capability must be independently observed in a lower-level simulation.
 * This adapter does not derive movement from a fitness score or invent anatomy. */
export type ObservedCapability = {
  value: number;
  source: { worldSeed: number; lineageId: string; observationId: string; mechanism: string };
};
export type BiologicalEvidence = {
  position: number;
  energy: ObservedCapability;
  movementPerTick?: ObservedCapability;
  sensingRadius?: ObservedCapability;
  storageCapacity?: ObservedCapability;
};
export type Adaptation =
  | { status: 'ready'; agent: C1Agent; provenance: Record<'energy' | 'speed' | 'sense' | 'capacity', ObservedCapability['source']> }
  | { status: 'blocked'; faults: string[] };

export function adaptBiology(evidence: BiologicalEvidence): Adaptation {
  const fields = [
    ['energy', evidence.energy], ['speed', evidence.movementPerTick],
    ['sense', evidence.sensingRadius], ['capacity', evidence.storageCapacity],
  ] as const;
  const faults: string[] = [];
  if (!Number.isFinite(evidence.position)) faults.push('invalid-position');
  for (const [name, observation] of fields) {
    if (!observation) { faults.push(`missing-observed-${name}`); continue; }
    if (!Number.isFinite(observation.value) || observation.value < 0) faults.push(`invalid-observed-${name}`);
    const s = observation.source;
    if (!Number.isSafeInteger(s?.worldSeed) || !s?.lineageId?.trim() || !s?.observationId?.trim() || !s?.mechanism?.trim()) {
      faults.push(`missing-provenance-${name}`);
    }
  }
  const worlds = new Set(fields.filter(([, o]) => o).map(([, o]) => o!.source?.worldSeed));
  const lineages = new Set(fields.filter(([, o]) => o).map(([, o]) => o!.source?.lineageId));
  if (worlds.size > 1) faults.push('mixed-world-evidence');
  if (lineages.size > 1) faults.push('mixed-lineage-evidence');
  if (faults.length) return { status: 'blocked', faults };
  return {
    status: 'ready',
    agent: { x: evidence.position, energy: evidence.energy.value,
      speed: evidence.movementPerTick!.value, sense: evidence.sensingRadius!.value,
      capacity: evidence.storageCapacity!.value },
    provenance: { energy: evidence.energy.source, speed: evidence.movementPerTick!.source,
      sense: evidence.sensingRadius!.source, capacity: evidence.storageCapacity!.source },
  };
}

export function prepareC1(evidence: BiologicalEvidence, patches: C1State['patches']):
  | { status: 'ready'; state: C1State; provenance: Extract<Adaptation, { status: 'ready' }>['provenance'] }
  | { status: 'blocked'; faults: string[] } {
  const adapted = adaptBiology(evidence);
  if (adapted.status === 'blocked') return adapted;
  return { status: 'ready', state: { tick: 0, agent: adapted.agent, patches: patches.map(p => ({ ...p })), consumed: 0, spent: 0 }, provenance: adapted.provenance };
}
