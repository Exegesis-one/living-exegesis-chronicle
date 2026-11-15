import type { Terrain } from './world-canvas';
import type { PlanetaryAffordanceVector } from './planetary-affordance';

/** Bounded, deterministic solvent cycle. Rates are uncalibrated engine hypotheses.
 * Transfers conserve water; atmosphere is not an infinite rain source. No saved history is added. */
export interface WaterCycle {
  surface: Float64Array; soil: Float64Array; vapor: Float64Array;
  evaporated: Float64Array; rain: Float64Array; runoff: Float64Array;
  total: number;
}
export function waterTotal(w: WaterCycle): number {
  let total = 0;
  for (let i = 0; i < w.surface.length; i++) total += (w.surface[i] ?? 0) + (w.soil[i] ?? 0) + (w.vapor[i] ?? 0);
  return total;
}
export function beginWaterCycle(t: Terrain): WaterCycle {
  const n = t.cells.length;
  const w: WaterCycle = { surface: new Float64Array(n), soil: new Float64Array(n), vapor: new Float64Array(n), evaporated: new Float64Array(n), rain: new Float64Array(n), runoff: new Float64Array(n), total: 0 };
  for (const c of t.cells) { w.surface[c.id] = c.sea ? 8 : c.sink ? 0.8 : 0.12; w.soil[c.id] = c.sea ? 0 : 0.25; }
  w.total = waterTotal(w); return w;
}
export function stepWaterCycle(t: Terrain, w: WaterCycle, pav?: PlanetaryAffordanceVector): void {
  const heat = pav?.energyFlux === 'low-geothermal' ? 0.4 : pav?.energyFlux === 'chaotic-flaring' ? 1.4 : 1;
  const volatility = pav?.fluidMedium === 'viscous-hydrocarbon' ? 0.3 : pav?.fluidMedium === 'ammoniacal' ? 1.2 : 1;
  w.evaporated.fill(0); w.rain.fill(0); w.runoff.fill(0);
  // Evaporation and plant/soil moisture return precede transport; every term pays its source.
  for (const c of t.cells) {
    const i = c.id, e = Math.min(w.surface[i] ?? 0, 0.055 * heat * volatility), s = Math.min(w.soil[i] ?? 0, 0.012 * heat);
    w.surface[i] = (w.surface[i] ?? 0) - e; w.soil[i] = (w.soil[i] ?? 0) - s; w.vapor[i] = (w.vapor[i] ?? 0) + e + s; w.evaporated[i] = e + s;
  }
  const transported = new Float64Array(w.vapor.length);
  for (const c of t.cells) {
    // A world-wide prevailing wind; rising air cools on windward uplands.
    let downwind = c;
    for (const i of c.near) { const o = t.cells[i]; if (o && o.x > downwind.x) downwind = o; }
    const moved = (w.vapor[c.id] ?? 0) * 0.3;
    transported[c.id] = (transported[c.id] ?? 0) + (w.vapor[c.id] ?? 0) - moved;
    transported[downwind.id] = (transported[downwind.id] ?? 0) + moved;
  }
  w.vapor.set(transported);
  for (const c of t.cells) {
    const i = c.id, capacity = Math.max(0.025, 0.13 * heat - Math.max(0, c.elev) * 0.065);
    const rain = Math.max(0, (w.vapor[i] ?? 0) - capacity) * 0.65;
    w.vapor[i] = (w.vapor[i] ?? 0) - rain; w.surface[i] = (w.surface[i] ?? 0) + rain; w.rain[i] = rain;
    if (!c.sea) { const soak = Math.min(w.surface[i] ?? 0, Math.max(0, 0.8 - (w.soil[i] ?? 0)) * (c.substrate?.porosity ?? 0.4) * 0.2); w.surface[i] = (w.surface[i] ?? 0) - soak; w.soil[i] = (w.soil[i] ?? 0) + soak; }
  }
  // Strictly descending edges prevent cycles; sinks retain lakes and oceans.
  for (const c of [...t.cells].sort((a, b) => b.elev - a.elev)) {
    const target = t.cells[c.down];
    if (!target || target.elev >= c.elev || c.sea) continue;
    const flow = (w.surface[c.id] ?? 0) * 0.4;
    w.surface[c.id] = (w.surface[c.id] ?? 0) - flow; w.surface[target.id] = (w.surface[target.id] ?? 0) + flow; w.runoff[c.id] = flow;
  }
}
export function replayWaterCycle(t: Terrain, pav: PlanetaryAffordanceVector | undefined, steps: number): WaterCycle {
  const w = beginWaterCycle(t);
  for (let i = 0; i < steps; i++) stepWaterCycle(t, w, pav);
  return w;
}