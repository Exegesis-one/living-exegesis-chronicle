// Which form a settlement's totalizing memory would take at the top of the ladder (native-ladder.ts). There are six, named by what
// organizes them, and a settlement holds all six at once at some weight: it leans to the one its own record pushes hardest.
//   precedent   obligations and rulings: inherited holdings, disputed estates, debts owed (the law-code form)
//   flux        process: a language that has no fixed things, a world that wears (the aphorism-of-flow form)
//   empirical   mechanism: failed beliefs explained by their causes, craft (the treatise form)
//   expiation   guilt and unpaid debts turned to rites of making clean (the mystery-liturgy form)
//   heroic      deeds that crossed between settlements, people put out (the saga form)
//   itinerary   fears and lessons bound to places, told as a route (the songline form)
// Weights come from signals the engine already records; the named forms are labels for the mechanism, and Earth's traditions are only
// the nearest analogues. Constants are engine hypotheses for the scorecard to calibrate.
import type { NativeCivilization } from './native-civilization';
import { theoryOf } from './native-theory';
import { gramOf } from './native-idiom';
import { propertyReport } from './native-property';

export const FORMS = ['precedent', 'flux', 'empirical', 'expiation', 'heroic', 'itinerary'] as const;
export type Form = typeof FORMS[number];
export const FORM = { MIN: 0.15, LEAD: 1.3 };
const sat = (x: number, k: number) => x / (x + k), w0 = (): Record<Form, number> => ({ precedent: 0, flux: 0, empirical: 0, expiation: 0, heroic: 0, itinerary: 0 });
export interface Lean { siteId: string; weights: Record<Form, number>; dominant: Form | 'mixed' | 'none' }
export function formsOf(w: NativeCivilization): { sites: Lean[]; world: Record<Form, number>; dominant: Form | 'mixed' | 'none' } {
  const live = w.people.filter(p => p.diedAt === undefined), gini = propertyReport(w).world, out: Lean[] = [], deeds = w.mores?.deeds ?? [], debts = w.mores?.debts ?? [], dead = new Map(deeds.map(d => [d.id, d] as const));
  const lead = (x: Record<Form, number>): Form | 'mixed' | 'none' => { const s = FORMS.slice().sort((a, b) => x[b] - x[a]); return x[s[0]!] < FORM.MIN ? 'none' : x[s[0]!] >= FORM.LEAD * x[s[1]!] ? s[0]! : 'mixed'; };
  for (const s of w.sites) {
    const here = live.filter(p => p.siteId === s.id), n = here.length; if (!n) continue; const x = w0();
    const heirs = here.filter(p => (p.heired ?? 0) > 0).length / n, owed = debts.filter(d => d.paid < d.owed && dead.get(d.deedId)?.siteId === s.id).length;
    x.precedent = 0.5 * heirs * (0.5 + 0.5 * gini) + 0.5 * sat(owed, 2); // what was inherited, weighted by how unequal holdings are, and what is owed
    x.flux = here.filter(p => gramOf(w, p).proc).length / n;
    const th = here.map(p => theoryOf(w, p)); x.empirical = 0.6 * (th.filter(t => t.anomalies.length > 0).length / n) + 0.4 * Math.min(1, here.reduce((a, p) => a + (p.craft ?? 0), 0) / n);
    x.expiation = 0.5 * sat(here.reduce((a, p) => a + (p.guilt ?? 0), 0) / n, 0.3) + 0.5 * sat(owed, 2);
    const crossed = deeds.filter(d => { const v = w.people.find(q => q.id === d.victims[0]); return v && v.siteId !== d.siteId && (d.siteId === s.id || v.siteId === s.id); }).length, expelled = deeds.filter(d => d.siteId === s.id && d.response === 'expel').length;
    x.heroic = 0.6 * sat(crossed, 1) + 0.4 * sat(expelled, 1);
    const fx = (w.fixations ?? []).filter(f => f.siteId === s.id); x.itinerary = 0.6 * sat(fx.reduce((a, f) => a + Object.keys(f.holders).length, 0) / n, 1) + 0.4 * sat(fx.length, 2);
    out.push({ siteId: s.id, weights: x, dominant: lead(x) });
  }
  const world = w0(); for (const f of FORMS) world[f] = out.length ? out.reduce((a, l) => a + l.weights[f], 0) / out.length : 0;
  return { sites: out, world, dominant: lead(world) };
}
