// Mate choice (engine posits, default off: `CHOICE.on`). What a person is drawn to in another is itself inherited, like the temperament loci
// (native-temperament.ts): five preference loci, each the weight she gives one thing she can see in a candidate. A founder's weights are standing
// variation (her own hash); a child takes each locus from one of its parents with the lineage's copy error (copyError), and the set is derived on
// first read from the recorded parents, so nothing is stored for old worlds and nothing is assigned.
//   standing  - how others stand toward them (native-power.ts, which includes acclaim when ACCLAIM is on)
//   health    - how well they are
//   vigor     - size and manipulation: what a body can do (disposition, so a life's early stress shows)
//   fame      - acclaim won by hard journeys and the tales told of them (native-acclaim.ts)
//   repute    - how far the people around them believe they keep the customs (native-repute.ts; 0.5 where REPUTE is off)
//   symmetry  - 1 minus the developmental noise they carry: mean |plastic|, the early perturbations of this life (how steadily they grew)
// Drawn-to = the preference-weighted mean of the candidate's cues (0..1). It scales the chance two who are warm to each other bond, and
// how much a held person values a newcomer over the bond she has; warmth is still what makes the first move (native-kinship.ts).
import type { NativeCivilization, NativePerson } from './native-civilization';
import { copyError, disposition } from './native-temperament';
import { standingOf } from './native-power';
import { fameNow } from './native-acclaim';
import { reputeOf } from './native-repute';
import { hash } from './library';

export const CHOICE = { on: false, LEAN: 0.8 };
export const CUES = ['standing', 'health', 'vigor', 'fame', 'symmetry', 'repute'] as const;
export type Cue = typeof CUES[number];
const c01 = (x: number) => Math.max(0, Math.min(1, x));
const u = (tag: string) => (hash(tag) % 100000) / 100000;

/** Her five preference weights: from her recorded parents, or standing variation for a founder. */
export function prefsOf(w: NativeCivilization, p: NativePerson, depth = 0): number[] {
  if (p.prefs) return p.prefs;
  const err = copyError(w), parents = (p.parentIds ?? []).map(id => w.people.find(q => q.id === id)).filter((q): q is NativePerson => !!q);
  const base = (i: number) => parents.length && depth < 40 ? prefsOf(w, parents[hash(`${p.id}:pref:from:${i}`) % parents.length]!, depth + 1)[i]! : 0.1 + 0.8 * u(`${w.descent.seed}:pref:${p.id}:${i}`);
  return (p.prefs = CUES.map((_, i) => { const g = base(i); return u(`${p.id}:pref:fail:${i}`) < err ? c01(g + (u(`${p.id}:pref:step:${i}`) - 0.5) * 0.24) : g; }));
}
/** What can be seen of someone, each 0..1. */
export function cuesOf(w: NativeCivilization, p: NativePerson): Record<Cue, number> {
  const noise = p.plastic?.length ? p.plastic.reduce((s, x) => s + Math.abs(x), 0) / p.plastic.length : 0;
  return { standing: c01(standingOf(w, p)), health: c01(p.health ?? 1), vigor: c01(disposition(p, 'size') * 0.5 + disposition(p, 'manipulation') * 0.5), fame: c01(fameNow(w, p) * 2), repute: reputeOf(w, p), symmetry: c01(1 - noise * 5) };
}
/** How drawn x is to y (0..1): her weights over his cues. */
export function drawn(w: NativeCivilization, x: NativePerson, y: NativePerson): number {
  const pr = prefsOf(w, x), c = cuesOf(w, y); let num = 0, den = 0; CUES.forEach((k, i) => { num += pr[i]! * c[k]; den += pr[i]!; }); return den > 0 ? num / den : 0.5;
}
/** A multiplier near 1 on a pair's bonding: above 1 where each is drawn to the other more than the people around them typically are. */
export const fancy = (w: NativeCivilization, x: NativePerson, y: NativePerson) => (CHOICE.on ? 1 + CHOICE.LEAN * (drawn(w, x, y) - 0.5) * 2 : 1);
