// The quarrel between those who take and those who guard (default off, `ARMS.on`; acts on the schemes in native-scheme.ts). Where people look for an edge over one another, some take from the one
// just above them, some break a pooling they were party to; the ones taken from have a problem that no place's weather gave them, and it answers to what they do. Each person has two skills she
// learns from what happens to her:
//   WILE   how well she takes without being seen. It grows when she gets away with it, and more when she is caught (she learns what gave her away).
//   WARD   how well she keeps what is hers: stores laid where a taker will not find them, counted at night, kept in sight, less put into a common pool. It grows when she is taken from, more when she
//          catches the one who did, and some when she hears that a neighbour was robbed. Being robbed also puts her more on guard in general (native-vigilance.ts), so she notices more of every kind
//          of trouble and works at more of them (WATCH.ING / WATCH.SENSE).
// A taker's chance of being seen rises with the victim's ward over her own wile; what is taken falls with ward; both skills cost something every day they are kept (ward takes time from getting food;
// wile is effort that shaves what she keeps), and both fade a little when nothing presses on them. They are handed to the young (a child starts at half her parents' skill, her own to learn on from
// there), which is what makes the quarrel ratchet: each side's gain is the other's new problem, across generations. Nothing is named a thief or a victim; it is read off what each did and had done.
// Rates are this engine's posits, bounded. Scholarship (from memory): Dawkins & Krebs (arms races), van Valen (Red Queen), Trivers (cheating and its detection), Ostrom (monitoring), Henrich (cumulative culture).
import type { NativeCivilization, NativePerson } from './native-civilization';
import { ingenuity } from './native-vigilance';

export const ARMS = { on: false, HIT: 0.25, SEEN: 0.35, HEAR: 0.35, OK: 0.08, CAUGHT: 0.2, KEEPS: 0.6, DETECT: 1.2, COST: 0.15, EFFORT: 0.1, FORGET: 0.9995, KIN: 0.5, WORRY: 0.08, PRUDENCE: 0.5 };
export const ASTATS = { taken: 0, saved: 0, caught: 0, gotAway: 0, hits: 0, heard: 0, taught: 0 };
export interface Arms { ward: number; wile: number; taught?: true }
const c01 = (x: number) => Math.max(0, Math.min(1, x));
export const armsOf = (p: NativePerson): Arms => (p.arms ??= { ward: 0, wile: 0 });
export const wardOf = (p: NativePerson) => (ARMS.on ? p.arms?.ward ?? 0 : 0);
export const wileOf = (p: NativePerson) => (ARMS.on ? p.arms?.wile ?? 0 : 0);
/** Of what a taker would have, the share she gets past the victim's guard. */
export const guarded = (victim: NativePerson, taker: NativePerson) => (ARMS.on ? 1 - ARMS.KEEPS * wardOf(victim) * (1 - 0.5 * wileOf(taker)) : 1);
/** The chance the victim sees, given the base chance: up with her ward, down with the taker's wile. */
export const seen = (victim: NativePerson, taker: NativePerson, base: number) => (ARMS.on ? Math.min(0.95, base * Math.max(0.2, 1 + ARMS.DETECT * (wardOf(victim) - wileOf(taker)))) : base);
/** How much of her pooled share a prudent partner holds back. */
export const prudence = (p: NativePerson) => (ARMS.on ? 1 - ARMS.PRUDENCE * wardOf(p) : 1);
/** Taken from (`share` of her store, 0..1), seen or not; the neighbours may hear. */
export function wasTaken(w: NativeCivilization, victim: NativePerson, taker: NativePerson, share: number, wasSeen: boolean, u: (k: string) => number) {
  if (!ARMS.on) return; const a = armsOf(victim), g = ingenuity(victim), sev = Math.min(1, 4 * share + (wasSeen ? 0.5 : 0));
  a.ward = c01(a.ward + (wasSeen ? ARMS.SEEN : ARMS.HIT) * sev * g * (1 - a.ward)); ASTATS.hits++; if (victim.watch) victim.watch.v = Math.min(0.85, victim.watch.v + ARMS.WORRY * sev);
  if (wasSeen) for (const q of w.people) if (q.siteId === victim.siteId && q.diedAt === undefined && q.id !== victim.id && q.id !== taker.id && u(`hear:${q.id}`) < 0.4) { const b = armsOf(q); b.ward = c01(b.ward + ARMS.HEAR * ARMS.HIT * sev * ingenuity(q) * (1 - b.ward)); ASTATS.heard++; }
}
/** The taker got away with it, or was caught. */
export function tookIt(taker: NativePerson, wasSeen: boolean) { if (!ARMS.on) return; const a = armsOf(taker), g = ingenuity(taker); a.wile = c01(a.wile + (wasSeen ? ARMS.CAUGHT : ARMS.OK) * g * (1 - a.wile)); wasSeen ? ASTATS.caught++ : ASTATS.gotAway++; }
/** Each ecology step: kept skills cost nothing here (the cost is in the yield and the take), but unused ones fade; and the young are handed half of what their parents have. */
export function stepArms(w: NativeCivilization, _tick: number) {
  if (!ARMS.on) return; const by = new Map(w.people.map(p => [p.id, p]));
  for (const p of w.people) { const a = p.arms; if (a) { a.ward *= ARMS.FORGET; a.wile *= ARMS.FORGET; }
    if (p.diedAt !== undefined || (a?.taught) || p.bornAt === undefined || w.ticks - p.bornAt < 200 || !p.parentIds?.length) continue;
    const ps = p.parentIds.map(i => by.get(i)).filter((x): x is NativePerson => !!x), b = armsOf(p); if (ps.length) { b.ward = Math.max(b.ward, ARMS.KIN * ps.reduce((s, q) => s + (q.arms?.ward ?? 0), 0) / ps.length); b.wile = Math.max(b.wile, ARMS.KIN * ps.reduce((s, q) => s + (q.arms?.wile ?? 0), 0) / ps.length); ASTATS.taught++; } b.taught = true; }
}
