// What kills a small people (default off, `MORT.on`). The engine's deaths are almost all old age: nobody dies of the cold, the fever or the wound that does not close. Here:
//  - A young child is at risk each step of an illness or exposure that kills, by age (the first year most, then less), more when she is hungry, when others about her are sick, when she has
//    no shelter-craft to keep her warm, and much more when no parent of hers lives at her place; a parent about her halves it.
//  - A body hurt past a threshold in one step may take an infection; it either clears (rest, company, a fed body) or kills.
// Rates are this engine's posits, set to the range reported for small forager groups (Gurven and Kaplan 2007; Hill and Hurtado 1996: about 20% of infants dead in the first year, about
// 45% before fifteen; most adult deaths from illness, the rest from accident and violence) and checked against it in docs/mortality.md, not tuned to what the game needs of them.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { hash, rng } from './library';
import { die } from './native-kinship';
import { LEARNING_PERIOD, craftShelter } from './native-power';
import { WATCH, vigOf } from './native-vigilance';

export const MORT = { on: false, BIRTH: 0.2, EARLY: 0.055, LATE: 0.012, HUNGRY: 2, SICKHERE: 1.5, ORPHAN: 2, PARENT: 0.5, DROP: 0.15, INFECT: 0.3, DIES: 0.2, MENDS: 0.3, MATERNAL: 0.015, ADULT: 0.004, KIN: 0.35, SENTRY: 0.25 };
export const MSTATS = { childbirth: 0, accident: 0, kept: 0, sentried: 0, child: 0, infection: 0, byAge: {} as Record<string, number>, infected: 0, mended: 0 };
const YEAR = LEARNING_PERIOD / 15, STEP = 40 / YEAR; // an ecology step is about 1.2 years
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
          if (r() < hz) { MSTATS.child++; const k = age < 1 ? '0-1' : age < 5 ? '1-5' : '5-15'; MSTATS.byAge[k] = (MSTATS.byAge[k] ?? 0) + 1; die(w, p, r() < 0.7 ? 'fever' : 'cold'); continue; }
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
