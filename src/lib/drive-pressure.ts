// Unmet drive pressure and the outlet a person reaches for when it builds. One generative
// primitive underneath transgression (lying, theft, violence), expression (art, music, obsessive
// storytelling) and compulsion (addiction) -- not three separate systems, but one pressure value
// read through a person's own existing capacities, which already decide everything else about who
// they are. Nothing new is stored: pressure comes from needs/mood/grievance/kinship/standing that
// already exist, and outlet comes from capacities that already exist. Pure and deterministic.
import type { AmnesiacState, CharacterCard } from './amnesiac';
import { capacitiesOf } from './niche';
import { moodOf, driveOf, type Drive } from './livelihood';
import { grievance } from './dispute';
import { mindOf } from './mind';

/** Deceit/Force = transgressive paths (low scruple); Expression/Compulsion = lawful ones, split by
 * whether an unmet want gets made into something or just fed. Named for what a person actually
 * does under pressure, not for the mechanism that selects it. */
export type Outlet = 'deceit' | 'force' | 'expression' | 'compulsion';
export interface DrivePressure { pressure: number; outlet: Outlet; drive: Drive }

/** Past this, pressure is acute enough to actually act on, not merely felt. */
export const ACTS_AT = 5;

/** Past this, the outlet escalates to the high-stakes end of its channel (embezzlement/framing,
 * serious violence, radical/monumental expression, ruinous debt) rather than the petty end. Set
 * empirically: this is roughly the top 10% of a settled population's pressure, not an arbitrary
 * round number -- checked against three real seeded worlds (161/154/166 residents), where the
 * 8-10 band held 4-12% of the population across all three. */
export const CRITICAL_AT = 8;

/** How unmet this person's own drive currently runs, 0..10. Reads only data that already exists
 * (needs, mood, grievance, kinship standing, craft standing), weighted by which of those actually
 * bears on their particular drive -- a starving provider, a spurned suitor and a wronged avenger
 * are under pressure for different real reasons. */
export function pressureOf(s: AmnesiacState, c: CharacterCard): number {
  const m = mindOf(s, c), mood = moodOf(c), drive = driveOf(c), grudge = Math.min(4, grievance(c));
  const n = m.needs;
  // Real, not invented: has this person ever raised a building the world records them as the
  // builder of? A craftsperson with no workshop to their name is still chasing craft standing.
  const hasWorkshop = s.world?.buildings?.some(b => b.builderId === c.id && b.kind === 'workshop') ?? false;
  const spurned = Math.min(2, Math.floor((c.kin?.spurned ?? 0) / 2));
  const unmarried = c.kin?.spouseId == null ? 1 : 0;
  const weighted: Record<Drive, number> = {
    provision: n.hunger * 1.5 + n.security * 0.5,
    mastery: (hasWorkshop ? 0 : 1.5) + (mood.morale === 'distressed' ? 2 : mood.morale === 'weary' ? 1 : 0) + n.security * 0.5,
    kinship: n.belonging * 1.5 + unmarried + spurned,
    autonomy: grudge * 0.75 + (mood.temper === 'aggrieved' ? 1 : 0),
    reverence: (mood.temper === 'aggrieved' ? 1.5 : 0) + n.security * 0.5,
    restitution: grudge * 1.25,
  };
  const base = weighted[drive] + (mood.temper === 'desperate' ? 2 : mood.temper === 'aggrieved' ? 1 : 0);
  return Math.max(0, Math.min(10, Math.round(base * 10) / 10));
}

/** Which channel the pressure comes out through -- read from capacities this person already has,
 * never a new trait of its own. Scruple decides transgressive vs. not; among the transgressive,
 * cunning-vs-brawn decides deceit vs. force; among the lawful, plasticity decides whether an unmet
 * want gets made into something (expression) or just fed (compulsion) when it keeps going unmet. */
export function outletOf(s: AmnesiacState, c: CharacterCard): Outlet {
  const k = capacitiesOf(c);
  if (k.scruple <= -1 && (k.cunning >= 1 || k.brawn >= 1)) return k.cunning > k.brawn ? 'deceit' : 'force';
  if (k.plasticity <= -1 && k.scruple < 1) return 'compulsion';
  return 'expression';
}

export function drivePressureOf(s: AmnesiacState, c: CharacterCard): DrivePressure {
  return { pressure: pressureOf(s, c), outlet: outletOf(s, c), drive: driveOf(c) };
}
