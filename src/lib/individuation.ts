// The regularization mechanism discussed for Lala: PAV (planetary-affordance.ts) is one SLICE of
// the lala's glob-rubbing, not the whole fractal, and emergence of a "domain" (like the fixed,
// already-individuated human-genetics.ts we have today) is just what it looks like when a
// tendency's rubbing has settled -- the Julia-set precedent: iterate a simple rule, some starting
// points settle into a stable attractor ("regular"), others don't, and how far a given world got
// into that settling is the individuation degree, not an extra dial bolted on afterward.
//
// This module formalizes exactly one proof case: what human-genetics.ts's currently-fixed
// `FREQ.LCT = 0.3` would be if read as the FULLY-REGULARIZED limit of a settling process, instead
// of a bare constant, and what a less-regularized world's real (not fabricated) frequency would be.
//
// Two displacement terms, not one, because a slice of an irregular structure doesn't contain the
// information that explains all of its own irregularity:
//  - `pavPull`: the part of the displacement the computed slice CAN explain -- derived from PAV's
//    own continuous reading (planetary-affordance.ts's `raw`, before it was floored into an enum),
//    shrinking toward zero as individuation proceeds.
//  - `residual`: a second draw from a salt structurally independent of PAV's own fields -- the
//    honest acknowledgment that some displacement's real cause sits outside this slice entirely, the
//    same move world-facts.ts already makes for an unmatched belief (an honest unknown, never a
//    fabricated derivation), here applied to the engine's own generative logic rather than to a
//    resident's. Confirmed empirically uncorrelated with PAV's fields (see the verification script
//    referenced in AGENTS.md); each draw still carries a real citation, same discipline as PAV's own.
//
// Both terms are constructed to vanish to exactly zero at full individuation: "fully regularized"
// means nothing is left unexplained, an idealized limit no real, still-settling world actually
// reaches -- so FULL_ROUNDS is a reference point the formula must hit exactly, not a claim that any
// generated world sits there.
//
// Deliberately NOT wired into founderGenome/human-genetics.ts: same discipline as
// planetary-affordance.ts itself -- formalize and verify the mechanism in isolation first. Wiring it
// in would change what every existing seed's FREQ.LCT resolves to, exactly the reason PAV itself was
// left unconsumed.
import { planetaryAffordanceOf, type PAVField } from './planetary-affordance';
import { rollDice, readAt, type AmnesiacState, type Citation } from './amnesiac';
import { worldSeedOf } from './community-text';
import { hash, rng } from './library';
import type { Capacity } from './niche';

/** How many rounds of settling count as "fully regularized" -- the reference limit at which both
 *  displacement terms vanish and the result must equal today's shipped FREQ.LCT exactly. Not a
 *  claim about how many rounds any real world gets; see `individuationRoundsOf`. */
export const FULL_ROUNDS = 12;
const TODAY_FREQ_LCT = 0.3;
/** Bounds on each term's maximum possible displacement, small enough that the result always stays
 *  a valid probability and the PAV-explained part dominates the unexplained residual, the same
 *  ordering the fractal-slice framing implies (the slice explains most, but not all, of what's seen). */
const PAV_PULL_MAX = 0.12;
const RESIDUAL_MAX = 0.04;

/** How many rounds of settling this particular world's own history got -- deterministic per world
 *  (worldSeedOf), never random, never saved, same discipline as every other seeded draw here. Varies
 *  by playthrough, per the per-world individuation degree discussed for Lala; bounded so every world
 *  gets at least one round and the reference FULL_ROUNDS world is reachable but not guaranteed. */
export function individuationRoundsOf(s: AmnesiacState): number {
  return 1 + (hash(`${worldSeedOf(s)}:individuation:rounds`) >>> 0) % FULL_ROUNDS;
}

/** decay(rounds): 1 at rounds=0 (no settling at all), 0 at rounds>=FULL_ROUNDS (fully regularized).
 *  Linear, not because the real dynamics are linear, but because this proof case only needs the two
 *  endpoints to be exact and the interior to move monotonically between them -- a closed-form analog,
 *  not a claim about the true convergence rate of any particular attractor. */
