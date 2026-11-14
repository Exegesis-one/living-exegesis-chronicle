// Developmental Basin -> Ecological Strategy (middle layer, instrumentation only; wired into no game system).
// Pure function of a developmental path and the PAV. No templates, names or appearance. All mappings are
// engine posits (our own, not scholarship) unless a source is named.
import type { PlanetaryAffordanceVector as PAV } from './planetary-affordance';

export type TrophicRole = 'autotroph-symbiont' | 'filter-feeder' | 'grazer-detritivore' | 'ambush-predator' | 'pursuit-predator' | 'colonial-scavenger';
export type Substrate = 'sessile-anchored' | 'pelagic-buoyant' | 'benthic-crawler' | 'terrestrial-cursorial' | 'aerial-drift';
export type Cadence = 'broadcast-clutch' | 'brood-k-selected' | 'colonial-budding';
export type SocialTopology = 'solitary-territorial' | 'loose-aggregation' | 'kin-band' | 'eusocial-mat';
export type Temperament = 'skittish-flight' | 'aggressive-territorial' | 'inquisitive-neutral' | 'mutualist-symbiont';

export interface EcologicalStrategy { trophic: TrophicRole; substrate: Substrate; cadence: Cadence; social: SocialTopology; temperament: Temperament }

/** Splits a developmental path ("tier:option" ids, six tiers) into its options. */
export function pathParts(path: readonly string[]) {
  const o = path.map(p => p.split(':')[1]!);
  return { growth: o[0]!, org: o[1]!, support: o[2]!, transport: o[3]!, sensing: o[4]!, manip: o[5]! };
}

export function ecologicalStrategyOf(path: readonly string[], pav: PAV): EcologicalStrategy {
  const p = pathParts(path); const d = pav.fluidDensity;
  const colonial = p.org === 'colonial' || p.growth === 'modular-colonial';
  const substrate: Substrate =
    p.growth === 'modular-colonial' || p.growth === 'compartmental-accretion' ? 'sessile-anchored'
    : d === 'thin-gaseous' ? (p.support === 'hydrostatic' || p.support === 'fibrous' ? 'aerial-drift' : 'terrestrial-cursorial')
    : p.support === 'hydrostatic' ? 'pelagic-buoyant' : 'benthic-crawler';
  // predation needs concentrated sensing and a grasping/oral effector (posit)
  const trophic: TrophicRole =
    colonial ? (pav.energyFlux === 'low-geothermal' ? 'colonial-scavenger' : 'autotroph-symbiont')
    : substrate === 'sessile-anchored' ? 'filter-feeder'
    : (p.sensing === 'cephalized' || p.sensing === 'clustered') ? (p.transport === 'branching-distribution' || p.transport === 'pulsing-cavities' ? 'pursuit-predator' : 'ambush-predator')
    : 'grazer-detritivore';
  // high dissipation favours many cheap offspring; cephalized bilaterals favour brood investment (posit)
  const cadence: Cadence = colonial ? 'colonial-budding'
    : pav.dissipationRate === 'rapid-weathering' || p.sensing === 'distributed' ? 'broadcast-clutch' : p.org === 'bilateral' ? 'brood-k-selected' : 'broadcast-clutch';
  const social: SocialTopology = colonial ? 'eusocial-mat' : p.org === 'networked' ? 'kin-band'
    : p.org === 'bilateral' && cadence === 'brood-k-selected' ? 'kin-band' : p.org === 'layered' ? 'loose-aggregation' : 'solitary-territorial';
  const temperament: Temperament = trophic === 'autotroph-symbiont' ? 'mutualist-symbiont'
    : trophic.endsWith('predator') ? (social === 'solitary-territorial' ? 'aggressive-territorial' : 'inquisitive-neutral')
    : social === 'kin-band' ? 'inquisitive-neutral' : 'skittish-flight';
  return { trophic, substrate, cadence, social, temperament };
}
