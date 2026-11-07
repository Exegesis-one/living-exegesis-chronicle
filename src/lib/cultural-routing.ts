/**
 * Cultural routing: recorded failure clusters → CulturalArtifactSeed → IncidentArchetype.
 *
 * INVARIANT: Culture does not form around events. Culture forms around recurring questions.
 * Trauma (how much it hurt) and attention (how watchable and repeated it is) are separate axes;
 * their quadrant decides which cultural organ may descend, never which content. Pure, unsaved,
 * and every seed cites the ledger events that make it real. Most incidents dissolve.
 */
import type { WorldEvent } from './events';
import { failureClusters, predictabilityOf, questionOf, type FailureCluster, type FailureKind } from './prediction-problem-extractor';

export type IncidentArchetype = 'SpecialistWatcher' | 'ApotropaicRite' | 'VigilantHabit' | 'DissolvedNothing';
export type LineageStage = 'question' | 'observer' | 'institution' | 'idiom' | 'myth' | 'ritual';

export interface CulturalArtifactSeed {
  id: string;
  settlementId?: string | undefined;
  failureKind: FailureKind;
  archetype: IncidentArchetype;
  originatingQuestion: string;
  sourceEventIds: string[];
  traumaScore: number;
  attentionScore: number;
  recurrenceScore: number;
  predictabilityScore: number;
}

export interface LineageNode { id: string; stage: LineageStage; label: string; parentId?: string }

export interface CulturalLineage {
  predictionProblemId: string;
  originatingQuestion: string;
  originatingArchetype: IncidentArchetype;
  sourceEventIds: string[];
  nodes: LineageNode[];
}

export const TRAUMA_THRESHOLD = 0.4;
export const ATTENTION_THRESHOLD = 0.35;

/** How much it hurt: worst of life or subsistence, plus recovery labour. Independent of recurrence. */
export function traumaOf(c: FailureCluster): number {
  return Math.min(1, Math.max(c.mortality, c.subsistence) * 0.8 + c.labor * 0.2);
}

/** Diminishing returns: one event is a memory, repetition is a pressure, 22 is saturation. */
export function recurrenceOf(n: number): number { return 1 - Math.exp(-0.6 * Math.max(0, n)); }

/** How much people watch for it: only foreseeable, repeated suffering earns attention. */
export function attentionOf(predictability: number, recurrence: number): number { return predictability * recurrence; }

export function classifyQuadrant(trauma: number, attention: number): IncidentArchetype {
  const hT = trauma >= TRAUMA_THRESHOLD, hA = attention >= ATTENTION_THRESHOLD;
  return hT ? (hA ? 'SpecialistWatcher' : 'ApotropaicRite') : (hA ? 'VigilantHabit' : 'DissolvedNothing');
}

export function seedFromCluster(c: FailureCluster, settlementId?: string): CulturalArtifactSeed {
  const traumaScore = traumaOf(c), recurrenceScore = recurrenceOf(c.recurrence), predictabilityScore = predictabilityOf(c.kind);
  const attentionScore = attentionOf(predictabilityScore, recurrenceScore);
  return { id: `${settlementId ?? 'world'}:${c.kind}`, settlementId, failureKind: c.kind, archetype: classifyQuadrant(traumaScore, attentionScore),
    originatingQuestion: questionOf(c.kind), sourceEventIds: [...c.eventIds], traumaScore, attentionScore, recurrenceScore, predictabilityScore };
}

/** All four quadrants, including unforeseeable suffering (fever) and dissolved noise. */
export function routeCulturalSeeds(events: readonly WorldEvent[], settlementId?: string): CulturalArtifactSeed[] {
  return failureClusters(events, settlementId).map(c => seedFromCluster(c, settlementId))
    .sort((a, b) => b.traumaScore + b.attentionScore - (a.traumaScore + a.attentionScore) || a.failureKind.localeCompare(b.failureKind));
}

/** A lineage begins at its question; DissolvedNothing has no lineage. */
export function beginLineage(seed: CulturalArtifactSeed): CulturalLineage | null {
  if (seed.archetype === 'DissolvedNothing') return null;
  return { predictionProblemId: seed.id, originatingQuestion: seed.originatingQuestion, originatingArchetype: seed.archetype,
    sourceEventIds: [...seed.sourceEventIds], nodes: [{ id: `${seed.id}#question`, stage: 'question', label: seed.originatingQuestion }] };
}

/** Returns a new lineage with one descendant; parent must exist. Never mutates the input. */
export function addLineageNode(l: CulturalLineage, stage: LineageStage, label: string, parentId: string): CulturalLineage {
  if (!l.nodes.some(n => n.id === parentId)) throw new Error(`unknown lineage parent ${parentId}`);
  return { ...l, nodes: [...l.nodes, { id: `${l.predictionProblemId}#${stage}:${l.nodes.length}`, stage, label, parentId }] };
}

/** Ancestry path from a node back to the originating question. */
export function ancestryOf(l: CulturalLineage, nodeId: string): LineageNode[] {
  const byId = new Map(l.nodes.map(n => [n.id, n])), out: LineageNode[] = [];
  for (let n = byId.get(nodeId); n; n = n.parentId ? byId.get(n.parentId) : undefined) out.push(n);
  return out;
}
