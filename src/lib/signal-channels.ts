// A people's first signals need not be voiced. Human languages already use more than one channel:
// voiced syllables, clicks, signs made with the hands and seen, and signs made by touch. Each is a
// "genetic" domain in its own right -- a small stock of first units with its own later tree of
// descent -- and the prelinguistic rules are not peculiar to the mouth: deaf infants babble with
// their hands on the schedule hearing infants babble with their mouths (Petitto & Marentette 1991).
//
// Two questions are kept strictly apart here, because they answer to different causes:
//  - what a BODY can make (`channelUnits`): the first units each channel offers that body;
//  - what a WORLD lets carry (`carryingOf`, `channelCarries`): a seen sign needs light to see by, a
//    voiced or clicked one needs a medium that carries sound, a touched one needs only contact.
// A rule here only says what is possible. Which carrying channel a people actually leans on is left
// open on purpose: that is for the rest of the world to settle (the work their hands are busy with,
// the ground they call across, what their history comes to require), not for this module.
//
// The first-unit stocks are small approximations of the literature, never asserted in-world:
//  - voice: the jaw-cycle syllables of vocal-frame.ts (MacNeilage 1998).
//  - click: a click needs the back of the tongue to close the mouth behind a second closure in
//    front of it, which the tongue then pulls away from (Ladefoged & Maddieson 1996). Lips in front
//    give the lip click; a tongue tip gives the dental, alveolar and lateral ones.
//  - sign: a sign is a handshape at a place (Stokoe 1960); the stock is the unmarked handshapes
//    found first and everywhere (Battison 1978) at three broad places.
//  - touch: signing received through contact, as in the Protactile language of DeafBlind signers
//    (Edwards & Brentari 2020); the stock is a kind of contact at a place on the other's body.
// The two world-side conditions are this engine's own physical posits, each stated where it is made.
//
// Pure, read-time, nothing saved. Deliberately NOT wired into speech, naming or first-words.ts,
// which still binds voiced first words only.
import type { PlanetaryAffordanceVector } from './planetary-affordance';
import { frameSyllables, type VocalApparatus } from './vocal-frame';
import { syllablesOf } from './articulation';

export type Channel = 'voice' | 'click' | 'sign' | 'touch';
export const CHANNELS: readonly Channel[] = ['voice', 'click', 'sign', 'touch'];
/** The parts of a body that signals are made with. */
/** `darkSight`: the body sees by something other than light (heat, the glow of living things), so a seen
 *  sign still carries where there is no ambient light. A posit of this engine's own. */
export interface SignalBody { apparatus: VocalApparatus; hands: boolean; darkSight?: boolean;
  /** The grip this lineage's body has (arms, and fingers on each) and the regions of it that can be signed at or touched, read from its body plan (native-bodyplan.ts). Used only while GRIP.on. */
  grip?: { arms: number; fingers: number }; regions?: string[] }
/** on: handshapes, places and contacts follow this lineage's own grip and body regions instead of the one human stock (off: the worlds as first baked). */
export const GRIP = { on: false };
/** on: the voice pool is the whole articulatory space of the body (articulation.ts) instead of the jaw-cycle frame syllables alone. */
export const ARTIC = { on: false };

const HANDSHAPES = ['fist', 'flat', 'spread', 'point'] as const;
const SIGN_PLACES = ['space', 'head', 'chest'] as const;
const CONTACTS = ['tap', 'press', 'trace'] as const;
const TOUCH_PLACES = ['hand', 'arm', 'back'] as const;

/** The first units one channel offers one body. Empty when the body lacks what the channel needs. */
export function channelUnits(body: SignalBody, channel: Channel): string[] {
  const a = body.apparatus;
  switch (channel) {
    case 'voice': return ARTIC.on ? syllablesOf(a).map(s => s.spelled) : frameSyllables(a).map(s => s.spelled);
    case 'click': return a.tongueBody ? [...(a.lips ? ['ʘ'] : []), ...(a.tongueTip ? ['ǀ', 'ǃ', 'ǁ'] : [])] : [];
    case 'sign': { if (!body.hands) return []; const g = GRIP.on ? body.grip : undefined; if (!g) return HANDSHAPES.flatMap(h => SIGN_PLACES.map(p => `${h}@${p}`));
      // Handshapes: closed, open, spread, and each number of digits held out that this grip has; places: space, then the regions of this body.
      const shapes = ['fist', 'flat', 'spread', ...Array.from({ length: Math.max(0, g.fingers - 1) }, (_, i) => `digit${i + 1}`)];
      return shapes.flatMap(h => ['space', ...(body.regions ?? ['head', 'chest'])].map(p => `${h}@${p}`)); }
    case 'touch': { if (!body.hands) return []; const g = GRIP.on ? body.grip : undefined; if (!g) return CONTACTS.flatMap(c => TOUCH_PLACES.map(p => `${c}@${p}`));
      const contacts = ['tap', 'press', 'trace', ...(g.fingers >= 3 ? ['grasp'] : []), ...(g.arms >= 3 ? ['embrace'] : [])];
      return contacts.flatMap(c => ['hand', ...(body.regions ?? ['arm', 'back'])].map(p => `${c}@${p}`)); }
  }
}
/** A channel exists for a body once it offers two units: one unit cannot tell two things apart. */
export const channelsOf = (body: SignalBody): Channel[] => CHANNELS.filter(c => channelUnits(body, c).length >= 2);

export interface Carrying { sight: boolean; sound: boolean; why: { sight: string; sound: string } }
/** What this world's own physics lets carry between two people, read from its planetary affordance
 *  vector -- the first thing in the engine the IAS actually constrains.
 *  - Sight needs light: a world driven by mantle heat alone has no light to see by, and neither does
 *    the floor of a deep abyss, whatever shines above it.
 *  - Sound needs a medium with enough substance to carry it: a thin gas over a sparse vapor regime
 *    carries a voice only a little way. */
export function carryingOf(pav: Pick<PlanetaryAffordanceVector, 'energyFlux' | 'fluidMedium' | 'fluidDensity'>): Carrying {
  const dark = pav.energyFlux === 'low-geothermal' ? 'mantle heat alone gives no light to see by' : pav.fluidDensity === 'deep-abyssal' ? 'no light reaches the floor of a deep abyss' : undefined;
  const thin = pav.fluidDensity === 'thin-gaseous' && pav.fluidMedium === 'vapor-sparse';
  return {
    sight: !dark, sound: !thin,
    why: { sight: dark ?? 'there is light to see by', sound: thin ? 'a thin gas over sparse vapor carries sound only a little way' : 'the medium has substance enough to carry sound' },
  };
}
export function channelCarries(channel: Channel, world: Carrying, body?: Pick<SignalBody, 'darkSight'>): boolean {
  return channel === 'touch' ? true : channel === 'sign' ? world.sight || !!body?.darkSight : world.sound;
}
/** The channels a body has that this world lets carry. More than one is usual, and none is chosen. */
export const viableChannels = (body: SignalBody, world: Carrying): Channel[] => channelsOf(body).filter(c => channelCarries(c, world, body));
