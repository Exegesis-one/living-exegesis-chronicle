// Mutations change typed slots. No free-text rewrite or manufactured historical event.
import type { AmnesiacState, CharacterCard } from './amnesiac';
import { hash } from './library';
import { capacitiesOf } from './niche';
import { CULTURAL_STEPS, RESIDENTS_PER_CULTURAL_STEP, MAX_POSITIONS, MAX_VARIANTS_PER_FAMILY, ADOPTION_THRESHOLD, adoptedReplicators, ensureKnowledge, selectionPressure, unit, type CulturalReplicator, type CulturalPosition, type RitualReplicator } from './replicators';
import { activeInfluences, applyTriad, type ActiveInfluence } from './triads';
import { lifeOf } from './livelihood';
import { culturalAlignment } from './cultural-effects';
import { customAccount } from './superstition';
import { composeOral, driftOral, habitFromOral, realizeOral, type OralReceipt } from './oral-atoms';
import { chronicleYear } from './amnesiac';
import { kinAge } from './kinship';
import { ledgerOf } from './events';

export function mutationPressure(n: CulturalReplicator, listener: CharacterCard) { return unit((1 - n.fidelity) * (0.2 + n.salience * 0.8) * (1 + Math.max(0, capacitiesOf(listener).plasticity) / 8)); }
export function mutateReplicator(n: CulturalReplicator, listener: CharacterCard, tick: number, s: AmnesiacState): CulturalReplicator {
  const h = hash(`${n.id}:${listener.id}:${tick}`); const common = { ...n, id: `rep-${h.toString(36)}-${tick}-${listener.id}`, parentIds: [n.id], contributorId: listener.id, fromId: n.contributorId, communityId: listener.communityId ?? n.communityId, tick, generation: n.generation + 1, fidelity: unit(n.fidelity * 0.97), extinctAt: undefined };
  switch (n.domain) {
    case 'counterform': return { ...common, domain: 'counterform', payload: { ...n.payload, tensionRelease: unit(n.payload.tensionRelease + (h % 2 ? 0.05 : -0.05)), prestigeDrag: unit(n.payload.prestigeDrag * 0.9) } };
    case 'apparatus': return { ...common, domain: 'apparatus', payload: { ...n.payload, efficacy: unit(n.payload.efficacy + (h % 2 ? 0.05 : -0.05)), maintenance: Math.max(1, Math.min(3, n.payload.maintenance + (h % 2 ? 1 : -1))), attentionShift: { ...n.payload.attentionShift, [n.payload.medium]: unit((n.payload.attentionShift[n.payload.medium] ?? 0) + 0.05) }, worldTransform: { ...n.payload.worldTransform } } };
    case 'lexicon': { const phonemes = [...n.payload.phonemes]; const vowels = phonemes.map((p, i) => /[aeiou]/.test(p) ? i : -1).filter(i => i >= 0); const i = vowels[h % Math.max(1, vowels.length)]; if (i !== undefined) { const vowel = phonemes[i] ?? 'a'; phonemes[i] = ({ a: 'e', e: 'i', i: 'a', o: 'u', u: 'o' } as Record<string, string>)[vowel] ?? vowel; } else if (phonemes.length > 2) phonemes.splice(1, 1); return { ...common, domain: 'lexicon', payload: { ...n.payload, phonemes, drift: n.payload.drift + 1 } }; }
    case 'technique': { const removable = n.payload.steps.filter(step => step === 'inspect' || step === 'test'); const step = removable[h % Math.max(1, removable.length)]; return { ...common, domain: 'technique', payload: { ...n.payload, steps: step ? n.payload.steps.filter(s => s !== step) : ['inspect', 'prepare', 'work', 'test'], shortcut: step ? n.payload.shortcut + 1 : 0 } }; }
    case 'precedent': { const scopes = ['parties', 'households', 'settlement', 'strangers'] as const; return { ...common, domain: 'precedent', payload: { ...n.payload, scope: scopes[Math.min(3, scopes.indexOf(n.payload.scope) + 1)] ?? 'strangers', force: 'obligation' } }; }
    case 'etiology': { if (n.payload.oral) return { ...common, domain: 'etiology', payload: { ...n.payload, oral: driftOral(n.payload.oral, n.id, n.payload.eventId), operator: 'omission', cause: 'unknown' } }; const operators = ['omission', 'conventionalization', 'rationalization', 'importation'] as const; const operator = operators[h % 4] ?? 'omission'; const e = s.world?.events?.find(e => e.id === n.payload.eventId); const anchor = e?.witnesses?.find(id => s.characters.some(c => c.id === id)); return { ...common, domain: 'etiology', payload: { ...n.payload, operator, cause: operator === 'omission' ? 'unknown' : operator === 'conventionalization' ? 'warning' : operator === 'rationalization' ? 'conduct' : 'ancestral', ...(operator === 'importation' && anchor ? { anchorPersonId: anchor } : {}) } }; }
    case 'ritual': {
      const g = s.world?.communities.find(g => g.id === n.payload.communityId), custom = g?.customs[n.payload.customIndex]?.atomic;
      if (custom) {
        const account = customAccount(custom, g?.atomic?.history);
        return { ...common, domain: 'ritual', payload: { ...n.payload, frequency: account.type === 'oscillating' ? 'season' : account.stage === 'folk religion' || account.stage === 'theology' ? 'daily' : 'occasion', participation: account.stage === 'folk religion' || account.stage === 'theology' ? 'neighbours' : h % 2 ? 'household' : 'craft' } };
      }
      const frequencies = ['occasion', 'season', 'daily'] as const; return { ...common, domain: 'ritual', payload: { ...n.payload, frequency: frequencies[(frequencies.indexOf(n.payload.frequency) + 1) % 3] ?? 'occasion', participation: h % 2 ? 'household' : 'craft' } };
    }
    case 'architecture': return { ...common, domain: 'architecture', payload: { ...n.payload, adaptation: h % 2 ? 'reuse-stock' : 'omit-finish', communal: !n.payload.communal } };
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
function sourceWith(node: CulturalReplicator, source: CharacterCard, tick: number): CharacterCard { return { ...source, cultural: { ...source.cultural, positions: { ...source.cultural?.positions, [node.id]: { attention: 0.8, adoption: 0.8, rejection: 0, tick } } } }; }
export function transmit(s: AmnesiacState, source: CharacterCard, listener: CharacterCard, node: CulturalReplicator, influence: ActiveInfluence, tick: number): AmnesiacState {
  const graph = s.world?.knowledge;
  if (!s.world || !graph || source.id === listener.id || source.diedAt !== undefined || listener.diedAt !== undefined || tick > s.world.ticks || tick < node.tick || (listener.kin?.bornYear !== undefined && listener.kin.bornYear > chronicleYear(tick)) || (source.cultural?.positions[node.id]?.adoption ?? 0) <= ADOPTION_THRESHOLD) return s;
  if (listener.oralReceipts?.some(r => r.tick === tick && r.fromId === source.id && r.nodeId === node.id)) return s;
  // Old accounts may acquire an oral interpretation now, never retroactive hearing.
  if (node.domain === 'etiology' && !node.payload.oral) {
    const event = ledgerOf(s).find(e => e.id === node.payload.eventId);
    const g = s.world.communities.find(g => g.id === event?.settlementId);
    const oral = event && g ? composeOral(event, g) : undefined;
    if (oral) {
      const converted = mutateReplicator({ ...node, payload: { ...node.payload, oral } }, listener, tick, s);
      return transmit({ ...s, world: { ...s.world, knowledge: { ...graph, nodes: [...graph.nodes, converted] } }, characters: s.characters.map(c => c.id === source.id ? { ...c, cultural: { ...c.cultural, positions: { ...c.cultural?.positions, [converted.id]: { attention: 0.8, adoption: 0.8, rejection: 0, tick } } } } : c) }, sourceWith(converted, source, tick), listener, converted, influence, tick);
    }
  }
  const pressure = mutationPressure(node, listener); const h = hash(`${node.id}:${source.id}:${listener.id}:${tick}:copy`);
  const family = graph.nodes.filter(n => n.familyId === node.familyId);
  const candidate = h % 1000 < pressure * 1000 && family.length < MAX_VARIANTS_PER_FAMILY && influence.strength > 0 ? mutateReplicator(node, listener, tick, s) : node;
  const old = listener.cultural?.positions[candidate.id] ?? { attention: 0, adoption: 0, rejection: 0, tick };
  const fitness = selectionPressure(s, listener, candidate).fitness;
  const opposition = influence.strength < 0;
  const gain = unit((0.12 + fitness * 0.2 + candidate.salience * 0.12) * (0.5 + Math.abs(influence.strength) + influence.prestige * 0.2));
  const position: CulturalPosition = { attention: unit(old.attention + gain), adoption: opposition ? unit(old.adoption - gain) : unit(old.adoption + gain), rejection: opposition ? unit(old.rejection + gain) : unit(old.rejection * 0.9), fromId: source.id, tick };
  const positions = { ...(listener.cultural?.positions ?? {}) };
  // Variants of one referent compete rather than piling up as unrelated beliefs.
  for (const rival of family) if (rival.id !== candidate.id && positions[rival.id]) { const p = positions[rival.id]; if (p) positions[rival.id] = { ...p, adoption: unit(p.adoption - gain * 0.4), rejection: unit(p.rejection + gain * 0.2) }; }
  positions[candidate.id] = position;
  const kept = Object.entries(positions).sort((a, b) => b[1].adoption + b[1].attention * 0.3 - a[1].adoption - a[1].attention * 0.3 || a[0].localeCompare(b[0])).slice(0, MAX_POSITIONS);
  const nodes = candidate.id === node.id || graph.nodes.some(n => n.id === candidate.id) ? graph.nodes : [...graph.nodes, candidate];
  const oral = candidate.domain === 'etiology' ? candidate.payload.oral : undefined;
  const age = kinAge(listener, s) - (chronicleYear(s.world.ticks) - chronicleYear(tick));
  const accepted = !opposition && position.adoption > ADOPTION_THRESHOLD;
  const receipt: OralReceipt | undefined = oral && candidate.domain === 'etiology' ? { id: `oral:${listener.id}:${source.id}:${candidate.id}:${tick}`, nodeId: candidate.id, eventId: candidate.payload.eventId, fromId: source.id, tick, year: chronicleYear(tick), age, words: realizeOral(oral), geometry: oral, response: accepted ? oral.response : [], accepted, ...(accepted && age >= 4 && age <= 13 ? { habit: habitFromOral(oral) } : {}) } : undefined;
  // Preserve first encounters and childhood consequences; repeats cannot rewrite them.
  const receipts = receipt && !(listener.oralReceipts ?? []).some(r => r.nodeId === receipt.nodeId && r.fromId === receipt.fromId && r.accepted === receipt.accepted) ? [...(listener.oralReceipts ?? []), receipt].slice(0, 32) : listener.oralReceipts;
  const nextListener = { ...listener, ...(receipts ? { oralReceipts: receipts } : {}), cultural: { ...listener.cultural, positions: Object.fromEntries(kept) } };
  const socialChange = (opposition ? -gain * candidate.salience * 0.6 : influence.channels.includes('craft') || influence.channels.includes('kin') ? gain * 0.1 : 0) + culturalAlignment({ ...s, world: { ...s.world, knowledge: { ...graph, nodes } } }, nextListener, source) * gain * 0.6;
  const bond = Math.max(-5, Math.min(5, Math.round(((listener.bonds?.[source.id] ?? 0) + socialChange) * 100) / 100)) || 0;
  return { ...s, world: { ...s.world, knowledge: { ...graph, nodes } }, characters: s.characters.map(c => c.id === listener.id ? { ...nextListener, bonds: { ...c.bonds, [source.id]: bond } } : c) };
}
export function growTransmission(input: AmnesiacState): AmnesiacState {
  const world = input.world; if (!world || world.ticks % CULTURAL_STEPS !== 0 || world.knowledge?.lastTick === world.ticks) return input;
  let s = ensureKnowledge(input); const tick = world.ticks;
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
    const pool = adoptedReplicators(s, source); const total = pool.reduce((v, n) => v + 0.05 + n.salience, 0);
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
  const holders = new Set(s.characters.filter(c => c.diedAt === undefined).flatMap(c => Object.entries(c.cultural?.positions ?? {}).filter(([, p]) => p.adoption > ADOPTION_THRESHOLD).map(([id]) => id)));
  // Extinct nodes stay as ancestry, but stop circulating. Their descendants can remain alive.
  const nodes = s.world.knowledge.nodes.map(n => holders.has(n.id) ? n.extinctAt === undefined ? n : { ...n, extinctAt: undefined } : n.extinctAt !== undefined ? n : { ...n, extinctAt: tick });
  return { ...s, world: { ...s.world, knowledge: { ...s.world.knowledge, nodes, lastTick: tick } } };
}