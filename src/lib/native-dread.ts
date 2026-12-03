// What each person is afraid of and wants, as a person (default off, `DREAD.on`). Everyone knows she will die, and that knowledge is not the same size in each of them.
// Her dread of death comes from what she has seen (deaths at her place, and of her own, weigh more), how well she is, and how timid or bold she was born (a heritable
// bent, her parents' mean and a little of her own). Dread then moves her: she wants company, goods laid by, standing to be remembered by, and a line to carry on (a mate where
// there are sexes, a bud where there are not); she keeps the customs of her place harder and goes less readily to raid; and what she has to say is more often a warning.
// That is the terror-management account (Becker 1973; Greenberg, Solomon & Pyszczynski 1986: reminders of death raise defence of one's worldview, and the pursuit of symbolic and
// literal immortality: renown, children, belonging), here as an engine posit. Each person also has a personal bent for each desire (how much she wants it, of her own), so two
// people in one place with the same things to want do not want them alike. Nothing here is told to anyone; every number is read off the record, and the weights are posits.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { DESIRES, type Desire, type Wants } from './native-desire';
import { BUDDING_STORE_REAL } from './native-kinship';
import { express } from './native-temperament';
import { hash } from './library';

export const DREAD = { on: false, BASE: 0.2, TIMID: 0.25, WITNESS: 0.1, KIN: 0.3, OWN: 0.4, SICK: 0.3, DECAY: 0.96, WINDOW: 1536, WANT: 0.5, WORLD: 0.5, CAUTION: 0.6, BENT: 0.5, BUD: 0.8, SATED: 0.7, DRIVE: 0 };
const c01 = (x: number) => Math.max(0, Math.min(1, x));
const u = (k: string) => (hash(k) % 2001) / 1000 - 1;
const parents = (w: NativeCivilization, p: NativePerson) => (p.parentIds ?? []).map(id => w.people.find(q => q.id === id)).filter((q): q is NativePerson => !!q);

/** Her own bent for each desire (a multiplier near 1), and how timid (+) or bold (-) she is: her parents' mean with a little of her own, or her own if she has none. */
export function traitsOf(w: NativeCivilization, p: NativePerson): { bent: Record<Desire, number>; timid: number } {
  if (p.bent && p.timid !== undefined) return { bent: p.bent as Record<Desire, number>, timid: p.timid };
  const par = parents(w, p).map(q => traitsOf(w, q)), bent = {} as Record<Desire, number>;
  for (const d of DESIRES) bent[d] = Math.max(0.3, par.length ? par.reduce((s, t) => s + t.bent[d], 0) / par.length + 0.3 * u(`${p.id}:bent:${d}`) : 1 + DREAD.BENT * u(`${p.id}:bent:${d}`));
  const timid = Math.max(-1, Math.min(1, par.length ? par.reduce((s, t) => s + t.timid, 0) / par.length + 0.45 * u(`${p.id}:timid`) : u(`${p.id}:timid`)));
  return { bent, timid };
}
/** Her dread of death now, 0..1. */
export const dreadOf = (p: NativePerson) => (DREAD.on ? p.dread ?? DREAD.BASE : 0);
/** One pass: take in what she has seen, and set her dread. */
export function stepDread(w: NativeCivilization, tick: number) {
  if (!DREAD.on) return;
  const dead = w.people.filter(q => q.diedAt !== undefined && tick - q.diedAt <= DREAD.WINDOW);
  for (const p of w.people) {
    if (p.diedAt !== undefined) continue;
    if (p.bent === undefined) { const t = traitsOf(w, p); p.bent = t.bent; p.timid = t.timid; }
    const near = dead.filter(q => q.siteId === p.siteId && q.diedAt! > (p.seenAt ?? 0)); // each death counted once, when she first takes it in
    let s = 0; for (const q of near) s += DREAD.WITNESS + (p.parentIds?.includes(q.id) || q.parentIds?.includes(p.id) ? DREAD.KIN : 0);
    p.seenAt = Math.max(p.seenAt ?? 0, ...near.map(q => q.diedAt!)); p.deathExposure = (p.deathExposure ?? 0) * DREAD.DECAY + s;
    p.dread = c01(DREAD.BASE + DREAD.TIMID * (p.timid ?? 0) + p.deathExposure + DREAD.SICK * (1 - (p.health ?? 1)) * (1 + 0.5 * (p.timid ?? 0)));
  }
}
/** Her desires as she holds them: each scaled by her own bent, the budding want given to clones, and dread turned into wanting company, goods, standing and a line. */
export function bendWants(w: NativeCivilization, p: NativePerson, base: Wants): Wants {
  if (!DREAD.on) return base; const t = traitsOf(w, p), d = dreadOf(p), out = { ...base };
  if (p.sex === 'clone') { const ready = c01((p.store ?? 0) / BUDDING_STORE_REAL) * (0.5 + 0.5 * express(w, p, 'branching')) * c01(p.health ?? 1); out.mate = c01(DREAD.BUD * ready); }
  for (const k of DESIRES) out[k] = c01(out[k] * t.bent[k]);
  const here = w.people.filter(q => q.diedAt === undefined && q.siteId === p.siteId && q.id !== p.id), warm = here.length ? here.reduce((s, q) => s + Math.max(0, (w.affinity ?? {})[`${p.id}>${q.id}`] ?? 0), 0) / here.length : 0, sated = c01(warm / 1.6); // company already had is company no longer wanted
  out.belong = c01(out.belong * (1 - DREAD.SATED * sated) + DREAD.WANT * d * 0.6); out.goods = c01(out.goods + DREAD.WANT * d * 0.4); out.standing = c01(out.standing + DREAD.WANT * d * 0.5); if (out.mate > 0 || p.sex !== 'clone') out.mate = c01(out.mate + DREAD.WANT * d * 0.4 * (out.mate > 0 ? 1 : 0));
  return out;
}
/** How hard she holds to the customs of her place: dread makes her keep them. */
export const worldview = (p: NativePerson) => 1 + (DREAD.on ? DREAD.WORLD * dreadOf(p) : 0);
/** How readily she goes where she might be killed. */
export const caution = (p: NativePerson) => 1 - (DREAD.on ? DREAD.CAUTION * dreadOf(p) : 0);

/** Terror makes her reach: the more she dreads death the harder she is pulled to take, strike and poison (Becker's immortality striving; mortality salience raises aggression toward those who threaten one's worldview). Off while DRIVE is 0. */
export const drive = (p: NativePerson) => 1 + (DREAD.on ? DREAD.DRIVE * dreadOf(p) : 0);
