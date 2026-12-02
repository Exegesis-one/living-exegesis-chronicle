// Personality is read, never assigned. Nothing here is stored or drawn: it is measured at read time from what the person has become (her drives and assumptions, the film on her lens, how she has met what happened,
// what she has done to others), and set against everyone else in the world, so a trait means "more than most of these people", not a fixed score. Six axes, each from several of her own records:
//   volatility   how readily strain overtakes her (load, fears, thin security, how much she displaces or defers)       ~ neuroticism (Costa & McCrae)
//   sociability  how much she is drawn to and keeps company (affiliation, ties held, regard held of many)              ~ extraversion
//   openness     how far she takes the new (lens openness, tries and bettering, low skepticism)                         ~ openness to experience
//   steadiness   how long she holds and works a thing through (patience, mastery, form over discharge, reflexivity)    ~ conscientiousness
//   warmth       how she has treated others (kindnesses given, trust held, assumed kindness of the world, little displacement/betrayal) ~ agreeableness
//   ambition     how hard she reaches (achievement and power drives, gap to her ideal, schemes begun)                   ~ HEXACO/Dark-triad-adjacent striving
// The names (a "guarded, steady" person) come from where she sits among the rest; they are descriptions, and nothing reads them to decide an act.
// Scholarship (from memory): Costa & McCrae (five-factor), Ashton & Lee (HEXACO), Mischel (situation-bound consistency: the axes are summaries of recorded conduct, not causes), Allport (traits as the lexicon of description).
import type { NativeCivilization, NativePerson } from './native-civilization';
import { lensOf } from './native-inner';
import { MIND, mindOf } from './native-mind';

export const AXES = ['volatility', 'sociability', 'openness', 'steadiness', 'warmth', 'ambition'] as const;
export type Axis = typeof AXES[number];
export interface Personality { raw: Record<Axis, number>; /** against everyone else alive: standard deviations from the mean */ z: Record<Axis, number>; /** the poles she stands out on, strongest first */ marks: { axis: Axis; high: boolean; z: number }[]; /** a short description from those poles */ words: string[] }
const c01 = (x: number) => Math.max(0, Math.min(1, x));
const POLE: Record<Axis, [string, string]> = { volatility: ['even', 'easily overturned'], sociability: ['solitary', 'company-seeking'], openness: ['set in her ways', 'curious'], steadiness: ['restless', 'steady'], warmth: ['hard', 'warm'], ambition: ['content', 'driven'] };
function rawOf(w: NativeCivilization, p: NativePerson, rx: { n: number; displace: number; defer: number; form: number; discharge: number; kind: number }, sch: { began: number; turned: number }): Record<Axis, number> {
  const M = mindOf(w, p), L = lensOf(w, p), n = Math.max(1, rx.n), ties = Object.keys(p.knots ?? {}).filter(k => k.startsWith('who:') && (p.knots![k]!.v > 0.1)).length, held = Object.keys(p.regard ?? {}).length, S = M.self;
  return {
    volatility: 0.35 * c01(p.load ?? 0) + 0.2 * (M.drive.fa + M.drive.fr + M.drive.fp) / 3 + 0.2 * (1 - L.security) / 2 + 0.15 * (rx.displace + rx.defer) / n + 0.1 * c01(p.tol ?? 0),
    sociability: 0.4 * M.drive.aff + 0.25 * c01(ties / 6) + 0.2 * c01(held / 12) + 0.15 * (1 - M.drive.fr),
    openness: 0.4 * c01((L.openness + 1) / 2) + 0.25 * (1 - c01((L.skepticism + 1) / 2)) + 0.2 * c01((p.tech ?? []).filter(t => t.by === p.id).length / 4) + 0.15 * (M.world.sense + 1) / 2,
    steadiness: 0.35 * (1 - M.disc) + 0.25 * c01((L.reflexivity + 1) / 2) + 0.2 * rx.form / n + 0.2 * (1 - c01(p.tol ?? 0)),
    warmth: 0.3 * (M.world.kind + 1) / 2 + 0.25 * rx.kind / n + 0.25 * (1 - rx.displace / n) + 0.2 * (1 - c01(sch.turned / 2)),
    ambition: 0.35 * (M.drive.ach + M.drive.pow) / 2 + 0.25 * c01(S ? (S.ideal - S.actual) * 2 : 0) + 0.25 * c01(sch.began / 3) + 0.15 * M.drive.fa,
  };
}
let cache: { w: NativeCivilization; at: number; raw: Map<string, Record<Axis, number>>; mean: Record<Axis, number>; sd: Record<Axis, number> } | undefined;
function population(w: NativeCivilization) {
  const era = Math.floor(w.ticks / 240); if (cache && cache.w === w && cache.at === era) return cache;
  const live = w.people.filter(p => p.diedAt === undefined), rxBy = new Map<string, { n: number; displace: number; defer: number; form: number; discharge: number; kind: number }>();
  for (const r of w.reactions ?? []) { const o = rxBy.get(r.who) ?? { n: 0, displace: 0, defer: 0, form: 0, discharge: 0, kind: 0 }; o.n++; o[r.channel]++; if (r.cause === 'kindness') o.kind++; rxBy.set(r.who, o); }
  const sc = new Map<string, { began: number; turned: number }>(); for (const s of w.schemes ?? []) { const o = sc.get(s.by) ?? { began: 0, turned: 0 }; o.began++; if (s.stage === 'turned') o.turned++; sc.set(s.by, o); }
  const raw = new Map<string, Record<Axis, number>>(); for (const p of live) raw.set(p.id, rawOf(w, p, rxBy.get(p.id) ?? { n: 0, displace: 0, defer: 0, form: 0, discharge: 0, kind: 0 }, sc.get(p.id) ?? { began: 0, turned: 0 }));
  const mean = {} as Record<Axis, number>, sd = {} as Record<Axis, number>; for (const a of AXES) { const v = [...raw.values()].map(r => r[a]), m = v.reduce((x, y) => x + y, 0) / Math.max(1, v.length); mean[a] = m; sd[a] = Math.sqrt(v.reduce((x, y) => x + (y - m) ** 2, 0) / Math.max(1, v.length)) || 1; }
  return (cache = { w, at: era, raw, mean, sd });
}
/** Who she is, read from what she has become and set against the rest. Undefined for the dead or those with no mind recorded. */
export function personalityOf(w: NativeCivilization, p: NativePerson, edge = 0.6): Personality | undefined {
  if (p.diedAt !== undefined || !p.mind) return undefined; const pop = population(w), raw = pop.raw.get(p.id); if (!raw) return undefined;
  const z = {} as Record<Axis, number>; for (const a of AXES) z[a] = (raw[a] - pop.mean[a]) / pop.sd[a];
  const marks = AXES.map(axis => ({ axis, high: z[axis] > 0, z: z[axis] })).filter(m => Math.abs(m.z) >= edge).sort((a, b) => Math.abs(b.z) - Math.abs(a.z));
  const words = marks.slice(0, 2).map(m => POLE[m.axis][m.high ? 1 : 0]); return { raw, z, marks, words: words.length ? words : ['unremarkable'] };
}
/** How far she stands from the rest on one axis (0 for anyone not yet read). Cheap: the population is re-read once a season. */
export function traitOf(w: NativeCivilization, p: NativePerson, axis: Axis): number {
  if (!MIND.on || !p.mind || p.diedAt !== undefined) return 0; const pop = population(w), r = pop.raw.get(p.id); return r ? Math.max(-2, Math.min(2, (r[axis] - pop.mean[axis]) / pop.sd[axis])) : 0;
}
