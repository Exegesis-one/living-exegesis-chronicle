// What a person thinks and what she says are not the same (default off with the mind layer, `MIND.on`). Some things she carries she would not say to anyone near her: that she goes back over a wrong, that she pictures
// herself above her neighbours, that she envies a model, that she took her anger out on someone weaker. Each such pursuit carries a GUARD (how much saying it would expose her). Whether it is said depends on how far she trusts
// the one who asks (affinity and held trust) and how open she is by nature, against her guard raised by what she fears (of rejection, of losing face); a person under heavy strain slips more. Below that line she says nothing,
// or says the FACE she keeps in public: the plain part, the civil word, the claim of ordinary effort. Rates are this engine's posits. Scholarship (from memory): Goffman (face-work, the presentation of self),
// Altman & Taylor (social penetration: disclosure deepens with trust), Wegner (thought suppression), Gross (suppression as regulation).
import type { NativeCivilization, NativePerson } from './native-civilization';
import { lensOf } from './native-inner';
import { trustIn } from './native-counsel';
import { waryOf } from './native-tales';
import { MIND, mindOf } from './native-mind';
import { hash } from './library';

export const DISCLOSE = { STRANGER: 0.2, SLIP: 0.35 };
const c01 = (x: number) => Math.max(0, Math.min(1, x));
/** How far she would let this one hear what she keeps back. A stranger, or no one in particular, gets little. */
export function openTo(w: NativeCivilization, p: NativePerson, listener?: string): number {
  const L = lensOf(w, p), wary = waryOf(p); if (!listener) return DISCLOSE.STRANGER * (0.5 + L.openness) * (1 - wary);
  const aff = (w.affinity ?? {})[`${p.id}>${listener}`] ?? 0, kin = p.kin?.parents?.includes(listener) || p.kin?.spouse === listener ? 0.25 : 0;
  return c01(0.5 * aff + 0.5 * (trustIn(w, p.id, listener) - 0.3) + 0.25 * L.openness + kin - (kin ? 0.3 : 1) * 0.3 * wary);
}
/** What she says: the thing itself, her face for it, or nothing. */
export function veil<T extends { say: string; guard?: number; face?: string }>(w: NativeCivilization, p: NativePerson, x: T, listener?: string): T | undefined {
  if (!x.guard || !MIND.on) return x; const M = mindOf(w, p), fear = 0.5 * M.drive.fr + 0.5 * M.drive.fp, need = x.guard * (0.75 + 0.6 * fear), slip = (p.load ?? 0) > 0.9 && (hash(`${w.descent.seed}:slip:${p.id}:${listener ?? ''}:${x.say.length}`) % 1000) / 1000 < DISCLOSE.SLIP;
  if (openTo(w, p, listener) >= need || slip) return x; return x.face ? { ...x, say: x.face, guard: 0 } : undefined;
}
