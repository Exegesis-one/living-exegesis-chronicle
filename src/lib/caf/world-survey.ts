// World survey: measures whether a generated world meets the conditions for a meaningful, playable world
// (rival explanations, grounded in differing ground, with real evidence for a council). Pure and deterministic.
// Development instrument only, wired into no game system. Pass lines are engine posits, tuned by batch rounds.
import { emptyAmnesiac } from '../amnesiac';
import { buildEvolutionaryWorld } from '../evolutionary-world';
import { foundNativeCivilization, growUntilReady, nativeReadiness, type NativeCivilization } from '../native-civilization';
import { nativePhilosophy, theoriesOf } from '../native-philosophy';
import { startFlow, stepFlow, PROLOGUE_SECONDS } from '../primordial-flow';
import { settleTerrain } from '../world-canvas';
import type { DescentWorld } from '../descent-types';
import type { School } from '../native-philosophy';

export type ConditionId = 'C1' | 'C2' | 'C3' | 'C4' | 'C5' | 'C6' | 'C7' | 'C8';
export type FaultCode = 'C1_TIMEOUT_OR_TICKS' | 'C2_UNIFORM_GROUND' | 'C2_NO_GROUND_PROPERTIES' | 'C3_GINI_OUT_OF_BAND' | 'C3_BATCH_SPREAD_FLAT'
  | 'C4_CHEMISTRY_STAGE_FLAT' | 'C5_SINGLETON_CAMPS' | 'C5_NO_RIVAL_SCHOOLS' | 'C6_CAMPS_UNGROUNDED' | 'C7_INSUFFICIENT_ANOMALIES' | 'C8_COUNCIL_OUTCOME_UNREACHABLE';
export interface ConditionCheck { id: ConditionId; passed: boolean; value: number | string; threshold: string; faultCode?: FaultCode; detail?: string }
export interface WorldSurveyReport {
  seed: number; tier: 'fast' | 'slow'; playable: boolean; richnessScore: number;
  checks: Partial<Record<ConditionId, ConditionCheck>>; faults: FaultCode[];
  metrics: Record<string, number | string | number[]>;
}

export const PASS = { maxTicks: 7040, siteSpread: 0.25, giniLo: 0.45, giniHi: 0.75, batchSpread: 0.15, chemStages: 4, anomalies: 3 } as const;

export function gini(xs: readonly number[]) {
  const s = [...xs].sort((a, b) => a - b), n = s.length, t = s.reduce((a, b) => a + b, 0);
  if (!n || !t) return 0;
  let c = 0; s.forEach((x, i) => { c += (2 * (i + 1) - n - 1) * x; }); return c / (n * t);
}

const check = (id: ConditionId, passed: boolean, value: number | string, threshold: string, faultCode: FaultCode, detail?: string): ConditionCheck =>
  ({ id, passed, value, threshold, ...(passed ? {} : { faultCode }), ...(detail ? { detail } : {}) });

/** Fast tier: ground, resource skew and chemistry, without growing a people. */
export function fastChecks(seed: number, d: DescentWorld = buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: seed }, true)) {
  let f = startFlow(seed); while (f.time < PROLOGUE_SECONDS) f = stepFlow(f, 1 / 30);
  const cells = settleTerrain(f).cells;
  const res = cells.filter(c => !c.sea).map(c => c.moist * Math.log1p(c.acc)), g = gini(res);
  // C2: the settled ground carries no hardness/porosity/saturation fields yet; only moisture and flow exist.
  const props = ['hardness', 'porosity', 'saturation'].filter(k => k in (cells[0] ?? {}));
  const chem = d.origin.chemistry.records, stages = new Set(chem.map(r => r.process)).size;
  return {
    C2: check('C2', false, props.length, `site property spread >= ${PASS.siteSpread}`, props.length ? 'C2_UNIFORM_GROUND' : 'C2_NO_GROUND_PROPERTIES', 'ground cells hold only elevation, flow and moisture'),
    C3: check('C3', g >= PASS.giniLo && g <= PASS.giniHi, +g.toFixed(3), `${PASS.giniLo}-${PASS.giniHi}`, 'C3_GINI_OUT_OF_BAND'),
    C4: check('C4', stages >= PASS.chemStages, stages, `>= ${PASS.chemStages} distinct stages`, 'C4_CHEMISTRY_STAGE_FLAT', `${chem.length} records`),
    metrics: { resourceGini: +g.toFixed(3), distinctChemistryStages: stages, chemistryRecords: chem.length },
  };
}

