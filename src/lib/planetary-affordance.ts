// Layer 0 of the derivation ladder discussed for EXEGESIS: the Planetary Affordance Vector (PAV).
// Six closed enums describing what kind of world this even is -- energy driver, solvent, mineral
// chemistry, fluid density, inheritance channel, decay rate -- derived once, deterministically, from
// the world's own stable seed (worldSeedOf, community-text.ts). Never random, never saved: the same
// discipline every other seeded draw in this codebase already follows (species.ts, hydrology.ts,
// human-genetics.ts). Each field's citation is a real, openable source line, the same provenance
// pattern composedTradeCitation/cite() already use elsewhere in evolution.ts -- the citation grounds
// the DRAW (why this seed landed on this value), never a claim that the quoted line is "about"
// chemistry or physics.
//
// This module only formalizes and grounds the vector itself. It is not yet consumed by
// materials-science.ts, species.ts, niche.ts or anything else: wiring it in would change which
// mechanical regime every existing world/seed resolves to, which would ripple through every
// downstream system that reads MechanicalRegime (species.ts, niche.ts, composed-trades.ts,
// phoneme-emergence.ts) and break hash-pinned fixtures (cultural-archaeology.test.ts's own comment
// warns this exact thing already happened once with phoneme-emergence.ts's substrate rules). That
// wiring is a separate, deliberate decision, not a side effect of formalizing the type.
import { rollDice, readAt, type AmnesiacState, type Citation } from './amnesiac';
import { worldSeedOf } from './community-text';
import { hash, rng } from './library';

export type EnergyFlux = 'high-periodic' | 'steady-thermal' | 'chaotic-flaring' | 'low-geothermal';
export type FluidMedium = 'aqueous-rapid' | 'viscous-hydrocarbon' | 'ammoniacal' | 'vapor-sparse';
export type MineralPrecipitation = 'carbon-neutral' | 'silica-heavy' | 'ferrous-alkaline' | 'evaporite-brine';
export type FluidDensity = 'thin-gaseous' | 'dense-supercritical' | 'shallow-marine' | 'deep-abyssal';
export type InheritanceChannel = 'molecular-nucleic' | 'mineral-epitaxy' | 'hydrological-imprinting' | 'symbiotic-inoculation';
export type DissipationRate = 'rapid-weathering' | 'mineralizing-preservation' | 'glass-static';

export type PAVField = 'energyFlux' | 'fluidMedium' | 'mineralPrecipitation' | 'fluidDensity' | 'inheritanceChannel' | 'dissipationRate';

export interface PlanetaryAffordanceVector {
  /** Thermodynamic driver: tidal surge, steady insolation, flare variability, or mantle heat alone. */
  energyFlux: EnergyFlux;
  /** Primary solvent and its cycle: fast water, slow hydrocarbon, ammonia, or a thin vapor regime. */
  fluidMedium: FluidMedium;
  /** What's in runaway solution vs. precipitate: carbon-neutral, silica-heavy, iron/alkaline, or brine. */
  mineralPrecipitation: MineralPrecipitation;
  /** Density/shear of the dominant fluid column: thin gas, dense supercritical, shallow sea, deep abyss. */
  fluidDensity: FluidDensity;
  /** Where the past gets physically recorded before biology exists -- Earth's DNA is one option, not the only one. */
  inheritanceChannel: InheritanceChannel;
  /** How fast an unmaintained structure decays once nothing is actively sustaining it. */
  dissipationRate: DissipationRate;
  /** Why each field landed where it did -- a real, openable source line, exactly as composed trades and
   *  world events are grounded; the line is the draw's provenance, not an assertion about its meaning. */
  citation: Record<PAVField, Citation>;
  /** The continuous [0,1) reading each field's enum was floored from, kept rather than discarded so a
   *  downstream consumer (individuation.ts) can read PAV as a real continuous input instead of an
   *  already-finished category. Purely additive: every existing field above is unchanged by this. */
  raw: Record<PAVField, number>;
}

