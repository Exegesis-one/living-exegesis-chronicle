// What a world's IAS (its planetary affordance vector) settles before any people are plotted in it.
// Each reading is a physical posit of this engine's own, stated with its reason and open to
// revision; none is asserted in-world. A trial that finds a reading wrong should change it HERE,
// in one place, and record the fault in trial-log.ts.
import type { PlanetaryAffordanceVector } from '../planetary-affordance';
import { carryingOf, type Carrying } from '../signal-channels';

export interface Reading<T> { value: T; why: string }
export interface WorldReading {
  carrying: Carrying;
  /** Whether the world itself keeps time that a calendar could hang on. */
  cycle: Reading<'regular' | 'irregular' | 'none'>;
  /** Whether things press down under their own weight or float in what surrounds them. */
  bearing: Reading<'weight' | 'buoyant'>;
  /** Whether an open flame can be kept. */
  fire: Reading<boolean>;
  /** Whether a thing left alone lasts or has to be renewed. */
  persistence: Reading<'lasting' | 'renewed'>;
}

export function readWorld(pav: Pick<PlanetaryAffordanceVector, 'energyFlux' | 'fluidMedium' | 'fluidDensity' | 'dissipationRate'>): WorldReading {
  const cycle: WorldReading['cycle'] = pav.energyFlux === 'high-periodic' ? { value: 'regular', why: 'a periodic driver returns on a beat a people can count' }
    : pav.energyFlux === 'chaotic-flaring' ? { value: 'irregular', why: 'a flaring driver returns, but on no beat that can be counted ahead' }
    : { value: 'none', why: 'a steady driver gives no seasons: nothing in the world marks one stretch of time from the next' };
  const bearing: WorldReading['bearing'] = pav.fluidDensity === 'thin-gaseous' ? { value: 'weight', why: 'a thin gas holds nothing up, so everything built bears its own weight' }
    : { value: 'buoyant', why: 'a dense surrounding fluid holds things up and pushes them sideways' };
  const fire: WorldReading['fire'] = pav.fluidDensity === 'thin-gaseous' ? { value: true, why: 'there is a gas for a flame to burn in' }
    : { value: false, why: 'a people living inside a dense fluid has no gas to keep a flame in' };
  const persistence: WorldReading['persistence'] = pav.dissipationRate === 'rapid-weathering' ? { value: 'renewed', why: 'what is left alone weathers away quickly' }
    : { value: 'lasting', why: 'what is left alone is preserved' };
  return { carrying: carryingOf(pav), cycle, bearing, fire, persistence };
}
