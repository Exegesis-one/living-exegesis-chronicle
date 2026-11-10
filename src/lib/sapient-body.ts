// The first node after the IAS: the speaking creature's own body. Held to a humanoid frame (two
// sexes, kin, hands), but its mouth and the way it rears its young vary by world, and those two
// facts decide how the prelinguistic rules (vocal-frame.ts, first-words.ts) come out for it. The
// rules stay the same in every world; the body they run through does not.
//
// A body is POSITED and then CHECKED, and only what failed is revised -- the posit-and-revise loop
// in its smallest form. Every rejected posit is kept with the condition it failed, so a world's body
// carries the record of what it could not have been.
//
// The two tables below are posits about anatomy, each with its stated reason, open to revision.
// They are not claims of in-world fact and not drawn from the IAS yet: the draw is seeded by the
// world, and constraints from the planetary affordance vector are a later revision.
//
// Pure, read-time, nothing saved. Deliberately NOT wired into portraits, genetics, kinship or
// speech: residents are still drawn and inherited as humans everywhere else.
import type { AmnesiacState } from './amnesiac';
import { worldSeedOf } from './community-text';
import { hash, rng } from './library';
import { FAUNA_SLOTS, type FaunaGenes } from './species';
import { HUMANOID, frameSyllables, type VocalApparatus } from './vocal-frame';

export type Mouth = FaunaGenes['mouth'];
/** How the young are fed. Suckled: at the body, mouth sealed on it. Provisioned: food is brought and
 *  the young gape and call for it. Self-feeding: the young feed themselves from the start and only
 *  follow their carers. */
export type Rearing = 'suckled' | 'provisioned' | 'self-feeding';
export const REARINGS: readonly Rearing[] = ['suckled', 'provisioned', 'self-feeding'];

/** Which articulators each mouth has to make syllables with (vocal-frame.ts).
 *  - teeth: the lipped, tongued mouth; everything.
 *  - beak: a rigid bill has no lips to close and no soft palate to open the nose, but the bill
 *    opens and shuts and there is a tongue inside it.
 *  - mandible: sideways jaws still cycle, but with no lips, no tongue tip and no nasal passage only
 *    the back of the mouth is left to shape sound.
 *  - proboscis: a feeding tube has no jaw to open and close, so there is no cycle to carry a syllable.
 *  - filter: a wide lipped mouth that seals and has a nasal passage, with a broad tongue body but
 *    no tip to it. */
export const APPARATUS_OF_MOUTH: Record<Mouth, VocalApparatus> = {
  teeth: HUMANOID,
  beak: { jaw: true, lips: false, tongueTip: true, tongueBody: true, softPalate: false },
  mandible: { jaw: true, lips: false, tongueTip: false, tongueBody: true, softPalate: false },
  proboscis: { jaw: false, lips: false, tongueTip: false, tongueBody: false, softPalate: false },
  filter: { jaw: true, lips: true, tongueTip: false, tongueBody: true, softPalate: true },
};
/** Mouths that can close around a teat: suckling needs lips to seal with. */
const CAN_SEAL: ReadonlySet<Mouth> = new Set(['teeth', 'filter']);

export interface SapientBody { mouth: Mouth; rearing: Rearing; apparatus: VocalApparatus }
/** The body every resident has been assumed to have until now. */
export const HUMAN_BODY: SapientBody = { mouth: 'teeth', rearing: 'suckled', apparatus: HUMANOID };
export const bodyOf = (mouth: Mouth, rearing: Rearing): SapientBody => ({ mouth, rearing, apparatus: APPARATUS_OF_MOUTH[mouth] });

export type FailedCondition = 'speech' | 'rearing';
/** The conditions a posited body must meet, in order. Speech first: a world whose creature cannot
 *  speak is not one this engine builds. One syllable is a noise, not a contrast, so two are needed. */
export function failedCondition(b: SapientBody): { condition: FailedCondition; why: string } | undefined {
  const syllables = frameSyllables(b.apparatus).length;
  if (syllables < 2) return { condition: 'speech', why: syllables ? `a ${b.mouth} mouth yields one syllable, and one syllable cannot tell two things apart` : `a ${b.mouth} mouth has no jaw cycle to carry a syllable` };
  if (b.rearing === 'suckled' && !CAN_SEAL.has(b.mouth)) return { condition: 'rearing', why: `a ${b.mouth} mouth cannot seal to suckle` };
  return undefined;
}

export interface PositedBody extends SapientBody {
  /** Every posit that was tried and revised, in order, with the condition it failed. */
  rejected: { mouth: Mouth; rearing: Rearing; condition: FailedCondition; why: string }[];
  /** False only if the revision budget ran out; the last posit is then returned unmet. */
  settled: boolean;
}
const REVISION_BUDGET = 16;
const draw = <T,>(key: string, from: readonly T[]): T => from[Math.floor(rng(hash(key))() * from.length)]!;

/** Posit a body for this world, check it, and revise only the part that failed until it holds.
 *  Deterministic: same world seed, same body, same record of rejected posits. */
export function positSapientBody(worldSeed: string | number): PositedBody {
  let mouth = draw(`${worldSeed}:sapient-body:mouth:0`, FAUNA_SLOTS.mouth);
  let rearing = draw(`${worldSeed}:sapient-body:rearing:0`, REARINGS);
  const rejected: PositedBody['rejected'] = [];
  for (let round = 1; round <= REVISION_BUDGET; round++) {
    const failed = failedCondition(bodyOf(mouth, rearing));
    if (!failed) return { ...bodyOf(mouth, rearing), rejected, settled: true };
    rejected.push({ mouth, rearing, ...failed });
    // Revise only what failed: a mouth that cannot speak is redrawn; a rearing the mouth cannot
    // serve is redrawn and the mouth is kept.
    if (failed.condition === 'speech') mouth = draw(`${worldSeed}:sapient-body:mouth:${round}`, FAUNA_SLOTS.mouth);
    else rearing = draw(`${worldSeed}:sapient-body:rearing:${round}`, REARINGS);
  }
  return { ...bodyOf(mouth, rearing), rejected, settled: !failedCondition(bodyOf(mouth, rearing)) };
}
export const sapientBodyOf = (s: AmnesiacState): PositedBody => positSapientBody(worldSeedOf(s));
