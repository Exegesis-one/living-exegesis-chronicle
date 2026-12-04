// Care (default off, `CARE.on`): seeking an advantage for others, which comes back to her. A person's concern for those near her is her own (how much she is drawn to company, how attached she is, how open); it is not a rule.
// It does three things, each of which a person who cares would do, and each of which pays her too (the ones she helps stand better with her, and she is the one they go to).
//  - TEACHING: she weighs, beside what a move would better for her, what showing her way to those near her whose way is poorer would better for them (native-appraisal.ts, native-technique.ts `teachWay`), counted by her concern.
//  - OFFERING: one who knows a practice that answers a trouble another near her feels offers it, unasked (native-felt.ts), counted by her concern and how close the two stand.
//  - SHARED TROUBLE: what troubles her place (the ache of those who live there) pulls on her to find an answer, as far as she cares for them (native-felt.ts `findPull`), so the finder works for the many.
// Rates are this engine's posits (reciprocity: Trivers; Nowak; indirect reciprocity, standing: Nowak & Sigmund).
import type { NativeCivilization, NativePerson } from './native-civilization';
import { mindOf, MIND } from './native-mind';
import { lensOf } from './native-inner';

export const CARE = { on: false, OFFER: 0.35, TEACH: 1.0, SHARE: 1.5, THANKS: 0.05, STATS: { taught: 0, offered: 0 } };
const c01 = (x: number) => Math.max(0, Math.min(1, x));
/** How much she cares for the welfare of those near her, 0..1: her pull to company, her attachment, her openness. */
export const concernOf = (w: NativeCivilization, p: NativePerson) => c01(0.1 + 0.45 * (MIND.on ? mindOf(w, p).drive.aff : 0.5) + 0.3 * (p.attach ?? 0.6) + 0.15 * (lensOf(w, p).openness ?? 0.5));
/** What each place aches from, 0..1 (set by native-felt.ts each step). */
export const SITE_ACHE = new WeakMap<object, Map<string, number>>();
