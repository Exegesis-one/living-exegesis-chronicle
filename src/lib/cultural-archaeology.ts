/**
 * Cultural archaeology: a read-time core sample from a surviving cultural form down to the
 * question and the recorded events that produced it. Pure projection over the fenced ledger and
 * the routing layer; nothing is saved, and dissolved incidents are reported as leaving no form.
 */
import type { AmnesiacState, Community } from './amnesiac';
import { ledgerOf, type WorldEvent } from './events';
import { addLineageNode, beginLineage, routeCulturalSeeds, type CulturalArtifactSeed, type IncidentArchetype, type LineageStage } from './cultural-routing';
import type { FailureKind } from './prediction-problem-extractor';
import { generateEtiologicalFigure, generateNickname, generateObserverRole, generateThresholdRite } from './cultural-morphology';
import { crystallizedInstitutionalTitle } from './cultural-crystallization';

export interface Stratum { stage: LineageStage; label: string }
export interface ArchaeologicalSample {
  seedId: string;
  archetype: IncidentArchetype;
  failureKind: FailureKind;
  question: string;
  trauma: number;
  attention: number;
  /** Surface first, question last. */
  strata: Stratum[];
  anchors: { id: string; year: number; text: string }[];
}
export interface CommunityStratigraphy { communityId: string; samples: ArchaeologicalSample[]; dissolved: { question: string; count: number }[] }

export const ARCHETYPE_LABEL: Record<IncidentArchetype, string> = {
  SpecialistWatcher: 'Expertise — watchers and offices',
  ApotropaicRite: 'Rite — figures and protections',
  VigilantHabit: 'Vigilance — nicknames and habits',
  DissolvedNothing: 'Absorbed — left no form',
};

function sampleOf(s: AmnesiacState, communityId: string, seed: CulturalArtifactSeed, byId: Map<string, WorldEvent>): ArchaeologicalSample | null {
  let l = beginLineage(seed); if (!l) return null;
  const root = l.nodes[0]!.id;
  const push = (stage: LineageStage, label: string | null, parent: string) => { if (label) l = addLineageNode(l!, stage, label, parent); return l!.nodes[l!.nodes.length - 1]!.id; };
  if (seed.archetype === 'SpecialistWatcher') { const o = push('observer', generateObserverRole(s, communityId, seed), root); push('institution', crystallizedInstitutionalTitle(s, communityId, seed), o); }
  else if (seed.archetype === 'ApotropaicRite') { push('myth', generateEtiologicalFigure(s, communityId, seed), root); push('ritual', generateThresholdRite(s, communityId, seed), root); }
  else push('idiom', generateNickname(s, communityId, seed), root);
  const strata = [...l.nodes].reverse().map(n => ({ stage: n.stage, label: n.label }));
  const anchors = seed.sourceEventIds.map(id => byId.get(id)).filter((e): e is WorldEvent => !!e).map(e => ({ id: e.id, year: e.year, text: e.text })).sort((a, b) => a.year - b.year);
  return { seedId: seed.id, archetype: seed.archetype, failureKind: seed.failureKind, question: seed.originatingQuestion, trauma: seed.traumaScore, attention: seed.attentionScore, strata, anchors };
}

const CACHE = new WeakMap<readonly WorldEvent[], Map<string, CommunityStratigraphy>>();
export function communityStratigraphy(s: AmnesiacState, g: Community): CommunityStratigraphy {
  const events = ledgerOf(s);
  let per = CACHE.get(events); if (!per) { per = new Map(); CACHE.set(events, per); }
  const hit = per.get(g.id); if (hit) return hit;
  // Not part of the cache key: crystallization also reads s.world.communities for real contact,
  // which can change (new foundings) without the ledger changing. Those are rare, additive, cheap
  // to recompute, and never invalidate what's already cached for an existing community's own events.
  const out = computeStratigraphy(s, events, g); per.set(g.id, out); return out;
}
function computeStratigraphy(s: AmnesiacState, events: readonly WorldEvent[], g: Community): CommunityStratigraphy {
  const byId = new Map(events.map(e => [e.id, e]));
  const seeds = routeCulturalSeeds(events, g.id);
  const samples = seeds.map(x => sampleOf(s, g.id, x, byId)).filter((x): x is ArchaeologicalSample => !!x);
  const dissolved = seeds.filter(x => x.archetype === 'DissolvedNothing').map(x => ({ question: x.originatingQuestion, count: x.sourceEventIds.length }));
  return { communityId: g.id, samples, dissolved };
}

/** The sample whose surviving form carries this exact label, if any. */
export function sampleForLabel(st: CommunityStratigraphy, label: string): ArchaeologicalSample | undefined {
  const k = label.trim().toLowerCase();
  return st.samples.find(x => x.strata.some(n => n.stage !== 'question' && n.label.toLowerCase() === k));
}
