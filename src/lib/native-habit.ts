// Practice makes more practice (default off, `HABIT.on`). What a person has done often she does again: the more she has hosted, the likelier she hosts; the more she has done a kind of
// ordinary act, the larger its share of her days; and what she has been fed or helped by, and by whom, she comes to prefer. The same two small things serve every activity: a practice
// count (what she has done lately, decayed: `p.work`, `p.days`) that pulls the next choice toward the practised, and a taste (what she has met and liked, by maker and by kind:
// `p.taste`) that decides whom and what she goes toward. Both are decayed, so a habit holds only while it is kept up. Nothing here sets who is a chief, a cook, a trader: those
// are read afterwards from what accumulates.
import type { NativePerson } from './native-civilization';

export const HABIT = { on: false, MOM: 2, K: 4, FADE: 0.995, TASTE: 0.5 };
const c01 = (x: number) => Math.max(0, Math.min(1, x));
/** How much more likely she is to do a thing she has done n times lately (saturating). */
export const pullOf = (p: NativePerson, kind: string) => HABIT.on ? 1 + HABIT.MOM * Math.tanh((p.work?.[kind] ?? 0) / HABIT.K) : 1;
/** The same for a share of the day: a kind she already gives more than an even share to is given more. */
export function skewDays(p: NativePerson, kinds: readonly string[], kind: string) { if (!HABIT.on || !p.days) return 1; const t = kinds.reduce((a, k) => a + (p.days![k] ?? 0), 0); if (t < 5) return 1; return Math.max(0.3, 1 + HABIT.MOM * ((p.days[kind] ?? 0) / t - 1 / kinds.length)); }
export const fond = (p: NativePerson, key: string) => c01(Math.tanh((p.taste?.[key] ?? 0)));
export const learn = (p: NativePerson, key: string, x = HABIT.TASTE) => { p.taste = { ...(p.taste ?? {}), [key]: (p.taste?.[key] ?? 0) + x }; };
export function fadeTaste(p: NativePerson) { if (!p.taste) return; for (const k of Object.keys(p.taste)) { p.taste[k] = p.taste[k]! * HABIT.FADE; if (p.taste[k]! < 0.02) delete p.taste[k]; } }