/** Why camps fail: per practice with 2+ explanations, how many distinct exact causes and cause kinds, and the largest camp. */
export function campFragmentation(w: NativeCivilization) {
  const living = w.people.filter(p => p.diedAt === undefined);
  let practices = 0, singletonOnly = 0, kindSplit = 0; const largest: number[] = [];
  for (const g of w.practices) {
    const ex = living.flatMap(p => (p.etiologies ?? []).filter(x => x.practiceId === g.id));
    if (ex.length < 2) continue;
    practices++;
    const by = new Map<string, number>(), kinds = new Map<string, number>();
    for (const x of ex) { const k = `${x.causeKind}:${x.causeId}`; by.set(k, (by.get(k) ?? 0) + 1); kinds.set(x.causeKind, (kinds.get(x.causeKind) ?? 0) + 1); }
    const max = Math.max(...by.values()); largest.push(max);
    if ([...by.values()].filter(n => n >= 2).length < 2) singletonOnly++;
    if ([...kinds.values()].filter(n => n >= 2).length >= 2) kindSplit++;
  }
  return { practices, singletonOnly, kindSplit, largestCamp: largest.length ? Math.max(...largest) : 0 };
}

/** Full social span, not physical divergence: substrate evidence is still deferred to C2. */
export function schoolSiteIds(school: School, siteOf: ReadonlyMap<string, string>) {
  return [...new Set(school.camps.flatMap(c => c.holders.flatMap(h => {
    const site = siteOf.get(h);
    return site ? [site] : [];
  })))];
}

export function slowChecks(seed: number, w: NativeCivilization, elapsedMs: number) {
  const ph = nativePhilosophy(w), schools = theoriesOf(w, ph.inquiries), frag = campFragmentation(w);
  const ready = nativeReadiness(w).ready;
  const siteOf = new Map(w.people.map(p => [p.id, p.siteId]));
  const grounded = schools.filter(s => schoolSiteIds(s, siteOf).length >= 2).length;
  return {
    C1: check('C1', ready && w.ticks <= PASS.maxTicks, w.ticks, `ready within ${PASS.maxTicks} ticks`, 'C1_TIMEOUT_OR_TICKS', `${Math.round(elapsedMs / 1000)}s`),
    C5: check('C5', schools.length >= 1, schools.length, '>= 1 school, 2 camps of 2+', frag.singletonOnly === frag.practices ? 'C5_SINGLETON_CAMPS' : 'C5_NO_RIVAL_SCHOOLS',
      `${frag.practices} contested practices, ${frag.singletonOnly} only singleton/one camp, ${frag.kindSplit} split by cause kind, largest camp ${frag.largestCamp}`),
    // C6 is a placeholder until C2 ground properties exist: only schools whose camps live at different sites count.
    C6: check('C6', grounded >= 1, grounded, '>= 1 school across sites', 'C6_CAMPS_UNGROUNDED', 'social span only; physical ground divergence not yet measured'),
    // C7: no anomaly records exist yet without player crafting; counted as zero until a real source is identified.
    C7: check('C7', false, 0, `>= ${PASS.anomalies}`, 'C7_INSUFFICIENT_ANOMALIES', `${w.episodes.filter(e => !e.success).length} failed exchanges, not yet tied to causes`),
    metrics: { ticksToReadiness: w.ticks, elapsedMs, rivalSchoolCount: schools.length, groundedSchoolCount: grounded, disputes: ph.inquiries.filter(i => i.kind === 'dispute').length, ...frag },
  };
}

export function surveyConditions(seed: number, tier: 'fast' | 'slow'): WorldSurveyReport {
  const d = buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: seed }, true);
  const fast = fastChecks(seed, d);
  let checks: Partial<Record<ConditionId, ConditionCheck>> = { C2: fast.C2, C3: fast.C3, C4: fast.C4 }, metrics: WorldSurveyReport['metrics'] = { ...fast.metrics };
  if (tier === 'slow') {
    const t0 = Date.now(), w = growUntilReady(foundNativeCivilization(d), 24000), slow = slowChecks(seed, w, Date.now() - t0);
    checks = { ...checks, C1: slow.C1, C5: slow.C5, C6: slow.C6, C7: slow.C7 }; metrics = { ...metrics, ...slow.metrics };
  }
  const faults = Object.values(checks).flatMap(c => c?.faultCode ? [c.faultCode] : []);
  const playable = tier === 'slow' && (['C1', 'C2', 'C5', 'C6', 'C7'] as const).every(k => checks[k]?.passed);
  const richnessScore = (['C3', 'C4', 'C8'] as const).filter(k => checks[k]?.passed).length;
  return { seed, tier, playable, richnessScore, checks, faults, metrics };
}

/** Batch-level checks stay out of the per-seed survey so single runs remain stateless. */
export function batchChecks(reports: readonly WorldSurveyReport[]) {
  const g = reports.map(r => Number(r.metrics['resourceGini']));
  const spread = g.length ? Math.max(...g) - Math.min(...g) : 0;
  return { C3_batch: check('C3', spread >= PASS.batchSpread, +spread.toFixed(3), `>= ${PASS.batchSpread} across worlds`, 'C3_BATCH_SPREAD_FLAT') };
}

export const FAST_SEEDS = [777, 11, 23, ...Array.from({ length: 37 }, (_, i) => 1000 + i * 97)];