const OPTIONS = {
  energyFlux: ['high-periodic', 'steady-thermal', 'chaotic-flaring', 'low-geothermal'] as const,
  fluidMedium: ['aqueous-rapid', 'viscous-hydrocarbon', 'ammoniacal', 'vapor-sparse'] as const,
  mineralPrecipitation: ['carbon-neutral', 'silica-heavy', 'ferrous-alkaline', 'evaporite-brine'] as const,
  fluidDensity: ['thin-gaseous', 'dense-supercritical', 'shallow-marine', 'deep-abyssal'] as const,
  inheritanceChannel: ['molecular-nucleic', 'mineral-epitaxy', 'hydrological-imprinting', 'symbiotic-inoculation'] as const,
  dissipationRate: ['rapid-weathering', 'mineralizing-preservation', 'glass-static'] as const,
};

function draw<T extends string>(seed: number, field: string, options: readonly T[], native = false): { value: T; citation: Citation; raw: number } {
  // Not `hash(...) % options.length` directly: for these close, same-structure salts (one seed,
  // five-odd field-name suffixes differing only in a short trailing word), FNV-1a's raw low bits
  // correlate strongly across fields -- confirmed empirically (15 real generated worlds collapsed
  // into 9 duplicate profiles, with the same 5 fields moving together almost every time). Routing
  // the hash through the project's own rng() mixer first, the same step cite()/rollDice already
  // take, restores real independence (same 15 worlds then gave 15 distinct profiles).
  const raw = rng(hash(`${seed}:pav:${field}`))();
  const idx = Math.floor(raw * options.length);
  const value = options[idx];
  if (!value) throw new Error('No planetary affordance available');
  if (native) return { value, raw, citation: { text: `${field}: ${value}; seeded reading ${raw}`, cite: `ias:${seed}:${field}`, note: 'Engine hypothesis; seeded physical affordance, not a literary cause.' } };
  const reading = readAt(rollDice(rng(hash(`${seed}:pav:${field}:cite`))));
  return { value, raw, citation: { text: reading.text, cite: reading.cite, note: `root affordance ${field} = ${value}` } };
}

/** Pure and deterministic: the same world seed always yields the same vector, and nothing is saved,
 *  so this can be called as freely as hydrology.ts or species.ts already are. */
export function planetaryAffordanceOf(s: AmnesiacState, native = false): PlanetaryAffordanceVector {
  const seed = worldSeedOf(s);
  const energyFlux = draw(seed, 'energyFlux', OPTIONS.energyFlux, native);
  const fluidMedium = draw(seed, 'fluidMedium', OPTIONS.fluidMedium, native);
  const mineralPrecipitation = draw(seed, 'mineralPrecipitation', OPTIONS.mineralPrecipitation, native);
  const fluidDensity = draw(seed, 'fluidDensity', OPTIONS.fluidDensity, native);
  const inheritanceChannel = draw(seed, 'inheritanceChannel', OPTIONS.inheritanceChannel, native);
  const dissipationRate = draw(seed, 'dissipationRate', OPTIONS.dissipationRate, native);
  return {
    energyFlux: energyFlux.value, fluidMedium: fluidMedium.value, mineralPrecipitation: mineralPrecipitation.value,
    fluidDensity: fluidDensity.value, inheritanceChannel: inheritanceChannel.value, dissipationRate: dissipationRate.value,
    citation: {
      energyFlux: energyFlux.citation, fluidMedium: fluidMedium.citation, mineralPrecipitation: mineralPrecipitation.citation,
      fluidDensity: fluidDensity.citation, inheritanceChannel: inheritanceChannel.citation, dissipationRate: dissipationRate.citation,
    },
    raw: {
      energyFlux: energyFlux.raw, fluidMedium: fluidMedium.raw, mineralPrecipitation: mineralPrecipitation.raw,
      fluidDensity: fluidDensity.raw, inheritanceChannel: inheritanceChannel.raw, dissipationRate: dissipationRate.raw,
    },
  };
}
