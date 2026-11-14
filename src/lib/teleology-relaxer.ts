// Deterministic symbolic meet-in-the-middle pass. These affinities and bounds are engine posits,
// not physical laws. A desired worldview is a hypothesis: it cannot make itself inevitable,
// invent a niche, change an established IAS, or turn an explanation into an observation.
import { hash, rng } from './library';
import type { DescentWorld } from './descent-types';
import type { NativeCivilization, NativeConcept } from './native-civilization';
import type { CulturalNode, RelaxationDecision, SemanticOntologyGraph, SoftCalibration, TeleologicalArchetype } from './ontology-types';

const ARCHETYPES: readonly TeleologicalArchetype[] = ['steward-debt-payer', 'pattern-completer', 'archive-echo', 'symbiont-weaver', 'crucible-refiner'];
export function scaffoldCalibration(d: DescentWorld, target?: TeleologicalArchetype) {
  const affinities = [1 + (d.pav.energyFlux === 'chaotic-flaring' ? 1 : 0),
    1 + (d.pav.energyFlux === 'high-periodic' ? 1 : 0),
    1 + (d.pav.dissipationRate === 'rapid-weathering' ? 1 : 0),
    1 + (d.body?.rearing === 'provisioned' ? 1 : 0),
    1 + (d.tools.length ? 1 : 0)];
  let draw = rng(hash(`${d.seed}:ontology:telos`))() * affinities.reduce((a, b) => a + b, 0);
  const selected = ARCHETYPES.find((_, i) => (draw -= affinities[i] ?? 1) <= 0) ?? 'archive-echo';
  const archetype = target ?? selected;
  // Only otherwise-open attention choices are nudged (maximum +/-0.1). Physics and morphology
  // have already been executed by descent; perturbing either now would falsify its receipts.
  const soft: SoftCalibration = {
    retentionAttention: archetype === 'archive-echo' || archetype === 'steward-debt-payer' ? 0.6 : 0.5,
    repetitionAttention: archetype === 'pattern-completer' || archetype === 'symbiont-weaver' ? 0.6 : 0.5,
    materialAttention: archetype === 'crucible-refiner' ? 0.6 : 0.5,
  };
  return { archetype, soft, revisedPav: d.pav, revisedBody: d.body };
}

/** Resolve a conflicting proposed value downward. Never edit either input or past testimony. */
export function resolveRigidityConflict(constraint: CulturalNode, candidate: CulturalNode, key: string, required: string | number | boolean) {
  const accepted = candidate.status === 'proposal' && candidate.rigidity < constraint.rigidity && candidate.rigidity !== 100;
  const after = accepted ? { ...candidate.values, [key]: required } : { ...candidate.values };
  const decision: RelaxationDecision = { id: `resolve:${constraint.id}:${candidate.id}:${key}`, nodeId: candidate.id, constraintId: constraint.id,
    accepted, before: { ...candidate.values }, after,
    reason: accepted ? 'An unexecuted lower-rigidity proposal yields to its higher-rigidity ground.' : 'Established physics, observed episodes and held testimony are immutable; only softer proposals may yield.' };
  return { node: { ...candidate, values: after }, decision };
}

export function bootstrapOntologyGraph(d: DescentWorld, concepts: Map<string, NativeConcept>, target?: TeleologicalArchetype) {
  const calibration = scaffoldCalibration(d, target);
  const graph: SemanticOntologyGraph = { version: 1, archetype: calibration.archetype, tick: 0, nodes: {}, edges: [], relations: [], divergences: [], decisions: [], pending: [] };
  for (const field of ['energyFlux', 'fluidMedium', 'mineralPrecipitation', 'fluidDensity', 'inheritanceChannel', 'dissipationRate'] as const) {
    const id = `ias:${d.seed}:${field}`;
    graph.nodes[id] = { id, rigidity: 100, domain: 'physical', label: d.pav[field], parentIds: [], features: [field], sourceTick: 0,
      sourceIds: [d.pav.citation[field].cite], status: 'observed', values: { value: d.pav[field], raw: d.pav.raw[field] } };
  }
  const biology = new Map(d.radiation.nodes.map(n => [n.id, n]));
  for (const c of concepts.values()) {
    const n = biology.get(c.id);
    graph.nodes[c.id] = { id: c.id, rigidity: c.kind === 'ground' ? 100 : 80,
      domain: c.kind === 'ground' ? 'physical' : c.kind === 'tool' || c.kind === 'remains' ? 'material' : 'biological',
      label: c.describe, parentIds: [...c.parents], features: [...c.features], sourceTick: n?.generation ?? 0,
      sourceIds: [c.id, ...c.parents], status: 'observed', values: n ? { ...n.traits } : {} };
  }
  // A missing biological carrier falls back to EXISTING planetary material, not a fabricated
  // organism or mineral shelf. The fallback never asserts shells, eggs, flames or a tool exists.
  const fallback = `ias:${d.seed}:mineralPrecipitation`;
  graph.decisions.push({ id: `fallback:${d.seed}`, nodeId: fallback, constraintId: `ias:${d.seed}:fluidMedium`, accepted: true,
    before: {}, after: { carrier: fallback }, reason: 'If no known organism or tool supplies a carrier, use the recorded planetary material category; do not synthesize a biological niche.' });
  const bodyGround = graph.nodes['body:mouth'] ?? graph.nodes[fallback];
  if (bodyGround) {
    const proposal: CulturalNode = { id: 'scaffold:attention', rigidity: 30, domain: 'interpretation', label: 'hidden cultural attention proposal',
      parentIds: [bodyGround.id], features: [], sourceTick: 0, sourceIds: [bodyGround.id], status: 'proposal',
      values: { materialAttention: calibration.soft.materialAttention, retentionAttention: calibration.soft.retentionAttention, repetitionAttention: calibration.soft.repetitionAttention } };
    // No tools means no possible tool-directed contact. Lower the proposal, never conjure a tool.
    const resolution = resolveRigidityConflict(bodyGround, proposal, 'materialAttention', d.tools.length ? calibration.soft.materialAttention : 0.5);
    graph.nodes[proposal.id] = resolution.node; graph.decisions.push(resolution.decision);
  }
  return { graph, ...calibration };
}

