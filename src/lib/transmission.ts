// Mutations change typed slots. No free-text rewrite or manufactured historical event.
import type { AmnesiacState, CharacterCard } from './amnesiac';
import { hash } from './library';
import { driftUnits } from './lexicon-coinage';
import { capacitiesOf } from './niche';
import { CULTURAL_STEPS, RESIDENTS_PER_CULTURAL_STEP, MAX_POSITIONS, MAX_VARIANTS_PER_FAMILY, ADOPTION_THRESHOLD, adoptedReplicators, ensureKnowledge, selectionPressure, unit, type CulturalReplicator, type CulturalPosition, type RitualReplicator, type ReproductionMode } from './replicators';
import { activeInfluences, applyTriad, type ActiveInfluence } from './triads';
import { lifeOf } from './livelihood';
import { culturalAlignment } from './cultural-effects';
import { customAccount } from './superstition';
import { composeOral, driftOral, habitFromOral, realizeOral, type OralReceipt } from './oral-atoms';
import { chronicleYear } from './amnesiac';
import { kinAge } from './kinship';
import { ledgerOf, livingWitnessOf } from './events';
import { acquireMnemonics, choralReinforcement, mnemonicProtection, type PerformanceContext, type PerformanceKind } from './oral-mnemonics';
import { planOralPerformance } from './oral-performance';
import { WORK_METHODS } from './work-method';
import { doctrineRetention, hardenEtiologies, speciateTrade } from './cultural-speciation';
import { schemaWeights, SCHEMA_KINDS } from './schemas';

