// Gene Regulatory Network (Layer 1A/1B). Pure, deterministic, never saved, wired into nothing yet --
// formalized in isolation first, as PAV and individuation were, because wiring it in would change
// every existing seed's residents.
//
// dx_i/dt = σ(Σ_j W_ij x_j + Σ_k B_ik P_k) − γ_i x_i,  solved to equilibrium x* by forward Euler.
import { hash, rng } from './library';

export const PLANET_FIELDS = ['energyDriver', 'solvent', 'mineralChemistry', 'hydrologicalVolatility', 'tectonicStress', 'circadianStability'] as const;
export type PlanetField = typeof PLANET_FIELDS[number];
export type PlanetInputs = Record<PlanetField, number>;

export const LOCI = ['metabolicThroughput', 'structuralMineralization', 'effectorDexterity', 'sensoryAcuity', 'homeostaticBuffer',
  'sensorimotorPlasticity', 'spatialMetricResolution', 'episodicCompression', 'counterfactualDepth', 'recursiveToM'] as const;
export type Locus = typeof LOCI[number];
export type Expression = Record<Locus, number>;

// P1..P3 read the categorical PAV fields as physical intensities (category order is not intensity,
// so each category gets a stated value). P4..P6 have no PAV field: they are drawn from their own salts,
// the same seeded discipline PAV uses.
const ENERGY: Record<string, number> = { 'low-geothermal': 0.15, 'steady-thermal': 0.45, 'high-periodic': 0.75, 'chaotic-flaring': 0.95 };
const SOLVENT: Record<string, number> = { 'vapor-sparse': 0.1, 'viscous-hydrocarbon': 0.25, 'ammoniacal': 0.6, 'aqueous-rapid': 0.95 };
const MINERAL: Record<string, number> = { 'carbon-neutral': 0.2, 'evaporite-brine': 0.45, 'silica-heavy': 0.65, 'ferrous-alkaline': 0.9 };

export function planetInputs(seed: number, pav: { energyFlux: string; fluidMedium: string; mineralPrecipitation: string }): PlanetInputs {
  const extra = (f: string) => rng(hash(`${seed}:grn:${f}`))();
  return {
    energyDriver: ENERGY[pav.energyFlux] ?? 0.5, solvent: SOLVENT[pav.fluidMedium] ?? 0.5, mineralChemistry: MINERAL[pav.mineralPrecipitation] ?? 0.5,
    hydrologicalVolatility: extra('hydrologicalVolatility'), tectonicStress: extra('tectonicStress'), circadianStability: extra('circadianStability'),
  };
}

const L = (n: Locus) => LOCI.indexOf(n);
const P = (n: PlanetField) => PLANET_FIELDS.indexOf(n);

/** Planet coupling B (10×6): only the drivers named in the spec are nonzero. */
export function couplingB(): number[][] {
  const B = LOCI.map(() => PLANET_FIELDS.map(() => 0));
  const set = (l: Locus, p: PlanetField, v: number) => { B[L(l)]![P(p)] = v; };
  set('metabolicThroughput', 'energyDriver', 2.2); set('metabolicThroughput', 'solvent', 1.2);
  set('structuralMineralization', 'mineralChemistry', 2); set('structuralMineralization', 'tectonicStress', 1.2);
  set('effectorDexterity', 'mineralChemistry', 1.2); set('effectorDexterity', 'tectonicStress', 1.4);
  set('sensoryAcuity', 'solvent', 1.4); set('sensoryAcuity', 'circadianStability', 1.6);
  set('homeostaticBuffer', 'hydrologicalVolatility', 2.4);
  set('sensorimotorPlasticity', 'hydrologicalVolatility', 2);
  set('spatialMetricResolution', 'tectonicStress', 1.6);
  set('episodicCompression', 'circadianStability', 1.6);
  set('counterfactualDepth', 'hydrologicalVolatility', 2);
  return B;
}

/** Inherited regulation W (10×10): the spec's structural edges, each scaled by a small heritable jitter. */
export function regulationW(lineageSeed: number): number[][] {
  const r = rng(hash(`${lineageSeed}:grn:W`));
  const W = LOCI.map(() => LOCI.map(() => 0));
  const set = (to: Locus, from: Locus, v: number) => { W[L(to)]![L(from)] = v * (0.8 + 0.4 * r()); };
  set('sensorimotorPlasticity', 'structuralMineralization', -2);   // armour spends the plasticity budget
  set('spatialMetricResolution', 'sensoryAcuity', 1.5);
  set('episodicCompression', 'metabolicThroughput', 1.2);
  set('counterfactualDepth', 'metabolicThroughput', -1.8);         // rollouts are metabolically costly
  set('recursiveToM', 'spatialMetricResolution', 1.6);
  set('recursiveToM', 'episodicCompression', 1.6);
  return W;
}

const BIAS = -1.6; // basal repression so an unprompted locus settles low
const sig = (z: number) => 1 / (1 + Math.exp(-z));

export function equilibrium(P_: PlanetInputs, W: number[][], B = couplingB(), gamma = 1, steps = 400, dt = 0.1): Expression {
  const p = PLANET_FIELDS.map(f => P_[f]);
  let x = LOCI.map(() => 0.5);
  for (let t = 0; t < steps; t++) {
    x = x.map((xi, i) => {
      let z = BIAS;
      for (let j = 0; j < x.length; j++) z += W[i]![j]! * x[j]!;
      for (let k = 0; k < p.length; k++) z += B[i]![k]! * p[k]!;
      return xi + dt * (sig(z) - gamma * xi);
    });
  }
  return Object.fromEntries(LOCI.map((l, i) => [l, x[i]])) as Expression;
}

export interface CognitiveRuntime { tau: number; rollouts: number; beta: number }
export const TAU_BASE = 1, BETA_MIN = 0.2, BETA_MAX = 4;

export function cognitiveRuntime(x: Expression): CognitiveRuntime {
  return {
    tau: TAU_BASE * (1 - 0.5 * x.sensorimotorPlasticity) + 0.3 * x.homeostaticBuffer,
    rollouts: Math.floor(4 + 28 * x.counterfactualDepth * x.metabolicThroughput),
    beta: BETA_MIN + (BETA_MAX - BETA_MIN) * (1 - x.episodicCompression) * x.recursiveToM,
  };
}

// ---- Resident bridge: each resident's equilibrium under their own world's planet. Derived, never saved. ----
import type { AmnesiacState, CharacterCard } from './amnesiac';
import { planetaryAffordanceOf } from './planetary-affordance';
import { worldSeedOf } from './community-text';

const runtimeCache = new Map<string, { x: Expression; rt: CognitiveRuntime }>();
/** A resident's gene expression and cognitive runtime: planet from the world seed, regulation jitter from their own lineage id. */
export function residentRuntime(s: AmnesiacState, c: CharacterCard): { x: Expression; rt: CognitiveRuntime } {
  const seed = worldSeedOf(s), lineage = c.kin?.motherId ?? c.id, key = `${seed}|${lineage}`;
  const hit = runtimeCache.get(key); if (hit) return hit;
  const x = equilibrium(planetInputs(seed, planetaryAffordanceOf(s)), regulationW(hash(lineage)));
  const out = { x, rt: cognitiveRuntime(x) };
  if (runtimeCache.size > 4000) runtimeCache.clear();
  runtimeCache.set(key, out);
  return out;
}
