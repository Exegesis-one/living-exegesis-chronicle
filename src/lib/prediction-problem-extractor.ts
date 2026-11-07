/**
 * Prediction problems induced from a settlement's recorded failures.
 *
 * Pure read-time projection: ledger events → recurring costly failure clusters →
 * predictability filter → survival question + expected observer role. Nothing is
 * saved and no history is invented; every problem cites the event ids it came from.
 * Biome never creates a problem by itself — only recorded suffering does.
 */
import type { WorldEvent } from './events';

export type ProblemDomain = 'ecological' | 'technical' | 'social' | 'institutional';
export type FailureKind = 'blight' | 'flood' | 'wreck' | 'dispute' | 'illicit_trade' | 'theft' | 'fever' | 'elder_death';

export interface LeadIndicator { channel: 'perceptual' | 'biological' | 'material' | 'behavioral'; sensor: string; leadWindow: 'hours' | 'days' | 'seasonal_turn'; reliability: number }

export interface FailureCluster { kind: FailureKind; domain: ProblemDomain; eventIds: string[]; years: number[]; recurrence: number; mortality: number; subsistence: number; labor: number }

export interface PredictionProblem {
  id: string;
  question: string;
  domain: ProblemDomain;
  cluster: FailureCluster;
  costScore: number;
  predictabilityScore: number;
  score: number;
  leadIndicators: LeadIndicator[];
  observerRole: string;
}

interface Profile { domain: ProblemDomain; mortality: number; subsistence: number; labor: number; question: string; observer: string; indicators: LeadIndicator[] }

/** Per-failure stakes and the warnings the world affords. Fever and elder deaths afford none, so they leave grief, not a folk class. */
const PROFILES: Record<FailureKind, Profile> = {
  blight: { domain: 'ecological', mortality: 0.2, subsistence: 0.9, labor: 0.3, question: 'When does a healthy ear become a dead harvest?', observer: 'husk-examiner', indicators: [
    { channel: 'biological', sensor: 'rust-spotting on the lower sheath', leadWindow: 'days', reliability: 0.9 },
    { channel: 'perceptual', sensor: 'sour-mould scent in the morning mist', leadWindow: 'days', reliability: 0.8 },
    { channel: 'material', sensor: 'damp grain clumping in store', leadWindow: 'hours', reliability: 0.75 }] },
  flood: { domain: 'ecological', mortality: 0.4, subsistence: 0.6, labor: 0.8, question: 'When will the lower fields drown?', observer: 'water-reader', indicators: [
    { channel: 'material', sensor: 'water standing where it ran yesterday', leadWindow: 'days', reliability: 0.85 },
    { channel: 'perceptual', sensor: 'sheen and smell of the low ground', leadWindow: 'days', reliability: 0.7 }] },
  wreck: { domain: 'ecological', mortality: 0.8, subsistence: 0.4, labor: 0.5, question: 'Which water will turn a boat over?', observer: 'surf-watcher', indicators: [
    { channel: 'perceptual', sensor: 'pitch of the breakers', leadWindow: 'hours', reliability: 0.75 },
    { channel: 'biological', sensor: 'drift-wrack turning against the run', leadWindow: 'hours', reliability: 0.8 },
    { channel: 'behavioral', sensor: 'gulls roosting low before swell', leadWindow: 'hours', reliability: 0.7 }] },
  dispute: { domain: 'social', mortality: 0.05, subsistence: 0.4, labor: 0.3, question: 'Whose claim holds when unclaimed goods come in?', observer: 'mark-weigher', indicators: [
    { channel: 'material', sensor: 'notches and kin marks on the goods', leadWindow: 'days', reliability: 0.8 },
    { channel: 'behavioral', sensor: 'who walks the strand before dawn', leadWindow: 'hours', reliability: 0.7 }] },
  illicit_trade: { domain: 'social', mortality: 0.05, subsistence: 0.2, labor: 0.1, question: 'Who deals after dark?', observer: 'night-listener', indicators: [
    { channel: 'behavioral', sensor: 'repeated night routes down the back ways', leadWindow: 'hours', reliability: 0.75 },
    { channel: 'perceptual', sensor: 'coin and breath where no trade is recorded', leadWindow: 'hours', reliability: 0.6 }] },
  theft: { domain: 'social', mortality: 0.05, subsistence: 0.4, labor: 0.1, question: 'Whose hand is in the stores?', observer: 'store-keeper', indicators: [
    { channel: 'material', sensor: 'stores lighter than the tally', leadWindow: 'days', reliability: 0.7 }] },
  fever: { domain: 'ecological', mortality: 0.9, subsistence: 0.2, labor: 0.2, question: 'Who will the fever take?', observer: 'none', indicators: [] },
  elder_death: { domain: 'social', mortality: 0.3, subsistence: 0.1, labor: 0.1, question: 'Who carries the work when the old die?', observer: 'none', indicators: [] },
};