export function mutationPressure(n: CulturalReplicator, listener: CharacterCard) {
  const oral = n.domain === 'etiology' ? n.payload.oral : undefined;
  const rehearsals = listener.oralReceipts?.find(r => r.nodeId === n.id)?.reinforcement?.repetitions ?? 0;
  // Meaning still drifts. A mnemonic shell reduces copying failures, not uncertainty.
  return unit((1 - n.fidelity) * (0.2 + n.salience * 0.8) * (1 + Math.max(0, capacitiesOf(listener).plasticity) / 8) * (oral ? 1 - mnemonicProtection(oral, rehearsals) * 0.65 : 1));
}
/** Per-copy fidelity retention by reproduction technology; only discursive domains carry a medium. */
export const MEDIUM_DECAY: Record<ReproductionMode, number> = { oral: 0.92, scribal: 0.98, xylograph: 0.995, movable_type: 0.999 };
export const MEDIUM_DIFFUSION: Record<ReproductionMode, number> = { oral: 1, scribal: 0.6, xylograph: 2, movable_type: 4.5 };
const DISCURSIVE = new Set(['precedent', 'etiology', 'lexicon']);
export function copyFidelity(n: CulturalReplicator, s?: AmnesiacState): number { return n.domain === 'doctrine' ? doctrineRetention(s, n) : DISCURSIVE.has(n.domain) && n.medium ? MEDIUM_DECAY[n.medium.mode] : 0.97; }
export function mediumDiffusion(n: CulturalReplicator): number { return DISCURSIVE.has(n.domain) && n.medium ? MEDIUM_DIFFUSION[n.medium.mode] : 1; }
export function mutateReplicator(n: CulturalReplicator, listener: CharacterCard, tick: number, s: AmnesiacState): CulturalReplicator {
  const h = hash(`${n.id}:${listener.id}:${tick}`); const common = { ...n, id: `rep-${h.toString(36)}-${tick}-${listener.id}`, parentIds: [n.id], contributorId: listener.id, fromId: n.contributorId, communityId: listener.communityId ?? n.communityId, tick, generation: n.generation + 1, fidelity: unit(n.fidelity * copyFidelity(n, s)), extinctAt: undefined };
  switch (n.domain) {
    case 'counterform': return { ...common, domain: 'counterform', payload: { ...n.payload, tensionRelease: unit(n.payload.tensionRelease + (h % 2 ? 0.05 : -0.05)), prestigeDrag: unit(n.payload.prestigeDrag * 0.9) } };
    case 'apparatus': return { ...common, domain: 'apparatus', payload: { ...n.payload, efficacy: unit(n.payload.efficacy + (h % 2 ? 0.05 : -0.05)), maintenance: Math.max(1, Math.min(3, n.payload.maintenance + (h % 2 ? 1 : -1))), attentionShift: { ...n.payload.attentionShift, [n.payload.medium]: unit((n.payload.attentionShift[n.payload.medium] ?? 0) + 0.05) }, worldTransform: { ...n.payload.worldTransform } } };
    case 'lexicon': { const coined = n.payload.channel ? driftUnits(s, n.payload.channel, n.payload.phonemes, h) : undefined; if (coined) return { ...common, domain: 'lexicon', payload: { ...n.payload, phonemes: coined, drift: n.payload.drift + 1 } };
      const phonemes = [...n.payload.phonemes]; const vowels = phonemes.map((p, i) => /[aeiou]/.test(p) ? i : -1).filter(i => i >= 0); const i = vowels[h % Math.max(1, vowels.length)]; if (i !== undefined) { const vowel = phonemes[i] ?? 'a'; phonemes[i] = ({ a: 'e', e: 'i', i: 'a', o: 'u', u: 'o' } as Record<string, string>)[vowel] ?? vowel; } else if (phonemes.length > 2) phonemes.splice(1, 1); return { ...common, domain: 'lexicon', payload: { ...n.payload, phonemes, drift: n.payload.drift + 1 } }; }
    case 'technique': {
      // Vertical speciation: under real local pressure (or an adopted doctrine/style) the trade itself buds a child.
      const child = (h >>> 3) % 3 === 0 ? speciateTrade(s, listener, n.payload.trade, h) : undefined;
      if (child) return { ...common, domain: 'technique', payload: { ...n.payload, trade: child, methodIndex: Math.max(0, WORK_METHODS.findIndex(m => m.matches.test(child))), steps: ['inspect', 'prepare', 'work', 'test'], shortcut: 0 } };
      const removable = n.payload.steps.filter(step => step === 'inspect' || step === 'test'); const step = removable[h % Math.max(1, removable.length)]; return { ...common, domain: 'technique', payload: { ...n.payload, steps: step ? n.payload.steps.filter(s => s !== step) : ['inspect', 'prepare', 'work', 'test'], shortcut: step ? n.payload.shortcut + 1 : 0 } }; }
    case 'precedent': { const scopes = ['parties', 'households', 'settlement', 'strangers'] as const; return { ...common, domain: 'precedent', payload: { ...n.payload, scope: scopes[Math.min(3, scopes.indexOf(n.payload.scope) + 1)] ?? 'strangers', force: 'obligation' } }; }
    case 'etiology': { if (n.payload.oral) return { ...common, domain: 'etiology', payload: { ...n.payload, oral: driftOral(n.payload.oral, n.id, n.payload.eventId), operator: 'omission', cause: 'unknown' } };
      const e = s.world?.events?.find(e => e.id === n.payload.eventId);
      // Real gate, not a bare round-robin: while the event still has a living witness, the story can
      // still be corrected, so only its detail erodes (omission); only once no living witness remains
      // does it genuinely leave direct memory and become free to harden into a fuller distortion.
      const hasLivingWitness = e ? livingWitnessOf(e, s) !== undefined : false;
      // Separate from the gate above: a retelling can still name a witness who is no longer alive —
      // that is what 'importation' means here. Using the living-only check for both the gate and the
      // name would make 'importation' + anchorPersonId mutually exclusive by construction (it is only
      // ever reachable once there's no living witness), so this looks up any witness still present as
      // a character record, dead or alive.
      const namedWitness = e?.witnesses?.find(id => s.characters.some(c => c.id === id));
      const operators: readonly ('omission' | 'conventionalization' | 'rationalization' | 'importation')[] = hasLivingWitness ? ['omission'] : ['conventionalization', 'rationalization', 'importation'];
      const operator = operators[h % operators.length] ?? 'omission';
      return { ...common, domain: 'etiology', payload: { ...n.payload, operator, cause: operator === 'omission' ? 'unknown' : operator === 'conventionalization' ? 'warning' : operator === 'rationalization' ? 'conduct' : 'ancestral', ...(operator === 'importation' && namedWitness ? { anchorPersonId: namedWitness } : {}) } }; }
    case 'ritual': {
      const g = s.world?.communities.find(g => g.id === n.payload.communityId), custom = g?.customs[n.payload.customIndex]?.atomic;
      // Real signal already used elsewhere for this exact choice (concresce() at line ~87 below): a
      // ritual actually bound to a technique replicator is evidence it's craft-practiced; absent that,
      // 'household' is the honest default rather than a coin flip standing in for missing evidence.
      const craftBound = n.payload.binding?.domain === 'technique';
      if (custom) {
        const account = customAccount(custom, g?.atomic?.history);
        return { ...common, domain: 'ritual', payload: { ...n.payload, frequency: account.type === 'oscillating' ? 'season' : account.stage === 'folk religion' || account.stage === 'theology' ? 'daily' : 'occasion', participation: account.stage === 'folk religion' || account.stage === 'theology' ? 'neighbours' : craftBound ? 'craft' : 'household' } };
      }
      const frequencies = ['occasion', 'season', 'daily'] as const; return { ...common, domain: 'ritual', payload: { ...n.payload, frequency: frequencies[(frequencies.indexOf(n.payload.frequency) + 1) % 3] ?? 'occasion', participation: craftBound ? 'craft' : 'household' } };
    }
    case 'architecture': {
      // Foreign contact: a form carried into another settlement crosses with local ways rather than copying.
      if (listener.communityId && listener.communityId !== n.communityId && !n.payload.hybridOf) return { ...common, domain: 'architecture', payload: { ...n.payload, adaptation: 'hybrid', hybridOf: n.communityId } };
      // Same-community retelling: reuse the real building/community state architecture-styles.ts
      // already derives from, rather than a coin flip. A community under real strain (same resentment
      // threshold Constable's own eligibility uses) cuts corners on finishing; otherwise retellings
      // settle toward steady salvage/reuse. `communal` tracks whether the actual building is a
      // shared-use kind, not an unconditional toggle with nothing behind it.
      const b = s.world?.buildings?.find(b => b.id === n.payload.buildingId);
      const g = s.world?.communities.find(g => g.id === (b?.communityId ?? n.communityId));
      const strained = (g?.resentment ?? 0) >= 4;
      return { ...common, domain: 'architecture', payload: { ...n.payload, adaptation: strained ? 'omit-finish' : 'reuse-stock', communal: b ? b.kind === 'hall' : n.payload.communal } };
    }
    case 'style': return { ...common, domain: 'style', payload: { ...n.payload, elaboration: unit(n.payload.elaboration + (h % 2 ? 0.08 : -0.08)) } };
    case 'doctrine': {
      const g = s.world?.communities.find(g => g.id === listener.communityId);
      const w = g ? schemaWeights(s, g) : undefined; const local = w ? [...SCHEMA_KINDS].sort((a, b) => w[b] - w[a] || a.localeCompare(b))[0] : undefined;
      return { ...common, domain: 'doctrine', payload: { ...n.payload, confidence: unit(n.payload.confidence + (h % 2 ? 0.05 : -0.05)), warrant: local && h % 4 === 0 ? local : n.payload.warrant } };
    }
  }
}
/** Concrescence binds an existing observance to a held process under actual strain.
 * Both sources survive as graph edges; no claim becomes a historical occurrence. */
