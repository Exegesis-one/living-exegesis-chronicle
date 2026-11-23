// Acclaim (engine posits, default off: `ACCLAIM.on`; works through trails, native-trails.ts). Where a place's custom restrains someone
// from taking a mate or goods (native-deeds.ts: the act was drawn and held back), the desire does not go (native-desire.ts: `pent`).
// Standing is a way to have what custom forbids taking: a mate is won by warmth and standing (native-mating.ts), goods by standing
// (native-power.ts). So the pent desire is read here as a drive toward acclaim, with no rule of its own and nothing set per place:
//   drive = pent mate + pent goods + half of pent standing   (0..1)
// A person driven this way (a) risks more: a leg told to be harmful puts them off less, (b) tells a larger tale (the boast grows with the drive and so does the cap on it),
// and (c) gains fame from legs walked and from tales told of them that others hear; fame adds to standing (WEIGHT) and fades (KEEP).
import type { NativeCivilization, NativePerson } from './native-civilization';

export const ACCLAIM = { on: false, K: 1, DARE: 1, FAME: 0.3, WEIGHT: 0.4, /** share of fame kept per tick */ KEEP: 0.995 };
/** instrument: the drive and boasts across a run (the drive fades by the end, so the end state says little) */
export const STATS = { walks: 0, driveSum: 0, driveMax: 0, driven: 0, tells: 0, boastSum: 0, drivenTells: 0 };
const c01 = (x: number) => Math.max(0, Math.min(1, x));
/** How much of what she wants custom has held back, read as a drive to be acclaimed. */
export const driveOf = (p: NativePerson) => c01((p.pent?.mate ?? 0) + (p.pent?.goods ?? 0) + 0.5 * (p.pent?.standing ?? 0));
/** Fame now: what was won, faded by the ticks since it last changed. */
export const fameNow = (w: NativeCivilization, p: NativePerson) => (p.fame ?? 0) * ACCLAIM.KEEP ** Math.max(0, w.ticks - (p.fameAt ?? w.ticks));
export function addFame(w: NativeCivilization, p: NativePerson, x: number) { p.fame = c01(fameNow(w, p) + x); p.fameAt = w.ticks; }
