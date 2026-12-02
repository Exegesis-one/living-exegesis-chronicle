// What each person wants now, read off what she is: not a mood laid on her. Five desires, each a number from her own state: a mate (unbonded, in a place where her sex outnumbers the other), goods (hunger, and how far others hold above her),
// revenge (the worst grudge she carries and her general resentment), standing (her will, and how far someone stands above her), belonging (her cohesion, as against being cast out). The one that pulls hardest leads and gets the next act;
// a desire that was held back by what her place holds against it does not go away but builds (`pent`) and pulls harder the next time (Freud's return of the repressed), until it is acted or fades. Read each step from existing state; only `pent` is stored.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { express } from './native-temperament';
import { willOf } from './native-psyche';
import { grudgeOf } from './native-grievance';
import { standingOf } from './native-power';
import { mindOf } from './native-mind';

export type Desire = 'mate' | 'goods' | 'revenge' | 'standing' | 'belong';
export const DESIRES: Desire[] = ['mate', 'goods', 'revenge', 'standing', 'belong'];
export const DESIRE = { PENT: 0.5, HOLD: 0.06, FADE: 0.97, /** Off: desire is held only when a rare deed roll lands in the sliver the place's restraint covers (never, in measured runs). On: each step the leading desire builds by HOLD x its want x what her place holds against its deed. */ CONTINUOUS: false };
const c01 = (x: number) => Math.max(0, Math.min(1, x));
export type Wants = Record<Desire, number>;
import { bendWants } from './native-dread';
/** Her desires now. `here` is those at her place. Cheap: a few passes over them. */
export function desiresOf(w: NativeCivilization, p: NativePerson, here: NativePerson[], adults: NativePerson[]): Wants {
  const bonded = (w.bonds ?? []).some(b => !b.endedAt && (b.a === p.id || b.b === p.id));
  const mine = p.sex && p.sex !== 'clone' ? adults.filter(q => q.sex === p.sex).length : 0, theirs = adults.filter(q => q.sex && q.sex !== 'clone' && q.sex !== p.sex).length;
  const mate = p.sex && p.sex !== 'clone' ? (bonded ? 0.1 : 0.3 + 0.7 * c01((mine - theirs) / Math.max(2, adults.length))) : 0;
  const top = Math.max(0, ...here.filter(q => q.id !== p.id).map(q => q.store ?? 0)), own = p.store ?? 0;
  const goods = c01(0.6 * c01((0.5 - own) / 0.5) + 0.5 * c01((top - own) / (top + 0.5)));
  const worst = Math.max(0, ...here.filter(q => q.id !== p.id).map(q => grudgeOf(p, q.id))), revenge = c01(worst + 0.5 * (p.resent ?? 0));
  const myStand = standingOf(w, p), best = Math.max(0, ...here.map(q => standingOf(w, q))), standing = c01(willOf(w, p) * 2 * (best - myStand) + 0.1 * willOf(w, p));
  const belong = c01(express(w, p, 'cohesion') * (bonded ? 0.5 : 1));
  const M = mindOf(w, p).drive; return bendWants(w, p, { mate, goods, revenge: c01(revenge * (0.6 + 0.5 * M.pow + 0.3 * M.fp)), standing: c01(standing * (0.5 + 1.5 * M.pow)), belong: c01(belong * (0.5 + 1.5 * M.aff)) });
}
/** The pull of each: the desire itself plus what has built up behind it. */
export const pullOf = (p: NativePerson, wants: Wants): Wants => Object.fromEntries(DESIRES.map(d => [d, wants[d] + DESIRE.PENT * (p.pent?.[d] ?? 0)])) as Wants;
/** The desire that leads now. */
export const leadOf = (p: NativePerson, wants: Wants): Desire => { const pl = pullOf(p, wants); return DESIRES.reduce((b, d) => (pl[d] > pl[b] ? d : b), DESIRES[0]!); };
/** A desire that led but was held back builds; one that is acted is eased. */
export const HELD: Record<string, { n: number; sum: number }> = {};
export function held(p: NativePerson, d: Desire, amount: number) { const h = (HELD[d] ??= { n: 0, sum: 0 }); h.n++; h.sum += amount; p.pent = { ...(p.pent ?? {}), [d]: c01((p.pent?.[d] ?? 0) + amount) }; }
export function eased(p: NativePerson, d: Desire) { if (p.pent?.[d]) p.pent[d] = p.pent[d]! * 0.3; }
export function fadePent(p: NativePerson) { if (!p.pent) return; for (const d of DESIRES) if (p.pent[d]) { p.pent[d]! *= DESIRE.FADE; if (p.pent[d]! < 0.01) delete p.pent[d]; } }
