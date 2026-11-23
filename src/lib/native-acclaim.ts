// Acclaim (engine posits, default off: `ACCLAIM.on`; works through trails, native-trails.ts). Where a place's custom restrains someone
// from taking a mate or goods (native-deeds.ts: the act was drawn and held back), the desire does not go (native-desire.ts: `pent`).
// Standing is a way to have what custom forbids taking: a mate is won by warmth and standing (native-mating.ts), goods by standing
// (native-power.ts). So the pent desire is read here as a drive toward acclaim, with no rule of its own and nothing set per place:
//   drive = pent mate + pent goods + half of pent standing   (0..1)
// A person driven this way (a) risks more: a leg told to be harmful puts them off less, (b) tells a larger tale (the boast grows with the drive and so does the cap on it),
// and (c) gains fame from legs walked and from tales told of them that others hear; fame adds to standing (WEIGHT) and fades (KEEP).
import type { NativeCivilization, NativePerson } from './native-civilization';
import { REPUTE, reputeOf, show } from './native-repute';

export const ACCLAIM = { on: false, K: 1, DARE: 1, FAME: 0.3, WEIGHT: 0.4, /** share of fame kept per tick */ KEEP: 0.995,
  /** Acclaim is given by someone to someone (off: it is just added to the subject). On: it is remembered as an audience, and a giver gives more the more of the people near them already acclaim the subject (prestige-biased copying, Henrich & Gil-White). */ AUDIENCE: false, PRESTIGE: 1, WINDOW: 1200,
  /** Those with plenty give to the most acclaimed near them, for closeness (Mauss; Bourdieu). */ TRIBUTE: false, TRIB: 0.1 };
/** instrument: the drive and boasts across a run (the drive fades by the end, so the end state says little) */
export const STATS = { tribute: 0, tributeSum: 0, acclaims: 0, copied: 0, walks: 0, driveSum: 0, driveMax: 0, driven: 0, tells: 0, boastSum: 0, drivenTells: 0 };
const c01 = (x: number) => Math.max(0, Math.min(1, x));
/** How much of what she wants custom has held back, read as a drive to be acclaimed. */
export const driveOf = (p: NativePerson) => c01((p.pent?.mate ?? 0) + (p.pent?.goods ?? 0) + 0.5 * (p.pent?.standing ?? 0));
/** Fame now: what was won, faded by the ticks since it last changed. */
export const fameNow = (w: NativeCivilization, p: NativePerson) => (p.fame ?? 0) * ACCLAIM.KEEP ** Math.max(0, w.ticks - (p.fameAt ?? w.ticks));
export function addFame(w: NativeCivilization, p: NativePerson, x: number) { p.fame = c01(fameNow(w, p) + x); p.fameAt = w.ticks; }

let popTick = -1, popBy = new Map<string, number>();
const hereCount = (w: NativeCivilization, siteId: string) => { if (popTick !== w.ticks) { popTick = w.ticks; popBy = new Map(); for (const q of w.people) if (q.diedAt === undefined) popBy.set(q.siteId, (popBy.get(q.siteId) ?? 0) + 1); } return popBy.get(siteId) ?? 0; };
/** How many have acclaimed this person lately. */
export const audienceOf = (w: NativeCivilization, p: NativePerson) => p.audience ? Object.values(p.audience).filter(t => w.ticks - t < ACCLAIM.WINDOW).length : 0;
/** `giver` acclaims `subject` by `amount`. With AUDIENCE on, the giver gives more the larger the share of the subject's place that already acclaims them. */
export function acclaimTo(w: NativeCivilization, giver: NativePerson, subject: NativePerson, amount: number) {
  if (!ACCLAIM.AUDIENCE) { addFame(w, subject, amount); return; }
  const n = audienceOf(w, subject), crowd = Math.min(1, n / Math.max(4, hereCount(w, subject.siteId)));
  (subject.audience ??= {})[giver.id] = w.ticks; STATS.acclaims++; if (crowd > 0.2) STATS.copied++;
  addFame(w, subject, amount * (1 + ACCLAIM.PRESTIGE * crowd));
}
/** Those with plenty give to the most acclaimed at their place, for closeness; the gift is an acclaim, and warms the giver toward the one given to. */
export function stepTribute(w: NativeCivilization, tick: number) {
  if (!ACCLAIM.on || !ACCLAIM.TRIBUTE || tick % 8) return;
  const by = new Map<string, NativePerson[]>(); for (const p of w.people) if (p.diedAt === undefined && p.store !== undefined) (by.get(p.siteId) ?? by.set(p.siteId, []).get(p.siteId)!).push(p);
  for (const here of by.values()) {
    if (here.length < 4) continue; const mean = here.reduce((t, p) => t + (p.store ?? 0), 0) / here.length;
    const worth = (p: NativePerson) => fameNow(w, p) * (REPUTE.on ? 0.5 + reputeOf(w, p) : 1), star = here.reduce((b, p) => (worth(p) > worth(b) ? p : b), here[0]!); if (fameNow(w, star) < 0.02) continue;
    for (const g of here) {
      if (g.id === star.id || (g.store ?? 0) <= Math.max(1, 1.2 * mean)) continue;
      const give = ACCLAIM.TRIB * ((g.store ?? 0) - mean) * Math.min(1, fameNow(w, star) * 4); if (give < 0.01) continue;
      g.store = (g.store ?? 0) - give; star.store = (star.store ?? 0) + give; g.tribOut = (g.tribOut ?? 0) + give; star.tribIn = (star.tribIn ?? 0) + give; STATS.tribute++; STATS.tributeSum += give;
      const aff = (w.affinity ??= {}); aff[`${g.id}>${star.id}`] = (aff[`${g.id}>${star.id}`] ?? 0) + 0.05 * give;
      acclaimTo(w, g, star, 0.01 * give); show(w, g, REPUTE.ACT * Math.min(2, give * 4));
    }
  }
}
