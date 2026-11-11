// The first node after the IAS: the speaking creature's own body. Held to a humanoid frame (two
// sexes, kin, hands), but its mouth and the way it rears its young vary by world, and those two
// facts decide how the prelinguistic rules (vocal-frame.ts, first-words.ts) come out for it. The
// rules stay the same in every world; the body they run through does not.
//
// A body is POSITED and then CHECKED, and only what failed is revised -- the posit-and-revise loop
// in its smallest form. Every rejected posit is kept with the condition it failed, so a world's body
// carries the record of what it could not have been.
//
// The two tables below are posits about anatomy, each with its stated reason, open to revision, and
// not claims of in-world fact. The draw is seeded by the world; the one thing the IAS constrains so
// far is which of the body's signal channels the world lets carry (signal-channels.ts).
//
// A body is NOT rejected for lacking a voice. People sign, click and sign by touch, so the condition
// is that some channel the body has also carries in its world -- and since the humanoid frame has
// hands, and touch carries anywhere, that holds for every mouth. The condition is kept because a
// later body may lack hands, not because any body fails it today.
//
// Pure, read-time, nothing saved. Deliberately NOT wired into portraits, genetics, kinship or
// speech: residents are still drawn and inherited as humans everywhere else.
import type { AmnesiacState } from './amnesiac';
import { worldSeedOf } from './community-text';
import { hash, rng } from './library';
import { planetaryAffordanceOf } from './planetary-affordance';
import { carryingOf, viableChannels, type Carrying, type Channel } from './signal-channels';
import { FAUNA_SLOTS, type FaunaGenes } from './species';
import { HUMANOID, type VocalApparatus } from './vocal-frame';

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
 *  - proboscis: a feeding tube has no jaw to open and close, so there is no cycle to carry a
 *    syllable; such a people has no voice and signs.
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

export interface SapientBody { mouth: Mouth; rearing: Rearing; apparatus: VocalApparatus; hands: boolean }
/** The body every resident has been assumed to have until now. */
export const HUMAN_BODY: SapientBody = { mouth: 'teeth', rearing: 'suckled', apparatus: HUMANOID, hands: true };
/** The humanoid frame always has hands. */
export const bodyOf = (mouth: Mouth, rearing: Rearing): SapientBody => ({ mouth, rearing, apparatus: APPARATUS_OF_MOUTH[mouth], hands: true });
/** A world in which everything carries: the default when no world is given. */
export const OPEN_WORLD: Carrying = { sight: true, sound: true, why: { sight: 'there is light to see by', sound: 'the medium has substance enough to carry sound' } };

export type FailedCondition = 'signal' | 'rearing';
/** The conditions a posited body must meet in its world, in order. Signalling first: a world whose
 *  creature can make no overt signal that carries is not one this engine builds. */
export function failedCondition(b: SapientBody, world: Carrying = OPEN_WORLD): { condition: FailedCondition; why: string } | undefined {
  if (!viableChannels(b, world).length) return { condition: 'signal', why: `a ${b.mouth}-mouthed body has no channel of signals that carries here` };
  if (b.rearing === 'suckled' && !CAN_SEAL.has(b.mouth)) return { condition: 'rearing', why: `a ${b.mouth} mouth cannot seal to suckle` };
  return undefined;
}

export interface PositedBody extends SapientBody {
  /** Every posit that was tried and revised, in order, with the condition it failed. */
  rejected: { mouth: Mouth; rearing: Rearing; condition: FailedCondition; why: string }[];
  /** False only if the revision budget ran out; the last posit is then returned unmet. */
  settled: boolean;
  /** Every channel this body has that its world lets carry. None is chosen as the people's main one. */
  channels: Channel[];
}
const REVISION_BUDGET = 16;
const draw = <T,>(key: string, from: readonly T[]): T => from[Math.floor(rng(hash(key))() * from.length)]!;

/** Posit a body for this world, check it, and revise only the part that failed until it holds.
 *  Deterministic: same world seed, same body, same record of rejected posits. */
export function positSapientBody(worldSeed: string | number, world: Carrying = OPEN_WORLD): PositedBody {
  let mouth = draw(`${worldSeed}:sapient-body:mouth:0`, FAUNA_SLOTS.mouth);
  let rearing = draw(`${worldSeed}:sapient-body:rearing:0`, REARINGS);
  const rejected: PositedBody['rejected'] = [];
  for (let round = 1; round <= REVISION_BUDGET; round++) {
    const failed = failedCondition(bodyOf(mouth, rearing), world);
    if (!failed) return { ...bodyOf(mouth, rearing), rejected, settled: true, channels: viableChannels(bodyOf(mouth, rearing), world) };
    rejected.push({ mouth, rearing, ...failed });
    // Revise only what failed: a mouth that leaves no carrying channel is redrawn; a rearing the
    // mouth cannot serve is redrawn and the mouth is kept.
    if (failed.condition === 'signal') mouth = draw(`${worldSeed}:sapient-body:mouth:${round}`, FAUNA_SLOTS.mouth);
    else rearing = draw(`${worldSeed}:sapient-body:rearing:${round}`, REARINGS);
  }
  return { ...bodyOf(mouth, rearing), rejected, settled: !failedCondition(bodyOf(mouth, rearing), world), channels: viableChannels(bodyOf(mouth, rearing), world) };
}
/** This world's own body, checked against what this world's own planetary affordance lets carry. */
export const sapientBodyOf = (s: AmnesiacState): PositedBody => positSapientBody(worldSeedOf(s), carryingOf(planetaryAffordanceOf(s)));