/** Read-only projection from real contacts. Complete edges are published only when all four
 * anchors exist; missing anchors stay pending rather than receiving invented childhood lore. */
export function projectNativeOntology(w: NativeCivilization, concepts: Map<string, NativeConcept>): SemanticOntologyGraph {
  const { graph } = bootstrapOntologyGraph(w.descent, concepts);
  graph.tick = w.ticks;
  const episodes = new Map(w.episodes.map(e => [e.id, e]));
  const practices = new Map(w.practices.map(g => [g.id, g]));
  const people = new Map(w.people.map(p => [p.id, p]));
  const storyIndex = new Map(w.people.map(p => [p.id, new Map(p.stories.map(s => [s.id, s]))]));
  const divergenceIds = new Set<string>();
  const addEpisode = (id: string) => {
    const e = episodes.get(id); if (!e || graph.nodes[id]) return;
    graph.nodes[id] = { id, rigidity: 60, domain: 'experience', label: e.response === 'coordinate' ? 'working together after learning the form' : e.response === 'repeat' ? 'keeping a changed form in repetition' : 'stopping to show the form again',
      parentIds: [...e.parentIds], features: [e.referent], sourceTick: e.tick, sourceIds: [e.id], status: 'observed', values: { success: e.success, effort: e.effort, actor: e.actor, listener: e.listener } };
  };
  for (const site of w.sites) graph.nodes[site.id] = { id: site.id, rigidity: 60, domain: 'place', label: site.name, parentIds: [...site.parentIds], features: [], sourceTick: 0, sourceIds: [...site.parentIds], status: 'observed', values: {} };
  for (const p of w.people) {
    graph.nodes[p.id] = { id: p.id, rigidity: 80, domain: 'person', label: p.name, parentIds: [...p.nameParents], features: [], sourceTick: 0, sourceIds: [p.originEpisodeId, p.ancestorId], status: 'observed', values: { ancestorId: p.ancestorId } };
    const first = new Map<string, typeof p.stories[number]>(), verifications = new Map<string, string>();
    for (const s of p.stories) { const e = episodes.get(s.episodeId), k = s.referent ?? e?.referent;
      if (!k || !e) continue;
      if (!first.has(k)) first.set(k, s);
      if (s.kind === 'witnessed' && e.success) verifications.set(k, e.id);
    }
    const etiologies = new Map<string, NonNullable<typeof p.etiologies>[number]>();
    for (const x of p.etiologies ?? []) { const g = practices.get(x.practiceId); if (g) etiologies.set(g.referent, x); }
    for (const [k, s] of first) {
      const c = graph.nodes[k]; if (!c) continue;
      const e = episodes.get(s.episodeId); if (!e) continue;
      addEpisode(e.id);
      const learnId = `learning:${s.id}`;
      graph.nodes[learnId] = { id: learnId, rigidity: 60, domain: 'experience', label: s.kind === 'received' ? 'learning through a neighbour’s telling' : 'learning in a witnessed attempt',
        holderId: p.id, parentIds: [k, e.id, ...s.parentIds], features: [k], sourceTick: e.tick, sourceIds: [s.id, e.id], status: s.kind === 'received' ? 'received' : 'observed', values: { teller: s.fromId, explanationHeld: s.explanationHeld } };
      graph.relations.push({ id: `ground:${learnId}`, from: learnId, to: k, kind: 'grounded-in', sourceIds: [e.id, s.id] });
      if (s.kind === 'received' && people.has(s.fromId)) graph.relations.push({ id: `teacher:${learnId}`, from: learnId, to: s.fromId, kind: 'learned-from', sourceIds: [s.id, ...s.parentIds] });
      const verification = verifications.get(k), why = etiologies.get(k);
      const missing: ('verification' | 'etiology')[] = [];
      if (!verification) missing.push('verification'); if (!why) missing.push('etiology');
      if (!verification || !why) { graph.pending.push({ personId: p.id, conceptId: k, missing }); continue; }
      addEpisode(verification);
      graph.nodes[why.id] = { id: why.id, rigidity: 30, domain: 'interpretation', label: `attributed cause: ${why.causeKind}`, holderId: p.id,
        parentIds: [why.causeId, why.practiceId], features: [k], sourceTick: episodes.get(why.grounds[0] ?? '')?.tick ?? 0, sourceIds: [...why.grounds], status: 'conjecture', values: { causeKind: why.causeKind, causeId: why.causeId } };
      graph.edges.push({ id: `semantic:${p.id}:${k}`, personId: p.id, conceptId: k, embodiedRoot: k, calibration: learnId, calibrationStage: 'recorded-learning', adultVerification: verification, folkEtiology: why.id, sourceIds: [...new Set([s.id, e.id, verification, ...why.grounds])] });
      graph.relations.push({ id: `verify:${p.id}:${k}`, from: learnId, to: verification, kind: 'verified-by', sourceIds: [verification] },
        { id: `explain:${why.id}`, from: why.id, to: k, kind: 'explains', sourceIds: [...why.grounds] });
    }
    // Jones posits remain attributed conjectures; only overt receipts are their grounds.
    const latest = new Map<string, NonNullable<typeof p.posits>[number]>();
    for (const x of p.posits ?? []) latest.set(x.aboutId, x);
    for (const x of latest.values()) graph.nodes[x.id] = { id: x.id, rigidity: 30, domain: 'interpretation', label: x.state, holderId: p.id, parentIds: [x.aboutId], features: [], sourceTick: episodes.get(x.episodeId)?.tick ?? 0, sourceIds: [...x.grounds], status: 'conjecture', values: { aboutId: x.aboutId } };
  }
  for (const g of w.practices) graph.nodes[g.id] = { id: g.id, rigidity: 60, domain: 'practice', label: g.criterion === 'repetition' ? 'a form kept for repeating together' : 'a learned way of coordinating work', parentIds: [...g.parentIds], features: [g.referent], sourceTick: episodes.get(g.usages[0] ?? '')?.tick ?? 0, sourceIds: [...g.usages], status: 'observed', values: { criterion: g.criterion, successes: g.successes } };
  // Actual missing-reason transmission, not an invented earthquake or cohort schism.
  for (const p of w.people) for (const s of p.stories) {
    if (s.kind !== 'received' || s.explanationHeld) continue;
    const source = storyIndex.get(s.fromId);
    const e = episodes.get(s.episodeId), parent = s.parentIds.map(id => source?.get(id)).filter((x): x is NonNullable<typeof x> => !!x).sort((a, b) => (people.get(s.fromId)?.stories.indexOf(a) ?? 0) - (people.get(s.fromId)?.stories.indexOf(b) ?? 0))[0];
    if (!e || !parent?.explanationHeld) continue;
    const id = `divergence:${e.gameId}`; if (divergenceIds.has(id)) continue;
    const receivedAt = s.parentIds.map(x => episodes.get(x)).find(Boolean);
    if (!receivedAt) continue;
    const explanations = w.people.flatMap(h => (h.etiologies ?? []).filter(x => x.practiceId === e.gameId).map(x => ({ personId: h.id, heldExplanation: x.id, sourceIds: [...x.grounds], isTraditionalist: true })));
    if (!explanations.length) continue;
    divergenceIds.add(id);
    graph.divergences.push({ id, kind: 'reason-not-transmitted', practiceId: e.gameId, ancestralConstraintId: e.referent,
      originalReason: e.response === 'repeat' ? 'The changed form was retained for repetition, not a material yield.' : 'The original contact coordinated a material attempt.', relaxedAtTick: receivedAt.tick,
      currentCustom: e.gameId, sourceIds: [parent.id, s.id, e.id, receivedAt.id], conflictingMemories: [{ personId: s.fromId, heldExplanation: parent.id, sourceIds: [parent.id, e.id], isTraditionalist: false }, ...explanations] });
  }
  for (const edge of graph.edges) {
    const rival = graph.edges.find(x => x.personId !== edge.personId && x.conceptId === edge.conceptId && graph.nodes[x.folkEtiology]?.values['causeId'] !== graph.nodes[edge.folkEtiology]?.values['causeId']);
    if (rival) graph.relations.push({ id: `rival:${edge.id}`, from: edge.folkEtiology, to: rival.folkEtiology, kind: 'disagrees-with', sourceIds: [...edge.sourceIds, ...rival.sourceIds] });
  }
  return graph;
}

export function ontologyFaults(graph: SemanticOntologyGraph): string[] {
  const faults: string[] = [];
  for (const e of graph.edges) for (const id of [e.personId, e.conceptId, e.embodiedRoot, e.calibration, e.adultVerification, e.folkEtiology]) if (!graph.nodes[id]) faults.push(`${e.id}: missing ${id}`);
  for (const r of graph.relations) if (!graph.nodes[r.from] || !graph.nodes[r.to]) faults.push(`${r.id}: orphan relation`);
  return faults;
}