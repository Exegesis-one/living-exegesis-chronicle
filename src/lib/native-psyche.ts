// Character, formed by what happens to a person and then acting back on the group. Nothing here is assigned: each trait is read off recorded events.
// The psychology is scaffolding for what the engine cannot derive; it is not claimed as settled science (Freud and Jung are not used for mechanism at all).
//  - Attachment security (Bowlby 1969; Ainsworth 1978): in the learning years, the warmth or coldness of one's contacts sets how much one later trusts. An exponential
//    average of early contact warmth (ATTACH_RATE), frozen when youth ends. Secure people learn more from others (see memory softening in native-kinship.ts) and take less.
//  - Ressentiment (Nietzsche, On the Genealogy of Morality I, 1887): being taken from by someone one cannot answer breeds a lasting grievance. It rises with the loss
//    and with how weak one's standing was, fades slowly (RESENT_FADE), and shows in the tone of what one tells.
//  - Will to power (Nietzsche; Adler's striving, 1912): the drive to overcome resistance. A heritable baseline (the lineage's branching and size loci), raised by taking
//    successfully and lowered by being taken from.
// Every rate below is an engine posit.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { express } from './native-temperament';

export const ATTACH_RATE = 0.05, RESENT_FADE = 0.9995, WILL_GAIN = 0.1, WILL_LOSS = 0.05, WILL_FADE = 0.9997, ATTEMPT_AT = 0.55;
const clamp = (x: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
export const attachOf = (p: NativePerson) => p.attach ?? 0.5;
export const resentOf = (p: NativePerson) => p.resent ?? 0;
export const willOf = (w: NativeCivilization, p: NativePerson) => clamp(0.5 * express(w, p, 'branching') + 0.5 * express(w, p, 'size') + (p.willShift ?? 0));

/** In the learning years, contact warmth (`went`, -1..1) pulls attachment toward how warm it was. `young` says whether youth is still on. */
/** Returns true once, when youth ends for a person who has had one: the moment attachment is frozen (an imprint). */
export function shapeAttachment(p: NativePerson, went: number, young: boolean): boolean {
  if (young) { p.attach = attachOf(p) + ATTACH_RATE * ((0.5 + 0.5 * went) - attachOf(p)); return false; }
  if (p.bornAt !== undefined && !p.imprinted) { p.imprinted = true; return true; }
  return false;
}
export function fadeCharacter(p: NativePerson) { if (p.resent) p.resent *= RESENT_FADE; if (p.grudge) for (const k of Object.keys(p.grudge)) { p.grudge[k]! *= RESENT_FADE; if (p.grudge[k]! < 0.01) delete p.grudge[k]; } if (p.willShift) p.willShift *= WILL_FADE; }
/** Would this visitor try to take from this host? A drive built of will, distrust and need. */
export function attemptScore(w: NativeCivilization, visitor: NativePerson, hostStore: number): number {
  const need = Math.min(1, Math.max(0, (hostStore - (visitor.store ?? 0)) / (hostStore + 0.1)));
  return 0.5 * willOf(w, visitor) + 0.3 * (1 - attachOf(visitor)) + 0.2 * resentOf(visitor) + 0.5 * need;
}
/** What the taking did to each: the taker's will rises; the host's falls and a grievance forms, larger the weaker the host stood and the more was lost. */
export function markTaking(taker: NativePerson, host: NativePerson, amount: number, hostStore: number, hostStanding: number) {
  taker.willShift = Math.min(0.4, (taker.willShift ?? 0) + WILL_GAIN * Math.min(1, amount * 4));
  host.willShift = Math.max(-0.4, (host.willShift ?? 0) - WILL_LOSS);
  host.resent = clamp(resentOf(host) + 0.5 * (amount / (hostStore + 0.5)) * (1.2 - hostStanding));
}
export interface Character { id: string; attach: number; resent: number; will: number }
export const characters = (w: NativeCivilization): Character[] => w.people.filter(p => p.diedAt === undefined).map(p => ({ id: p.id, attach: attachOf(p), resent: resentOf(p), will: willOf(w, p) }));