const decay = (rounds: number): number => Math.max(0, 1 - rounds / FULL_ROUNDS);

export interface IndividuatedLocus {
  /** The real frequency this locus would use at this world's own individuation degree. Always a
   *  valid probability; equals exactly 0.3 when rounds >= FULL_ROUNDS. */
  frequency: number;
  rounds: number;
  pavPull: number;
  residual: number;
  /** Why each displacement term landed where it did -- real, openable source lines, same provenance
   *  discipline as planetary-affordance.ts's own citations. */
  citation: { pav: Citation; residual: Citation };
}

/** The one proof case: LCT's founder frequency read as a settling process rather than a bare
 *  constant. Pure and deterministic -- same seed, same world, always the same answer; nothing saved. */
export function individuatedLCT(s: AmnesiacState): IndividuatedLocus {
  const seed = worldSeedOf(s);
  const rounds = individuationRoundsOf(s);
  const d = decay(rounds);
  const pav = planetaryAffordanceOf(s);
  // Center PAV's continuous energy/fluid-medium reading on 0 (a raw value of 0.5 pulls nothing),
  // then scale to the bounded pull range. Two fields, not one, so the pull isn't just re-reading a
  // single enum's boundary; averaged rather than summed so it stays within PAV_PULL_MAX regardless.
  const centered = ((pav.raw.energyFlux - 0.5) + (pav.raw.fluidMedium - 0.5)) / 2;
  const pavPull = d * centered * 2 * PAV_PULL_MAX;
  const residualRaw = rng(hash(`${seed}:individuation:lct:residual`))() - 0.5;
  const residual = d * residualRaw * 2 * RESIDUAL_MAX;
  const frequency = Math.max(0, Math.min(1, TODAY_FREQ_LCT + pavPull + residual));
  const pavReading = readAt(rollDice(rng(hash(`${seed}:individuation:lct:pav:cite`))));
  const residualReading = readAt(rollDice(rng(hash(`${seed}:individuation:lct:residual:cite`))));
  return {
    frequency, rounds, pavPull, residual,
    citation: {
      pav: { text: pavReading.text, cite: pavReading.cite, note: `LCT displacement explained by this world's own planetary affordance: ${pavPull.toFixed(4)}` },
      residual: { text: residualReading.text, cite: residualReading.cite, note: `LCT displacement this slice cannot explain: ${residual.toFixed(4)}` },
    },
  };
}

// ---------- A second proof case: niche.ts's five capacities ----------
// Same regularization mechanism, applied to a different fixed category: niche.ts's CUES (the word
// list + seeded roll that produces brawn/dexterity/cunning/scruple/plasticity) is a hand-authored
// vocabulary and roll range, identical in every world -- the one gap the morality audit actually
// found (scruple's CUE words are an authored axiom, same category as belief-web.ts's AXIOMS array,
// but unlike every other fixed-threshold category here, it never varies per world). What a capacity
// actually IS in this engine is never the vocabulary: it's the role each plays downstream (scruple
// gates illicit trades and feeds stanceOf; plasticity feeds keepsFamilyTrade and culture's openness,
// etc.) -- so the vocabulary and roll range are shape, not identity, and can take a per-world pull the
// same way LCT's founder frequency does, without changing what any capacity means or does.
//
// Each capacity is paired with two PAV fields chosen for a stated, falsifiable reason (never an
// arbitrary pair), same provenance discipline as every citation in this codebase:
export const CAPACITY_PAV_FIELDS: Record<Capacity, readonly [PAVField, PAVField]> = {
  // Physical build answers to how hard the dominant medium pushes back (fluidDensity) and how intense
  // the driver a body works against day to day actually is (energyFlux) -- brawn is the capacity most
  // directly about mass and force, so it is paired with the two fields that are literally about force
  // and resistance, before any culture enters it.
  brawn: ['fluidDensity', 'energyFlux'],
  // Fine manual skill answers to how fast/workable the primary solvent is (fluidMedium) and what there
  // actually is to work finely with (mineralPrecipitation) -- a world with nothing but brine and vapor
  // affords less to be deft with than one with silica to flake or fibre to twist.
  dexterity: ['fluidMedium', 'mineralPrecipitation'],
  // Calculative cleverness answers to how durably a world's own past gets physically recorded at all
  // (inheritanceChannel -- the PAV field closest to "a substrate for holding information") and what
  // there is to reckon with (mineralPrecipitation) -- cunning is the capacity most about tracking and
  // using what is around you.
  cunning: ['inheritanceChannel', 'mineralPrecipitation'],
  // Scruple -- the one capacity the morality audit actually turned on -- answers to how fast an
  // unmaintained promise or debt rots if nobody enforces it (dissipationRate) and how traceably a
  // wrong stays on record once done (inheritanceChannel): a glass-static, well-recorded world
  // plausibly breeds more law than a rapid-weathering one where nothing sticks regardless.
  scruple: ['dissipationRate', 'inheritanceChannel'],
  // Plasticity (openness to change vs. fixity to custom) answers to how changeable the world's own
  // underlying physics is -- the same two fields `individuatedLCT` already reads (a chaotic-flaring
  // driver and a fast aqueous medium vs. a steady-thermal, viscous one) -- picked again here on
  // purpose: a changeable world and a disposition to wander are the same kind of thing at two scales.
  plasticity: ['energyFlux', 'fluidMedium'],
};