export function concresce(s: AmnesiacState, listener: CharacterCard, a: CulturalReplicator, b: CulturalReplicator, tick: number): RitualReplicator | undefined {
  const ritual = a.domain === 'ritual' ? a : b.domain === 'ritual' ? b : undefined;
  const other = a.domain === 'ritual' ? b : a;
  if (!ritual || !['technique', 'etiology', 'precedent'].includes(other.domain) || ritual.payload.binding || a.id === b.id || listener.diedAt !== undefined) return undefined;
  if (!s.world?.knowledge?.nodes.some(n => n.id === a.id) || !s.world.knowledge.nodes.some(n => n.id === b.id)) return undefined;
  if ([a, b].some(n => (listener.cultural?.positions[n.id]?.adoption ?? 0) <= ADOPTION_THRESHOLD)) return undefined;
  const l = lifeOf(listener);
  if (l.food > 2 && l.morale > 2 && !Object.values(listener.bonds ?? {}).some(v => v <= -2)) return undefined;
  if (other.domain !== 'technique' && other.domain !== 'etiology' && other.domain !== 'precedent') return undefined;
  const parents = [a.id, b.id].sort(); const id = `rep-braid-${hash(`${listener.id}:${parents.join(':')}`).toString(36)}`;
  if (s.world.knowledge.nodes.some(n => n.id === id) || s.world.knowledge.nodes.filter(n => n.familyId === ritual.familyId).length >= MAX_VARIANTS_PER_FAMILY) return undefined;
  return { ...ritual, id, parentIds: parents, contributorId: listener.id, fromId: ritual.contributorId, communityId: listener.communityId ?? ritual.communityId, tick, generation: Math.max(a.generation, b.generation) + 1, extinctAt: undefined, fidelity: unit(Math.min(a.fidelity, b.fidelity) * 0.95), salience: unit(Math.max(a.salience, b.salience) + 0.1), payload: { ...ritual.payload, participation: other.domain === 'technique' ? 'craft' : ritual.payload.participation, frequency: 'season', binding: { domain: other.domain, nodeId: other.id } } };
}
export function transmit(s: AmnesiacState, source: CharacterCard, listener: CharacterCard, node: CulturalReplicator, influence: ActiveInfluence, tick: number, performance?: PerformanceContext): AmnesiacState {
  const graph = s.world?.knowledge;
  if (performance && (performance.tick !== tick || performance.audienceCount !== performance.audienceIds.length || new Set(performance.audienceIds).size !== performance.audienceCount || !performance.audienceIds.includes(listener.id) || !performance.singerIds.includes(source.id) || performance.participationRate !== performance.singerIds.length / performance.audienceCount || performance.audienceIds.some(id => { const c = s.characters.find(p => p.id === id); return !c || c.diedAt !== undefined || c.communityId !== source.communityId || (c.kin?.bornYear !== undefined && c.kin.bornYear > chronicleYear(tick)); }))) return s;
  if (!s.world || !graph || source.id === listener.id || source.diedAt !== undefined || listener.diedAt !== undefined || tick < node.tick || (source.kin?.bornYear !== undefined && source.kin.bornYear > chronicleYear(tick)) || (listener.kin?.bornYear !== undefined && listener.kin.bornYear > chronicleYear(tick)) || (source.cultural?.positions[node.id]?.adoption ?? 0) <= ADOPTION_THRESHOLD) return s;
  if (listener.oralReceipts?.some(r => r.tick === tick && r.fromId === source.id && (r.nodeId === node.id || (node.domain === 'etiology' && r.eventId === node.payload.eventId)))) return s;
  const pressure = mutationPressure(node, listener); const h = hash(`${node.id}:${source.id}:${listener.id}:${tick}:copy`);
  const family = graph.nodes.filter(n => n.familyId === node.familyId);
  // A chorus corrects immediate copy slips; descent/meaning drift occurs between tellings.
  let candidate = !performance && h % 1000 < pressure * 1000 && family.length < MAX_VARIANTS_PER_FAMILY && influence.strength > 0 ? mutateReplicator(node, listener, tick, s) : node;
  // A legacy account first becomes oral during this real encounter, never on load.
  if (node.domain === 'etiology' && !node.payload.oral && influence.strength > 0 && family.length < MAX_VARIANTS_PER_FAMILY) {
    const event = ledgerOf(s).find(e => e.id === node.payload.eventId);
    const community = s.world.communities.find(g => g.id === event?.settlementId);
    const oral = event && community ? composeOral(event, community) : undefined;
    if (oral) candidate = mutateReplicator({ ...node, payload: { ...node.payload, oral } }, listener, tick, s);
  }
  const old = listener.cultural?.positions[candidate.id] ?? { attention: 0, adoption: 0, rejection: 0, tick };
  const fitness = selectionPressure(s, listener, candidate).fitness;
  const opposition = influence.strength < 0;
  const reinforcement = performance ? choralReinforcement(performance) : 0;
  const gain = unit((0.12 + fitness * 0.2 + candidate.salience * 0.12) * (0.5 + Math.abs(influence.strength) + influence.prestige * 0.2) * (1 + reinforcement * 0.5) * mediumDiffusion(candidate));
  const position: CulturalPosition = { attention: unit(old.attention + gain), adoption: opposition ? unit(old.adoption - gain) : unit(old.adoption + gain), rejection: opposition ? unit(old.rejection + gain) : unit(old.rejection * 0.9), fromId: source.id, tick };
  const positions = { ...(listener.cultural?.positions ?? {}) };
  // Variants of one referent compete rather than piling up as unrelated beliefs.
  for (const rival of family) if (rival.id !== candidate.id && positions[rival.id]) { const p = positions[rival.id]; if (p) positions[rival.id] = { ...p, adoption: unit(p.adoption - gain * 0.4), rejection: unit(p.rejection + gain * 0.2) }; }
  positions[candidate.id] = position;
  const kept = Object.entries(positions).sort((a, b) => b[1].adoption + b[1].attention * 0.3 - a[1].adoption - a[1].attention * 0.3 || a[0].localeCompare(b[0])).slice(0, MAX_POSITIONS);
  const nodes = candidate.id === node.id || graph.nodes.some(n => n.id === candidate.id) ? graph.nodes : [...graph.nodes, candidate];
  const oral = candidate.domain === 'etiology' ? candidate.payload.oral : undefined;
  const age = listener.kin?.bornYear === undefined ? -1 : chronicleYear(tick) - listener.kin.bornYear;
  const accepted = !opposition && position.adoption > ADOPTION_THRESHOLD;
  const receipt: OralReceipt | undefined = oral && candidate.domain === 'etiology' ? { id: `oral:${listener.id}:${source.id}:${candidate.id}:${tick}`, nodeId: candidate.id, eventId: candidate.payload.eventId, fromId: source.id, tick, year: chronicleYear(tick), age, words: realizeOral(oral), geometry: oral, response: accepted ? oral.response : [], accepted, ...(performance ? { performance, reinforcement: { repetitions: 1, lastTick: tick, strength: reinforcement } } : {}), ...(accepted && age >= 4 && age <= 13 ? { habit: habitFromOral(oral) } : {}) } : undefined;
  // Preserve first encounters and childhood consequences; repeats cannot rewrite them.
  const prior = listener.oralReceipts?.find(r => r.nodeId === receipt?.nodeId && r.fromId === receipt?.fromId && r.accepted === receipt?.accepted);
  const receipts = prior && performance && prior.reinforcement?.lastTick !== tick ? listener.oralReceipts?.map(r => r.id === prior.id ? { ...r, reinforcement: { repetitions: Math.min(255, (r.reinforcement?.repetitions ?? 0) + 1), lastTick: tick, strength: unit(Math.max(r.reinforcement?.strength ?? 0, reinforcement)) } } : r) : receipt && !prior ? [...(listener.oralReceipts ?? []), receipt].slice(0, 32) : listener.oralReceipts;
  const nextListener = { ...listener, ...(receipts ? { oralReceipts: receipts } : {}), cultural: { ...listener.cultural, positions: Object.fromEntries(kept) } };
  const socialChange = (opposition ? -gain * candidate.salience * 0.6 : influence.channels.includes('craft') || influence.channels.includes('kin') ? gain * 0.1 : 0) + culturalAlignment({ ...s, world: { ...s.world, knowledge: { ...graph, nodes } } }, nextListener, source) * gain * 0.6;
  const bond = Math.max(-5, Math.min(5, Math.round(((listener.bonds?.[source.id] ?? 0) + socialChange) * 100) / 100)) || 0;
  return { ...s, world: { ...s.world, knowledge: { ...graph, nodes } }, characters: s.characters.map(c => c.id === listener.id ? { ...nextListener, bonds: { ...c.bonds, [source.id]: bond } } : c) };
}
/** Execute a fresh grounded gathering. A frozen chorus cannot recruit listeners mid-song. */
export function performOral(input: AmnesiacState, sourceId: string, nodeId: string, kind: PerformanceKind): AmnesiacState {
  const source = input.characters.find(c => c.id === sourceId), node = input.world?.knowledge?.nodes.find(n => n.id === nodeId);
  if (!source || node?.domain !== 'etiology') return input;
  const planned = planOralPerformance(input, source, node, kind);
  if (!planned || planned.context.audienceIds.some(id => input.characters.find(c => c.id === id)?.oralReceipts?.some(r => r.performance?.id === planned.context.id || (r.nodeId === nodeId && r.reinforcement?.lastTick === planned.context.tick)))) return input;
  const graph = input.world?.knowledge;
  if (!input.world || !graph || !node.payload.oral) return input;
  const family = graph.nodes.filter(n => n.familyId === node.familyId);
  let candidate = node;
  if (!node.payload.oral.mnemonic && family.length < MAX_VARIANTS_PER_FAMILY) {
    const g = node.payload.oral;
    // The same edge clauses are repeated in a call/response pulse; no event saying is authored.
    const performed = realizeOral({ ...g, cadence: 'echo', form: 'couplet' });
    candidate = { ...node, id: `rep-shell:${node.id}:${kind}`, parentIds: [node.id], contributorId: source.id, fromId: source.id, generation: node.generation + 1, tick: planned.context.tick, payload: { ...node.payload, oral: { ...g, cadence: 'echo', form: 'couplet', mnemonic: acquireMnemonics(performed, planned.context), links: [{ parentNodeId: node.id, operator: 'descends_from', sourceId: node.payload.eventId }] } } };
    const existing = graph.nodes.find(n => n.id === candidate.id);
    if (existing?.domain === 'etiology') candidate = existing;
  }
  let s: AmnesiacState = { ...input, world: { ...input.world, knowledge: { ...graph, nodes: graph.nodes.some(n => n.id === candidate.id) ? graph.nodes : [...graph.nodes, candidate] } }, characters: input.characters.map(c => {
    if (!planned.context.singerIds.includes(c.id)) return c;
    const positions = { ...c.cultural?.positions, [candidate.id]: { attention: candidate.salience, adoption: c.cultural?.positions[node.id]?.adoption ?? 0.8, rejection: 0, tick: planned.context.tick } };
    const kept = Object.entries(positions).sort((a, b) => Number(b[0] === candidate.id) - Number(a[0] === candidate.id) || b[1].adoption - a[1].adoption).slice(0, MAX_POSITIONS);
    return { ...c, cultural: { ...c.cultural, positions: Object.fromEntries(kept) } };
  }) };
  for (const id of planned.context.audienceIds) {
    const listener = s.characters.find(c => c.id === id);
    // Every singer hears another actual singer; a sole nursery giver hears no fictitious chorus.
    const giverId = planned.context.singerIds.find(singer => singer !== id);
    const giver = s.characters.find(c => c.id === giverId);
    if (!listener || !giver) continue;
    s = transmit(s, giver, listener, candidate, { sourceId: giver.id, strength: kind === 'nursery' ? 0.75 : 0.5, prestige: 0, envy: 0, notoriety: 0, channels: [kind === 'nursery' ? 'kin' : kind === 'work' ? 'craft' : 'neighbour'] }, planned.context.tick, planned.context);
  }
  return s;
}
export function growTransmission(input: AmnesiacState): AmnesiacState {
  const world = input.world; if (!world || world.ticks % CULTURAL_STEPS !== 0 || world.knowledge?.lastTick === world.ticks) return input;
  let s = ensureKnowledge(input); const tick = world.ticks;
  // One bounded gathering per cultural cadence, rotating communities, nursery first.
  const community = s.world?.communities[Math.floor(tick / CULTURAL_STEPS) % Math.max(1, s.world.communities.length)];
  if (community) {
    const priorities: PerformanceKind[] = ['nursery', 'nursery', 'work', 'nursery', 'mourning', 'nursery', 'work', 'nursery', 'festival', 'work', 'mourning', 'nursery'];
    const first = priorities[Math.floor(tick / CULTURAL_STEPS) % priorities.length] ?? 'nursery';
    gathering: for (const kind of [first, ...(['nursery', 'work', 'mourning', 'festival'] as const).filter(k => k !== first)]) {
      for (const source of s.characters.filter(c => c.communityId === community.id && c.diedAt === undefined)) {
        for (const n of adoptedReplicators(s, source)) if (n.domain === 'etiology' && n.payload.oral && planOralPerformance(s, source, n, kind)) {
          s = performOral(s, source.id, n.id, kind); break gathering;
        }
      }
    }
  }
  const alive = s.characters.filter(c => c.diedAt === undefined && c.communityId);
  const start = Math.floor(tick / CULTURAL_STEPS) * RESIDENTS_PER_CULTURAL_STEP;
  for (let i = 0; i < Math.min(RESIDENTS_PER_CULTURAL_STEP, alive.length); i++) {
    const chosen = alive[(start + i) % alive.length]; if (!chosen) continue;
    const listener = s.characters.find(c => c.id === chosen.id); if (!listener) continue;
    const influences = activeInfluences(s, listener); if (!influences.length) continue;
    const channel = ['kin', 'craft', 'trade', 'bond', 'neighbour'][Math.floor(tick / CULTURAL_STEPS) % 5];
    const focused = influences.filter(e => e.channels.some(c => c === channel));
    const edges = focused.length ? focused : influences;
    const influence = edges[(hash(`${listener.id}:${tick}:edge`) >>> 0) % edges.length]; if (!influence) continue;
    const source = s.characters.find(c => c.id === influence.sourceId); if (!source) continue;
    const adopted = adoptedReplicators(s, source);
    // Household telling gets an actual chance during childhood; no receipt is preassigned.
    const oral = adopted.filter(n => n.domain === 'etiology' && n.payload.oral);
    const pool = listener.kin?.bornYear !== undefined && kinAge(listener, s) <= 13 && oral.length ? oral : adopted; const total = pool.reduce((v, n) => v + 0.05 + n.salience, 0);
    let draw = (hash(`${source.id}:${tick}:salience`) % 1000) / 1000 * total;
    const node = pool.find(n => { draw -= 0.05 + n.salience; return draw <= 0; });
    if (node) s = transmit(s, source, listener, node, influence, tick);
    const updated = s.characters.find(c => c.id === listener.id);
    if (updated) {
      const held = adoptedReplicators(s, updated);
      const ritual = held.find(n => n.domain === 'ritual' && !n.payload.binding);
      const companion = held.find(n => n.domain === 'technique' && n.payload.trade === updated.entries.filter(e => e.field === 'Occupation').at(-1)?.value.toLowerCase()) ?? held.find(n => n.domain === 'etiology' || n.domain === 'precedent');
      const braid = ritual && companion ? concresce(s, updated, ritual, companion, tick) : undefined;
      if (braid && s.world?.knowledge) {
        const positions = { ...updated.cultural?.positions, [braid.id]: { attention: braid.salience, adoption: 0.6, rejection: 0, tick } };
        const kept = Object.entries(positions).sort((a, b) => b[1].adoption + b[1].attention * 0.3 - a[1].adoption - a[1].attention * 0.3).slice(0, MAX_POSITIONS);
        s = { ...s, world: { ...s.world, knowledge: { ...s.world.knowledge, nodes: [...s.world.knowledge.nodes, braid] } }, characters: s.characters.map(c => c.id === updated.id ? { ...c, cultural: { ...c.cultural, positions: Object.fromEntries(kept) } } : c) };
      }
    }
    const third = activeInfluences(s, source).find(e => e.sourceId !== listener.id && e.channels.includes('bond'));
    if (third) s = applyTriad(s, listener.id, source.id, third.sourceId);
  }
  if (!s.world?.knowledge) return s;
  s = hardenEtiologies(s);
  if (!s.world?.knowledge) return s;
  const holders = new Set(s.characters.filter(c => c.diedAt === undefined).flatMap(c => Object.entries(c.cultural?.positions ?? {}).filter(([, p]) => p.adoption > ADOPTION_THRESHOLD).map(([id]) => id)));
  // Extinct nodes stay as ancestry, but stop circulating. Their descendants can remain alive.
  const nodes = s.world.knowledge.nodes.map(n => holders.has(n.id) ? n.extinctAt === undefined ? n : { ...n, extinctAt: undefined } : n.extinctAt !== undefined ? n : { ...n, extinctAt: tick });
  return { ...s, world: { ...s.world, knowledge: { ...s.world.knowledge, nodes, lastTick: tick } } };
}