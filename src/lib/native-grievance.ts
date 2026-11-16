// Slights, grudges and deeds: where ressentiment and will come from when no one may take from anyone's body or store.
// A person who goes hungry beside someone flush at the same place holds it against them; the grievance travels by
// talk to those who believe the teller; two people with a grudge between them sometimes have it out, and the one who
// carries it off gains will while the other is slighted in turn; a hunt won, or a way of getting water found, also
// builds will. No goods or health move in any of it. Every grievance and deed is a recorded life event with its cause,
// so a person's ressentiment and will can be traced to what produced them. Rates are bounded engine hypotheses.
import type { NativeCivilization, NativePerson, NativeReceipt } from './native-civilization';
import { noteLife, standingOf, HUNGRY_BELOW } from './native-power';
import { attachOf, willOf, RESENT_FADE } from './native-psyche';
import { lensOf } from './native-inner';

export const FLUSH_ABOVE = 1.2, SLIGHT_CHANCE = 0.1, CONFRONT_AT = 0.15, CONFRONT_CHANCE = 0.06, TELL_CHANCE = 0.2;
const c01 = (x: number, hi = 1) => Math.max(0, Math.min(hi, x));
export const grudgeOf = (p: NativePerson, other: string) => p.grudge?.[other] ?? 0;

/** p comes to hold something against `other`: ressentiment grows, warmth toward them falls. */
export function slight(w: NativeCivilization, p: NativePerson, other: string, amount: number, ref: string) {
  if (amount <= 0.005) return;
  p.resent = c01((p.resent ?? 0) + amount);
  p.grudge = { ...(p.grudge ?? {}), [other]: c01(grudgeOf(p, other) + amount) };
  const aff = (w.affinity ??= {}), k = `${p.id}>${other}`; aff[k] = (aff[k] ?? 0) - 0.5 * amount;
  noteLife(w, 'grievance', p, amount, other, ref);
}
export function deed(w: NativeCivilization, p: NativePerson, amount: number, ref?: string) {
  p.willShift = Math.min(0.4, (p.willShift ?? 0) + amount);
  noteLife(w, 'deed', p, amount, undefined, ref);
}
/** Hunger beside plenty, at one place, is felt as a slight; the less secure and less attached feel it more. */
export function hungerSlights(w: NativeCivilization, a: NativePerson, b: NativePerson, e: NativeReceipt, r: () => number) {
  if (a.siteId !== b.siteId || !(e.outcome > 0)) return;
  for (const [x, y] of [[a, b], [b, a]] as const) {
    if ((x.store ?? 0) >= HUNGRY_BELOW || (y.store ?? 0) < FLUSH_ABOVE) continue;
    const feel = SLIGHT_CHANCE * (1.2 - lensOf(w, x).security) * (1.1 - attachOf(x));
    if (r() < feel) slight(w, x, y.id, 0.15 * Math.min(1, ((y.store ?? 0) - (x.store ?? 0)) / 3) * (1.2 - standingOf(w, x)), e.id);
  }
}
/** People with a grudge between them sometimes have it out. The stronger carries it; nothing is taken from either. */
export function confront(w: NativeCivilization, a: NativePerson, b: NativePerson, e: NativeReceipt, r: () => number) {
  if (a.siteId !== b.siteId) return;
  const g = Math.max(grudgeOf(a, b.id), grudgeOf(b, a.id)); if (g < CONFRONT_AT || r() >= CONFRONT_CHANCE) return;
  const power = (p: NativePerson) => willOf(w, p) + standingOf(w, p) + 0.3 * (r() - 0.5), win = power(a) >= power(b) ? a : b, lose = win === a ? b : a;
  deed(w, win, 0.04, e.id); slight(w, lose, win.id, 0.1, e.id);
}
/** A grievance told to someone who believes the teller becomes theirs, in part. */
export function tellGrievance(w: NativeCivilization, teller: NativePerson, hearer: NativePerson, ref: string, r: () => number) {
  const top = Object.entries(teller.grudge ?? {}).filter(([id]) => id !== hearer.id).sort((x, y) => y[1] - x[1])[0]; if (!top || r() >= TELL_CHANCE) return;
  const l = lensOf(w, hearer), warm = c01(((w.affinity ?? {})[`${hearer.id}>${teller.id}`] ?? 0) / 1.6);
  const amount = 0.4 * top[1] * (0.3 + l.credulity) * (1 - 0.5 * l.skepticism) * (0.3 + 0.7 * warm);
  slight(w, hearer, top[0], amount, ref);
}
