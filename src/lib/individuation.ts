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
import { planetaryAffordanceOf } from './planetary-affordance';
import { rollDice, readAt, type AmnesiacState, type Citation } from './amnesiac';
import { worldSeedOf } from './community-text';
import { hash, rng } from './library';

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
