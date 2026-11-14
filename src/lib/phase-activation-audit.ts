// Synthetic audit only, not a world tick or an institution generator.
// Tony's scenario: preservation raises net surplus 0.035 -> 0.045 in two generations.
// Installation delay and retained waste savings below are declared experimental inputs.
// They are NOT measured trade efficiency, donated calories, or fabricated historical institutions.
import { basinOf, SURVIVAL_FLOOR, type SapienceVector } from './civilization-affordance';
import { phasePressureOf, type CivilizationalPhase } from './phase-pressure';

export type CivilizationBirthSource = 'primary-emergence' | 'activation' | 'transformation' | 'revival';
export interface AuditPopulation {
  readonly id: string;
  readonly vector: SapienceVector;
  readonly phase: CivilizationalPhase;
  readonly formerlyActive?: boolean;
}
export interface PreservationContact { readonly sourceId: string; readonly targetId: string }

/** Explicit contact replay: first exposure installs; next consecutive exposure commissions savings.
 * Only a source active at the START of a generation can pass preservation on: no same-tick cascade.
 * Existing faculties are never raised. Crossing the surplus boundary creates an activation record,
 * not an invented academy, language, law, or completed institution. */
export function runPreservationAudit(initial: readonly AuditPopulation[], contacts: readonly PreservationContact[], generations = 10) {
  if (!Number.isInteger(generations) || generations < 0) throw new RangeError('Generations must be a nonnegative integer');
  phasePressureOf(initial.map(p => ({ id: p.id, phase: p.phase, surplus: p.vector[4] })));
  const ids = new Set(initial.map(p => p.id));
  for (const edge of contacts) if (!ids.has(edge.sourceId) || !ids.has(edge.targetId) || edge.sourceId === edge.targetId) throw new Error('Audit contacts require distinct existing endpoints');
  const populations = initial.map(p => ({ ...p, vector: [...p.vector] as unknown as SapienceVector, exposure: 0, commissioned: false }));
  const births: { generation: number; populationId: string; sourceId: string; origin: CivilizationBirthSource; surplusBefore: number; surplusAfter: number }[] = [];
  const snapshot = (generation: number) => ({ generation,
    pressure: phasePressureOf(populations.map(p => ({ id: p.id, phase: p.phase, surplus: p.vector[4] }))),
    populations: populations.map(p => ({ id: p.id, phase: p.phase, vector: [...p.vector], potentialBasin: basinOf([p.vector[0], p.vector[1], p.vector[2], p.vector[3], Math.max(SURVIVAL_FLOOR, p.vector[4])]), exposure: p.exposure, commissioned: p.commissioned })) });
  const timeline = [snapshot(0)];
  for (let generation = 1; generation <= generations; generation++) {
    const activeSources = new Set(populations.filter(p => p.phase === 'active').map(p => p.id));
    for (const target of populations) {
      if (target.commissioned || target.phase === 'sub-sapient') continue;
      const edge = contacts.find(e => e.targetId === target.id && activeSources.has(e.sourceId));
      if (!edge) { target.exposure = 0; continue; }
      target.exposure++;
      if (target.exposure < 2) continue;
      const before = target.vector;
      target.vector = [before[0], before[1], before[2], before[3], before[4] + 0.01];
      target.commissioned = true;
      if (target.phase === 'latent' && target.vector[4] >= SURVIVAL_FLOOR) {
        target.phase = 'active';
        births.push({ generation, populationId: target.id, sourceId: edge.sourceId, origin: target.formerlyActive ? 'revival' : 'activation', surplusBefore: before[4], surplusAfter: target.vector[4] });
      }
    }
    timeline.push(snapshot(generation));
  }
  return { assumptions: { installationGenerations: 2, retainedPreservationSavings: 0.01, sourceEnergyTransfer: 0,
    limitation: 'Assumed preservation savings and contact availability; no material costs, demographic change, or institutional formation simulated.' }, births, timeline };
}