/** The recurring question a failure kind poses; culture forms around this, not around the event. */
export function questionOf(kind: FailureKind): string { return PROFILES[kind].question; }

/** Classify one recorded event by its kind and its own words; unmatched events yield nothing. */
export function failureKindOf(e: WorldEvent): FailureKind | undefined {
  const t = e.text.toLowerCase();
  if (e.kind === 'blight' || e.kind === 'flood' || e.kind === 'wreck' || e.kind === 'dispute') return e.kind;
  if (e.kind === 'crime') return /in secret|sold .*(spirit|dreamweed)/.test(t) ? 'illicit_trade' : /stole|took|lifted|filched/.test(t) ? 'theft' : undefined;
  if (e.kind === 'death') return /fever|sick/.test(t) ? 'fever' : 'elder_death';
  return undefined;
}

/** Recurring costly failures, each carrying the ids of the events that make it real. */
export function failureClusters(events: readonly WorldEvent[], settlementId?: string): FailureCluster[] {
  const groups = new Map<FailureKind, WorldEvent[]>();
  for (const e of events) {
    if (settlementId && e.settlementId && e.settlementId !== settlementId) continue;
    const k = failureKindOf(e);
    if (k) groups.set(k, [...(groups.get(k) ?? []), e]);
  }
  return [...groups].map(([kind, es]) => {
    const p = PROFILES[kind];
    return { kind, domain: p.domain, eventIds: es.map(e => e.id), years: es.map(e => e.year), recurrence: es.length, mortality: p.mortality, subsistence: p.subsistence, labor: p.labor };
  });
}

/** Cost saturates with recurrence: one event is a memory, repetition is a pressure. */
export function costOf(c: FailureCluster): number {
  const stakes = Math.max(c.mortality, c.subsistence) * 0.7 + c.labor * 0.3;
  return Math.min(1, stakes * (1 - Math.exp(-0.6 * c.recurrence)) * 1.4);
}

/** Predictability is the best reliability among the warnings the world affords; none means no folk class. */
export function predictabilityOf(kind: FailureKind): number {
  return PROFILES[kind].indicators.reduce((m, i) => Math.max(m, i.reliability), 0);
}

/** Ranked prediction problems; unpredictable suffering (fever, elder deaths) is pruned, not dressed up. */
export function extractPredictionProblems(events: readonly WorldEvent[], settlementId?: string): PredictionProblem[] {
  return failureClusters(events, settlementId)
    .map(cluster => {
      const p = PROFILES[cluster.kind];
      const costScore = costOf(cluster), predictabilityScore = predictabilityOf(cluster.kind);
      return { id: `${settlementId ?? 'world'}:${cluster.kind}`, question: p.question, domain: p.domain, cluster, costScore, predictabilityScore, score: costScore * predictabilityScore, leadIndicators: p.indicators, observerRole: p.observer };
    })
    .filter(p => p.predictabilityScore > 0 && p.score > 0.05)
    .sort((a, b) => b.score - a.score || a.cluster.kind.localeCompare(b.cluster.kind));
}
