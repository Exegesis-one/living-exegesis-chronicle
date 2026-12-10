// What kills a small people (default off, `MORT.on`). The engine's deaths are almost all old age: nobody dies of the cold, the fever or the wound that does not close. Here:
//  - A young child is at risk each step of an illness or exposure that kills, by age (the first year most, then less), more when she is hungry, when others about her are sick, when she has
//    no shelter-craft to keep her warm, and much more when no parent of hers lives at her place; a parent about her halves it.
//  - A body hurt past a threshold in one step may take an infection; it either clears (rest, company, a fed body) or kills.
// Rates are this engine's posits, set to the range reported for small forager groups (Gurven and Kaplan 2007; Hill and Hurtado 1996: about 20% of infants dead in the first year, about
// 45% before fifteen; most adult deaths from illness, the rest from accident and violence) and checked against it in docs/mortality.md, not tuned to what the game needs of them.
import { joyDone } from './native-joy';
import type { NativeCivilization, NativePerson } from './native-civilization';
import { hash, rng } from './library';
import { die } from './native-kinship';
import { LEARNING_PERIOD, craftShelter } from './native-power';
import { WATCH, vigOf, affords } from './native-vigilance';
import { noteSighting } from './native-showing';

export const MORT = { on: false, BIRTH: 0.2, EARLY: 0.055, LATE: 0.012, HUNGRY: 2, SICKHERE: 1.5, ORPHAN: 2, PARENT: 0.5, DROP: 0.15, INFECT: 0.3, DIES: 0.2, MENDS: 0.3, CARE: false, EFFMAX: 0.8, CARECOST: 0.01, TRYC: 0.2, LEARNC: 0.15, MATERNAL: 0.015, ADULT: 0.004, KIN: 0.35, SENTRY: 0.25 };
export const CAREHABITS = ['huddle', 'carry', 'burrow'] as const; type CareHabit = typeof CAREHABITS[number];
export const MSTATS = { careUsed: {} as Record<string, { n: number; lived: number }>, copiedCare: 0, childbirth: 0, accident: 0, kept: 0, sentried: 0, child: 0, infection: 0, byAge: {} as Record<string, number>, infected: 0, mended: 0 };
const YEAR = LEARNING_PERIOD / 15, STEP = 40 / YEAR; // an ecology step is about 1.2 years
/** What a carer can do for a child against the cold and the fever, where her body and the place allow it. Strength is what the body and the place permit; which she uses is what has served her. */
function careStrength(w: NativeCivilization, h: CareHabit, here: NativePerson[], siteId: string, young: boolean): { cold: number; fever: number } {
  const b: any = w.descent.body ?? {}, arms = (b.grip?.arms ?? 0) > 0, touch = (b.channels ?? []).includes('touch'), a = affords(w, siteId);
  switch (h) {
    case 'huddle': return touch || arms ? { cold: Math.min(1, here.length / 4), fever: 0.15 } : { cold: 0, fever: 0 };
    case 'carry': return arms && young ? { cold: 0.5, fever: 0.4 } : { cold: 0, fever: 0 };
    case 'burrow': return (b.regions ?? []).includes('limb') || arms ? { cold: Math.min(1, 0.25 + 0.6 * a.cover + Math.min(0.3, a.relief * 2)), fever: 0.1 } : { cold: 0, fever: 0 };
  }
}
export function stepMortality(w: NativeCivilization, tick: number) {
  if (!MORT.on) return;
  const r = rng(hash(`${w.descent.seed}:mort:${tick}`)), by = new Map<string, NativePerson[]>();
  for (const p of w.people) if (p.diedAt === undefined) (by.get(p.siteId) ?? by.set(p.siteId, []).get(p.siteId)!).push(p);
  for (const here of by.values()) {
    const sick = here.filter(p => (p.health ?? 1) < 0.6).length / Math.max(1, here.length);
    for (const p of here) {
      const m = (p.mort ??= {}), h = p.health ?? 1;
      if (p.bornAt !== undefined && p.diedAt === undefined) {
        const age = (tick - p.bornAt) / YEAR;
        if (age < 15) {
          let hz = (age < 1 ? MORT.BIRTH : age < 5 ? MORT.EARLY : MORT.LATE) * STEP;
          if (p.store < 0.2) hz *= MORT.HUNGRY; if (sick > 0.25) hz *= MORT.SICKHERE; hz *= craftShelter(p) * 1.2;
          const parents = (p.parentIds ?? []).map(id => here.find(z => z.id === id)).filter((z): z is NativePerson => !!z); hz *= parents.length ? MORT.PARENT : MORT.ORPHAN;
          // a wary parent keeps a child close and out of harm; another wary adult at the place keeps an eye out for all the young: what her watchfulness buys, and what it costs her in yield
          if (WATCH.on) { const pv = Math.max(0, ...parents.map(vigOf)), sv = Math.max(0, ...here.filter(z => z !== p && (z.bornAt === undefined || (tick - z.bornAt) / YEAR >= 15) && !parents.includes(z)).map(vigOf)); if (pv > 0) { hz *= 1 - MORT.KIN * pv; MSTATS.kept++; } if (sv > 0) { hz *= 1 - MORT.SENTRY * sv; MSTATS.sentried++; } }
          // care: the one who has her in charge (a parent, else any grown person at the place) uses a habit that has served her, if her body and the place allow it
          let ph: CareHabit | undefined, carer: NativePerson | undefined, ef = 0, ec = 0;
          if (MORT.CARE) {
            carer = parents[0] ?? here.find(z => z !== p && (z.bornAt === undefined || (tick - z.bornAt) / YEAR >= 15));
            if (carer) { const cq = (carer.care ??= {}), young = age < 3, opts = CAREHABITS.filter(h => { const x = careStrength(w, h, here, p.siteId, young); return x.cold + x.fever > 0; });
              if (opts.length) { ph = r() < MORT.TRYC ? opts[Math.floor(r() * opts.length)]! : opts.reduce((bst, h) => (cq[h] ?? 0.3) > (cq[bst] ?? 0.3) ? h : bst, opts[0]!); const x = careStrength(w, ph, here, p.siteId, young); ec = x.cold * MORT.EFFMAX; ef = x.fever * MORT.EFFMAX; carer.store = Math.max(0, carer.store - MORT.CARECOST); noteSighting(w, `ev:do:${ph}`, carer); joyDone(w, carer, ph, true); } }
          }
          const hf = hz * 0.7 * (1 - ef), hc = hz * 0.3 * (1 - ec), roll = r(), died = roll < hf + hc;
          if (carer && ph) { const cq = carer.care!, u = (MSTATS.careUsed[ph] ??= { n: 0, lived: 0 }); u.n++; if (!died) u.lived++; cq[ph] = (cq[ph] ?? 0.3) + MORT.LEARNC * ((died ? 0 : 1) - (cq[ph] ?? 0.3));
            if (!died && cq[ph]! > 0.4) for (const z of here) if (z !== carer && r() < 0.05) { const zq = (z.care ??= {}); if ((zq[ph] ?? 0.3) < cq[ph]! * 0.8) { zq[ph] = 0.5 * cq[ph]!; MSTATS.copiedCare++; } } }
          if (died) { MSTATS.child++; const k = age < 1 ? '0-1' : age < 5 ? '1-5' : '5-15'; MSTATS.byAge[k] = (MSTATS.byAge[k] ?? 0) + 1; die(w, p, roll < hf ? 'fever' : 'cold'); continue; }
        }
      }
      if (p.bornAt !== undefined && p.bornAt > tick - 40 && p.bornAt <= tick) { const ps = (p.parentIds ?? []).map(id => here.find(z => z.id === id) ?? w.people.find(z => z.id === id)).filter((z): z is NativePerson => !!z && z.diedAt === undefined), mother = ps.find(z => z.sex === 'female') ?? (ps.some(z => z.sex === 'male' || z.sex === 'female') ? undefined : ps[0]); if (mother && r() < MORT.MATERNAL) { MSTATS.childbirth++; die(w, mother, 'childbirth'); } }
      if ((p.bornAt === undefined || (tick - p.bornAt) / YEAR >= 15) && p.diedAt === undefined && r() < MORT.ADULT) { MSTATS.accident++; die(w, p, 'accident'); continue; }
      if (m.h0 !== undefined && m.h0 - h >= MORT.DROP && m.inf === undefined && r() < MORT.INFECT) { m.inf = tick; MSTATS.infected++; }
      if (m.inf !== undefined) {
        const care = here.some(z => z.id !== p.id && z.store > 0.3) ? 0.6 : 1;
        if (r() < MORT.MENDS * (p.store > 0.3 ? 1.5 : 0.7) / care * 0.7) { delete m.inf; MSTATS.mended++; }
        else if (r() < MORT.DIES * care) { MSTATS.infection++; die(w, p, 'infection'); continue; }
      }
      m.h0 = h;
    }
  }
}
