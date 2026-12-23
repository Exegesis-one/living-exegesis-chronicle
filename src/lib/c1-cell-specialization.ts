// C1 exploratory cell-lineage experiment. All coefficients and cellular mechanics are
// engine posits, NOT validated biophysics. No preassigned cell roles or target morphology.
// This is deliberately standalone and does not change the existing biology or game.
import { hash, rng } from './library';

export interface Cell { uptake: number; transfer: number; maintenance: number }
export interface Colony { id: number; parentId?: number; cells: Cell[] }
export interface CellEnvironment { supply: number; transferLoss: number; upkeep: number }
export interface CellSnapshot {
  generation: number; population: number; meanUptake: number; meanTransfer: number;
  meanDivision: number; specialization: number; bestYield: number;
}
export interface CellExperiment { trace: CellSnapshot[]; final: Colony[]; mutationEvents: number; parameters: { generations: number; mutationRate: number; seed: number; env: CellEnvironment } }
const clamp = (v: number) => Math.max(0, Math.min(1, v));

// A two-cell colony shares acquired resources. A transfer gradient can benefit the
// recipient, but transfer has an explicit loss. This is a toy energy budget, not a
// simulation of real transport proteins or cell chemistry.
export function colonyYield(colony: Colony, env: CellEnvironment): number {
  const cells = colony.cells;
  const captured = cells.map(c => env.supply * c.uptake * (1 - c.transfer));
  const exported = cells.map(c => env.supply * c.uptake * c.transfer * (1 - env.transferLoss));
  return cells.reduce((sum, c, i) => sum + captured[i]! + exported[(i + cells.length - 1) % cells.length]! -
    env.upkeep * (c.maintenance + c.uptake * c.uptake + c.transfer * c.transfer), 0);
}

function variation(colony: Colony, r: () => number, rate: number): { daughter: Colony; mutations: number } {
  const cells = colony.cells.map(c => ({ ...c }));
  let mutations = 0;
  for (const cell of cells) for (const key of ['uptake', 'transfer', 'maintenance'] as const) {
    if (r() < rate) { cell[key] = clamp(cell[key] + (r() - 0.5) * 0.3); mutations++; }
  }
  return { daughter: { id: colony.id, parentId: colony.parentId, cells }, mutations };
}

// Observational only: contrast between the two cells, not an assigned 'specialist' label.
export function specializationOf(colony: Colony): number {
  const [a, b] = colony.cells;
  return (Math.abs(a!.uptake - b!.uptake) + Math.abs(a!.transfer - b!.transfer)) / 2;
}

export function cellExperiment(seed: number, generations = 300, mutationRate = 0.03,
  env: CellEnvironment = { supply: 1, transferLoss: 0.15, upkeep: 0.12 }): CellExperiment {
  if (!Number.isSafeInteger(seed) || !Number.isSafeInteger(generations) || generations < 1 || generations > 2000 ||
      !Number.isFinite(mutationRate) || mutationRate < 0 || mutationRate > 1 ||
      ![env.supply, env.transferLoss, env.upkeep].every(Number.isFinite) || env.supply < 0 ||
      env.transferLoss < 0 || env.transferLoss > 1 || env.upkeep < 0) throw new Error('Invalid cell experiment parameters');
  const size = 64;
  let nextId = size;
  let population: Colony[] = Array.from({ length: size }, (_, id) => ({ id, cells: [
    { uptake: 0.5, transfer: 0.5, maintenance: 0.5 }, { uptake: 0.5, transfer: 0.5, maintenance: 0.5 },
  ] }));
  const trace: CellSnapshot[] = [];
  let mutationEvents = 0;
  for (let generation = 1; generation <= generations; generation++) {
    const r = rng(hash(`c1-cells:${seed}:${generation}`));
    const yields = population.map(p => colonyYield(p, env));
    // Nonnegative reproductive weights: measured energetic yield, not a named target function.
    const weights = yields.map(y => Math.max(0, y) + 0.000001);
    const total = weights.reduce((a, b) => a + b, 0);
    const daughters: Colony[] = [];
    for (let i = 0; i < size; i++) {
      let draw = r() * total, parentIndex = size - 1;
      for (let j = 0; j < size; j++) { draw -= weights[j]!; if (draw <= 0) { parentIndex = j; break; } }
      const parent = population[parentIndex]!;
      const changed = variation(parent, r, mutationRate);
      mutationEvents += changed.mutations;
      daughters.push({ ...changed.daughter, id: nextId++, parentId: parent.id });
    }
    population = daughters;
    const mean = (f: (p: Colony) => number) => population.reduce((s, p) => s + f(p), 0) / size;
    trace.push({ generation, population: size,
      meanUptake: mean(p => p.cells.reduce((s, c) => s + c.uptake, 0) / p.cells.length),
      meanTransfer: mean(p => p.cells.reduce((s, c) => s + c.transfer, 0) / p.cells.length),
      meanDivision: mean(p => Math.abs(p.cells[0]!.uptake - p.cells[1]!.uptake)),
      specialization: mean(specializationOf), bestYield: Math.max(...population.map(p => colonyYield(p, env))) });
  }
  return { trace, final: population, mutationEvents, parameters: { generations, mutationRate, seed, env: { ...env } } };
}
