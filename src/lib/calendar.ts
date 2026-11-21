// The year, read from the IAS instead of scripted (default off: `CALENDAR.on`).
// The IAS fixes only continuous readings (planetary-affordance `raw`); everything here is an engine posit
// stated beside the line that uses it. There is no orbit or axis in the cascade, so "tilt" is a posit
// drawn per world; what the IAS decides is how long the year is, how far a tilt shows, and whether anything
// outside the planet drives a cycle at all.
import { hash, rng } from './library';

export const CALENDAR = { on: false };
/** The scripted year this replaces: four seasons of 240 ticks, temperature .5 .8 .45 .15 (mean .475). */
export const SCRIPTED_YEAR = 960;
const MEAN = 0.475, SWING = 0.325;

export interface Calendar {
  /** Ticks in one year. IAS: the energy driver (raw energyFlux), 0.6x to 1.4x the scripted year. */
  year: number;
  /** How far the year swings (0 = no seasons), 0..1 of the scripted swing. Posit: tilt (seeded) x damping by a dense medium (fluidDensity); an outside driver is needed at all (low-geothermal = mantle heat only: ~0). */
  amp: number;
  /** Chaotic-flaring drivers vary the swing year to year (+-0.5). */
  flare: boolean;
  /** True when the swing is large enough that quarters of the year deserve season names. */
  seasonal: boolean;
  /** Share of standing fruit that spoils each ecology step. IAS: the decay rate (raw dissipationRate), from 0.35 (rapid weathering) to 0.05 (glass-static). Posit: the range. */
  rot: number;
}

const rawOf = (seed: number, field: string) => rng(hash(`${seed}:pav:${field}`))();
const memo = new Map<number, Calendar>();
/** Same continuous readings as `planetaryAffordanceOf(...).raw` (checked in calendar.test.ts), without importing the world state. */
export function calendarOf(seed: number): Calendar {
  const hit = memo.get(seed); if (hit) return hit;
  const flux = rawOf(seed, 'energyFlux'), dens = rawOf(seed, 'fluidDensity');
  // energyFlux options in order: high-periodic, steady-thermal, chaotic-flaring, low-geothermal (quarters of raw).
  const driven = flux < 0.75, tilt = rng(hash(`${seed}:tilt`))();
  const amp = driven ? Math.min(1, tilt * 1.4 * (1 - 0.6 * dens)) : 0.05 * tilt;
  const c: Calendar = { year: Math.round(SCRIPTED_YEAR * (0.6 + 0.8 * flux)), amp, flare: flux >= 0.5 && flux < 0.75, seasonal: amp >= 0.2, rot: 0.35 - 0.3 * rawOf(seed, 'dissipationRate') };
  if (memo.size > 64) memo.clear(); memo.set(seed, c); return c;
}

/** Position in the year, 0..1, and which year it is. */
export function phaseOf(ticks: number, c: Calendar) { const y = ticks / c.year; return { phase: y - Math.floor(y), n: Math.floor(y) }; }

/** Temperature (0..1) from the phase: the scripted table's mean and swing, scaled by the world's own amplitude. Peak at three eighths of the year, as the table's summer. */
export function temperatureAt(ticks: number, seed: number): number {
  const c = calendarOf(seed), { phase, n } = phaseOf(ticks, c);
  const a = c.amp * (c.flare ? 0.5 + (hash(`${seed}:flare:${n}`) % 100) / 100 : 1);
  return Math.max(0, Math.min(1, MEAN + SWING * Math.min(1.2, a) * Math.sin(2 * Math.PI * (phase - 0.125))));
}
/** Season name, a read-time classifier of the phase (quarters); in a world without seasons the names are only quarters. */
export const quarterOf = (ticks: number, seed: number) => Math.min(3, Math.floor(phaseOf(ticks, calendarOf(seed)).phase * 4));