// Capacities live on a -2..2 scale (range 4), not a 0..1 probability, so the bounds are the same two
// fractions PAV_PULL_MAX/RESIDUAL_MAX use of their own range (0.12 and 0.04), scaled onto that range --
// not independently chosen numbers, so the two proof cases stay comparable.
export const CAPACITY_PULL_MAX = 0.12 * 4;
export const CAPACITY_RESIDUAL_MAX = 0.04 * 4;

export interface IndividuatedCapacityBias {
  capacity: Capacity;
  rounds: number;
  /** The part of the bias this world's own planetary affordance explains. */
  pull: number;
  /** The part this slice cannot explain -- drawn from a salt independent of PAV's own fields. */
  residual: number;
  /** pull + residual: the one number a consumer would add to whatever capacitiesOf() otherwise
   *  computes. Not clamped here -- clamping is capacitiesOf()'s own job, same as it is today. */
  total: number;
  citation: { pav: Citation; residual: Citation };
}

/** The same two-term settling process as `individuatedLCT`, generalized to all five capacities.
 *  Deliberately NOT wired into `niche.ts`'s `capacitiesOf`: formalized and verified in isolation
 *  first, same discipline PAV and `individuatedLCT` were both built under. Wiring it in would change
 *  every existing seed's capacities and therefore every niche/stance/culture outcome downstream --
 *  that is a separate, deliberate decision, not a side effect of formalizing the term. */
export function individuatedCapacityBias(s: AmnesiacState, capacity: Capacity): IndividuatedCapacityBias {
  const seed = worldSeedOf(s);
  const rounds = individuationRoundsOf(s);
  const d = decay(rounds);
  const [fa, fb] = CAPACITY_PAV_FIELDS[capacity];
  const pav = planetaryAffordanceOf(s);
  const centered = ((pav.raw[fa] - 0.5) + (pav.raw[fb] - 0.5)) / 2;
  const pull = d * centered * 2 * CAPACITY_PULL_MAX;
  const residualRaw = rng(hash(`${seed}:individuation:capacity:${capacity}:residual`))() - 0.5;
  const residual = d * residualRaw * 2 * CAPACITY_RESIDUAL_MAX;
  const pavReading = readAt(rollDice(rng(hash(`${seed}:individuation:capacity:${capacity}:pav:cite`))));
  const residualReading = readAt(rollDice(rng(hash(`${seed}:individuation:capacity:${capacity}:residual:cite`))));
  return {
    capacity, rounds, pull, residual, total: pull + residual,
    citation: {
      pav: { text: pavReading.text, cite: pavReading.cite, note: `${capacity} displacement explained by this world's own planetary affordance: ${pull.toFixed(4)}` },
      residual: { text: residualReading.text, cite: residualReading.cite, note: `${capacity} displacement this slice cannot explain: ${residual.toFixed(4)}` },
    },
  };
}
