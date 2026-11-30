// The knot log: dates and encounters, nothing else. One compact row per thing that happened between people, or between a person and the world,
// written as it happens and never read by the simulation, so it changes no outcome. Testimony is told from these rows at read time, and a row
// is the objective part of a story (what, when, where, who, how it came out); what a teller makes of it is hers. Default off (ENCOUNTERS.on).
import type { NativeCivilization, NativePerson } from './native-civilization';

export const ENCOUNTERS = { on: false };
/** What kind of encounter. `out` says how it came out: 1 she got what she went for, 0 she did not, -1 it went against her (she was hurt). */
export type EncounterKind = 'hunt';
export interface Encounter { t: number; k: EncounterKind; site: string; who: string[]; ref?: string; out: -1 | 0 | 1; /** more than one hunter went out together */ with?: string[] }
export function noteEncounter(w: NativeCivilization, k: EncounterKind, p: NativePerson, out: Encounter['out'], ref?: string, withIds: string[] = []) {
  if (!ENCOUNTERS.on) return;
  (w.encounters ??= []).push({ t: w.ticks, k, site: p.siteId, who: [p.id], ...(ref ? { ref } : {}), out, ...(withIds.length ? { with: withIds } : {}) });
}
/** Every encounter a person was part of, newest last. */
export const encountersOf = (w: NativeCivilization, id: string) => (w.encounters ?? []).filter(e => e.who.includes(id) || e.with?.includes(id));
/** What two people went through together: the shared rows only. */
export const encountersBetween = (w: NativeCivilization, a: string, b: string) => (w.encounters ?? []).filter(e => (e.who.includes(a) || e.with?.includes(a)) && (e.who.includes(b) || e.with?.includes(b)));
