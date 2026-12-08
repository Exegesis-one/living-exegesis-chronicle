// The knot log: dates and encounters, nothing else. One compact row per thing that happened between people, or between a person and the world,
// written as it happens and never read by the simulation, so it changes no outcome. Testimony is told from these rows at read time, and a row
// is the objective part of a story (what, when, where, who, how it came out); what a teller makes of it is hers. Default off (ENCOUNTERS.on).
import type { NativeCivilization, NativePerson } from './native-civilization';

export const ENCOUNTERS = { on: false };
/** Lived acts as things a person can tell (default off): the first time she found something, the thing that made her ill, a hunt that brought one down, each kept in her ring of day acts so the talk layer (native-telling.ts) can say it in her own words. GAP is the least time between two hunts she remembers. */
export const LIVED = { on: false, GAP: 400 };
/** What kind of encounter. `out` says how it came out: 1 she got what she went for, 0 she did not, -1 it went against her (she was hurt). */
export type EncounterKind = 'hunt' | 'gather';
/** Why an everyday act was worth a row: the first time she found it, it made her sick, or it failed her after it had not. */
export type Why = 'first' | 'sick' | 'dry';
export interface Encounter { t: number; k: EncounterKind; site: string; who: string[]; ref?: string; out: -1 | 0 | 1; /** more than one hunter went out together */ with?: string[]; why?: Why }
export function noteEncounter(w: NativeCivilization, k: EncounterKind, p: NativePerson, out: Encounter['out'], ref?: string, withIds: string[] = [], why?: Why) {
  if (!ENCOUNTERS.on) return;
  (w.encounters ??= []).push({ t: w.ticks, k, site: p.siteId, who: [p.id], ...(ref ? { ref } : {}), out, ...(withIds.length ? { with: withIds } : {}), ...(why ? { why } : {}) });
  if (LIVED.on) {
    const kind = why === 'sick' ? 'ill' : why === 'first' ? 'found' : k === 'hunt' && out === 1 ? 'hunted' : undefined; if (!kind) return;
    const ring = (p.dayRing ??= []); if (kind === 'hunted' && ring.some(x => x.kind === 'hunted' && w.ticks - x.t < LIVED.GAP)) return;
    ring.push({ t: w.ticks, kind, ...(ref ? { obj: ref } : {}) }); if (ring.length > 40) ring.shift();
  }
}
/** Every encounter a person was part of, newest last. */
export const encountersOf = (w: NativeCivilization, id: string) => (w.encounters ?? []).filter(e => e.who.includes(id) || e.with?.includes(id));
/** What two people went through together: the shared rows only. */
export const encountersBetween = (w: NativeCivilization, a: string, b: string) => (w.encounters ?? []).filter(e => (e.who.includes(a) || e.with?.includes(a)) && (e.who.includes(b) || e.with?.includes(b)));
/** A gather is a row only when it says something: the first find of a kind, a sickness, or a miss after she had mostly found it. The rest stay counts in her ledger. */
export function gatherWhy(p: NativePerson, kind: string, ok: boolean, sick: boolean): Why | undefined {
  const l = p.ledger?.[kind]; if (sick) return 'sick'; if (ok && (!l || l.work === 0)) return 'first'; if (!ok && l && l.ok >= 3 && l.ok / Math.max(1, l.work) > 0.6) return 'dry'; return undefined;
}
