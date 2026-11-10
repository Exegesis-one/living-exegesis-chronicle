// English reached every resident of this world at once, fluently, twenty years before the player
// wakes. It is a contact language they tell their culture in, not where that culture came from: a
// resident's sounds, terms and beliefs grow from their own biology and history (phoneme-emergence.ts
// and onward), and the six source books are not a cause of anything a resident holds.
//
// This module fixes only the causal skeleton that everything else about the two layers hangs on:
// when the arrival happened, and how each real resident and each real ledger event stands to it.
// Fluency is not age-gated (everyone got English whole); what differs by age is which language a
// person's beliefs were FORMED in before English was there to tell them in.
//
// Pure, read-time, nothing saved. Deliberately NOT wired into belief-web.ts, dialogue or any speech
// module: formalized and verified in isolation first, same discipline as planetary-affordance.ts and
// individuation.ts.
import { chronicleYear, PREHISTORY_TICKS, type AmnesiacState, type CharacterCard } from './amnesiac';
import { kinAge } from './kinship';
import type { WorldEvent } from './events';

/** Twenty years before the player wakes, counted on the same 12-ticks-a-year clock as the ledger. A
 *  fixed tick, so "twenty years ago" at waking becomes twenty-one, twenty-two... as play advances. */
export const ENGLISH_ARRIVAL_TICK = PREHISTORY_TICKS - 20 * 12;
export const englishArrivalYear = (): number => chronicleYear(ENGLISH_ARRIVAL_TICK);

/** Below this age at the arrival, a first language was still being acquired -- Lenneberg's critical
 *  period, a real but contested hypothesis, used here only to sort residents, never asserted in-world. */
export const FORMED_AGE = 13;
/** Below this age nobody keeps an episode of their own -- childhood amnesia, the same reason a
 *  resident who was an infant at the arrival holds it as something told, not something seen. */
export const MEMORY_AGE = 4;

/** How old this resident was when English arrived; negative for those not yet born. Constant over a
 *  resident's life: it depends on when they were born, never on the current tick. */
export function ageAtArrival(s: AmnesiacState, c: CharacterCard): number {
  return kinAge(c, s) - (chronicleYear(s.world?.ticks ?? 0) - englishArrivalYear());
}

/** Which language a resident's beliefs were formed in before they had English to tell them in. */
export type Formation = 'native-formed' | 'bridging' | 'english-born';
export function formationOf(s: AmnesiacState, c: CharacterCard): Formation {
  const age = ageAtArrival(s, c);
  return age < 0 ? 'english-born' : age < FORMED_AGE ? 'bridging' : 'native-formed';
}

/** Whether this resident can hold the arrival as their own witnessed memory rather than testimony. */
export const witnessedArrival = (s: AmnesiacState, c: CharacterCard): boolean => ageAtArrival(s, c) >= MEMORY_AGE;

/** Which side of the arrival a real ledger event falls on. An event with no tick falls back to its
 *  year; the arrival year itself counts as after. */
export function eventEra(e: Pick<WorldEvent, 'tick' | 'year'>): 'before-english' | 'after-english' {
  return (e.tick !== undefined ? e.tick < ENGLISH_ARRIVAL_TICK : e.year < englishArrivalYear()) ? 'before-english' : 'after-english';
}
