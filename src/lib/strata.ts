import type { PlanetaryAffordanceVector as PAV } from './planetary-affordance';
import type { Terrain } from './world-canvas';

/**
 * Strata and the gases behind them, laid on the ground geology.ts made (nothing is assigned a colour or a rock):
 *  - volcanoes and rifts vent gas; which gas is set by the world's mineral chemistry (its precipitation regime);
 *  - the gas dissolves into the world's solvent in proportion to how well that solvent holds it, shifting the fluid acid or alkaline;
 *    what stays out is atmosphere, and traps heat;
 *  - acid fluid and a fast-decay world weather the high ground faster; the weathered stuff is carried down each cell's river to the
 *    nearest sink or sea and laid there as sediment;
 *  - seas lay down what the chemistry precipitates (carbonate, silica, iron bands); closed dry basins lay evaporite; volcanoes lay ash.
 * The surface rock of a cell is its top layer after the weathering; a mountain shows older layers than a basin. Engine posits (stated,
 * not calibrated): the gas for each chemistry, each solvent's solubility, the epoch count and the rates below.
 */
export type Gas = 'carbonic' | 'sulfurous' | 'reducing' | 'halide';
export type Rock = 'basement' | 'carbonate' | 'silica' | 'iron' | 'evaporite' | 'ash' | 'sediment';
export interface Layer { kind: Rock; thick: number; /** 0..1: when in the history it was laid. */ at: number }
export interface Atmosphere { vented: Gas; emission: number; dissolved: number; free: number; /** -1 alkaline .. +1 acid */ acidity: number; weathering: number; greenhouse: number }
export interface Strata { columns: Layer[][]; atmosphere: Atmosphere; vents: number[]; eroded: number; deposited: number }
export const EPOCHS = 12;
const GAS: Record<PAV['mineralPrecipitation'], Gas> = { 'carbon-neutral': 'carbonic', 'silica-heavy': 'sulfurous', 'ferrous-alkaline': 'reducing', 'evaporite-brine': 'halide' };
const ACID: Record<Gas, number> = { carbonic: 0.5, sulfurous: 1, reducing: -0.6, halide: 0.8 };
const HOLDS: Record<PAV['fluidMedium'], number> = { 'aqueous-rapid': 0.8, 'viscous-hydrocarbon': 0.25, ammoniacal: 0.9, 'vapor-sparse': 0 };
const DECAY: Record<PAV['dissipationRate'], number> = { 'rapid-weathering': 1, 'mineralizing-preservation': 0.5, 'glass-static': 0.15 };
const LAID: Record<PAV['mineralPrecipitation'], Rock> = { 'carbon-neutral': 'carbonate', 'silica-heavy': 'silica', 'ferrous-alkaline': 'iron', 'evaporite-brine': 'evaporite' };

export function layStrata(t: Terrain, pav: PAV | undefined, seed: number, vigor = 0.7): Strata {
  const n = t.cells.length, chem = pav?.mineralPrecipitation ?? 'carbon-neutral', gas = GAS[chem];
  const vents = t.cells.filter(c => c.rock === 'volcano' || c.rock === 'rift').map(c => c.id);
  const emission = n ? Math.min(1, vigor * (vents.length / n) * 6) : 0, holds = pav ? HOLDS[pav.fluidMedium] : 0.5;
  const dissolved = emission * holds, free = emission - dissolved, acidity = Math.max(-1, Math.min(1, ACID[gas] * dissolved * 2));
  const decay = pav ? DECAY[pav.dissipationRate] : 0.5, weathering = decay * (0.35 + 0.65 * Math.max(0, acidity + 0.3));
  const atmosphere: Atmosphere = { vented: gas, emission, dissolved, free, acidity, weathering, greenhouse: Math.min(1, free * 1.5 + (pav?.fluidDensity === 'thin-gaseous' ? 0 : 0.05)) };
  const columns: Layer[][] = t.cells.map(c => [{ kind: 'basement', thick: Math.max(0.2, 0.6 + c.elev * 0.4), at: 0 }]);
  const wet = (pav?.fluidMedium ?? 'aqueous-rapid') !== 'vapor-sparse';
  let eroded = 0, deposited = 0;
  const order = [...t.cells].sort((a, b) => b.elev - a.elev);
  for (let e = 1; e <= EPOCHS; e++) {
    const at = e / EPOCHS, pending = new Map<number, number>();
    for (const c of order) {
      const col = columns[c.id]!;
      if (c.sea && wet) col.push({ kind: LAID[chem], thick: 0.08 + 0.1 * (1 - c.elev) * (0.5 + c.moist), at });
      else if (c.sink && chem === 'evaporite-brine' && c.moist < 0.7) col.push({ kind: 'evaporite', thick: 0.1, at });
      else if (c.sink && !c.sea && c.acc > 3) col.push({ kind: 'sediment', thick: 0.04, at });
      if (c.rock === 'volcano') col.push({ kind: 'ash', thick: 0.12 + 0.06 * vigor, at });
      if (!c.sea && c.elev > 0.15 && wet) {
        const take = Math.min(topThick(col) * 0.6, weathering * 0.05 * (c.elev - 0.1) * (0.4 + c.moist)), top = col[col.length - 1]!;
        if (take > 0.002 && col.length > 1) { top.thick -= take; eroded += take; let d = c.down, hops = 0; while (d >= 0 && !t.cells[d]!.sink && hops++ < 40) d = t.cells[d]!.down; if (d >= 0) pending.set(d, (pending.get(d) ?? 0) + take); else deposited += 0; }
        if (top.thick <= 0.002 && col.length > 1) col.pop();
      }
    }
    for (const [d, amt] of pending) { columns[d]!.push({ kind: 'sediment', thick: amt, at }); deposited += amt; }
  }
  void seed;
  return { columns, atmosphere, vents, eroded, deposited };
}
const topThick = (col: Layer[]) => col[col.length - 1]?.thick ?? 0;

/** What the ground shows at a fraction T of the history: the top layer laid by then, and how many layers stand. */
export function surfaceAt(s: Strata, id: number, T: number): { kind: Rock; height: number } {
  const col = (s.columns[id] ?? []).filter(l => l.at <= T), top = col[col.length - 1];
  return { kind: top?.kind ?? 'basement', height: col.reduce((a, l) => a + l.thick, 0) };
}
