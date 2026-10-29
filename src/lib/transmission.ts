// Mutations change typed slots. No free-text rewrite or manufactured historical event.
import type { AmnesiacState, CharacterCard } from './amnesiac';
import { hash } from './library';
import { capacitiesOf } from './niche';
import { CULTURAL_STEPS, MAX_POSITIONS, MAX_VARIANTS_PER_FAMILY, ADOPTION_THRESHOLD, adoptedReplicators, ensureKnowledge, selectionPressure, unit, type CulturalReplicator, type CulturalPosition } from './replicators';
import { activeInfluences, applyTriad, type ActiveInfluence } from './triads';

export function mutationPressure(n: CulturalReplicator, listener: CharacterCard) { return unit((1 - n.fidelity) * (0.2 + n.salience * 0.8) * (1 + Math.max(0, capacitiesOf(listener).plasticity) / 8)); }
export function mutateReplicator(n: CulturalReplicator, listener: CharacterCard, tick: number, s: AmnesiacState): CulturalReplicator {
  const h = hash(`${n.id}:${listener.id}:${tick}`); const common = { ...n, id: `rep-${h.toString(36)}-${tick}-${listener.id}`, parentIds: [n.id], contributorId: listener.id, fromId: n.contributorId, communityId: listener.communityId ?? n.communityId, tick, generation: n.generation + 1, fidelity: unit(n.fidelity * 0.97), extinctAt: undefined };
  switch (n.domain) {
    case 'lexicon': { const phonemes = [...n.payload.phonemes]; const vowels = phonemes.map((p, i) => /[aeiou]/.test(p) ? i : -1).filter(i => i >= 0); const i = vowels[h % Math.max(1, vowels.length)]; if (i !== undefined) { const vowel = phonemes[i] ?? 'a'; phonemes[i] = ({ a: 'e', e: 'i', i: 'a', o: 'u', u: 'o' } as Record<string, string>)[vowel] ?? vowel; } else if (phonemes.length > 2) phonemes.splice(1, 1); return { ...common, domain: 'lexicon', payload: { ...n.payload, phonemes, drift: n.payload.drift + 1 } }; }
    case 'technique': { const removable = n.payload.steps.filter(step => step === 'inspect' || step === 'test'); const step = removable[h % Math.max(1, removable.length)]; return { ...common, domain: 'technique', payload: { ...n.payload, steps: step ? n.payload.steps.filter(s => s !== step) : ['inspect', 'prepare', 'work', 'test'], shortcut: step ? n.payload.shortcut + 1 : 0 } }; }
    case 'precedent': { const scopes = ['parties', 'households', 'settlement', 'strangers'] as const; return { ...common, domain: 'precedent', payload: { ...n.payload, scope: scopes[Math.min(3, scopes.indexOf(n.payload.scope) + 1)] ?? 'strangers', force: 'obligation' } }; }
    case 'etiology': { const operators = ['omission', 'conventionalization', 'rationalization', 'importation'] as const; const operator = operators[h % 4] ?? 'omission'; const e = s.world?.events?.find(e => e.id === n.payload.eventId); const anchor = e?.witnesses?.find(id => s.characters.some(c => c.id === id)); return { ...common, domain: 'etiology', payload: { ...n.payload, operator, cause: operator === 'omission' ? 'unknown' : operator === 'conventionalization' ? 'warning' : operator === 'rationalization' ? 'conduct' : 'ancestral', ...(operator === 'importation' && anchor ? { anchorPersonId: anchor } : {}) } }; }
    case 'ritual': { const frequencies = ['occasion', 'season', 'daily'] as const; return { ...common, domain: 'ritual', payload: { ...n.payload, frequency: frequencies[(frequencies.indexOf(n.payload.frequency) + 1) % 3] ?? 'occasion', participation: h % 2 ? 'household' : 'craft' } }; }
    case 'architecture': return { ...common, domain: 'architecture', payload: { ...n.payload, adaptation: h % 2 ? 'reuse-stock' : 'omit-finish', communal: !n.payload.communal } };
  }
}
export function transmit(s: AmnesiacState, source: CharacterCard, listener: CharacterCard, node: CulturalReplicator, influence: ActiveInfluence, tick: number): AmnesiacState {
  const graph = s.world?.knowledge;
  if (!s.world || !graph || source.diedAt !== undefined || listener.diedAt !== undefined || (source.cultural?.positions[node.id]?.adoption ?? 0) <= ADOPTION_THRESHOLD) return s;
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
  const socialChange = opposition ? -gain * candidate.salience * 0.3 : influence.channels.includes('craft') || influence.channels.includes('kin') ? gain * 0.1 : 0;
  return { ...s, world: { ...s.world, knowledge: { ...graph, nodes } }, characters: s.characters.map(c => c.id === listener.id ? { ...c, cultural: { positions: Object.fromEntries(kept) }, bonds: { ...c.bonds, [source.id]: Math.max(-5, Math.min(5, Math.round(((c.bonds?.[source.id] ?? 0) + socialChange) * 100) / 100)) } } : c) };
}
export function growTransmission(input: AmnesiacState): AmnesiacState {
  const world = input.world; if (!world || world.ticks % CULTURAL_STEPS !== 0 || world.knowledge?.lastTick === world.ticks) return input;
  let s = ensureKnowledge(input); const tick = world.ticks;
  const alive = s.characters.filter(c => c.diedAt === undefined && c.communityId);
  const start = Math.floor(tick / CULTURAL_STEPS) * 4;
  for (let i = 0; i < Math.min(4, alive.length); i++) {
    const chosen = alive[(start + i) % alive.length]; if (!chosen) continue;
    const listener = s.characters.find(c => c.id === chosen.id); if (!listener) continue;
    const influences = activeInfluences(s, listener); if (!influences.length) continue;
    const influence = influences[hash(`${listener.id}:${tick}:edge`) % influences.length]; if (!influence) continue;
    const source = s.characters.find(c => c.id === influence.sourceId); if (!source) continue;
    const pool = adoptedReplicators(s, source); const total = pool.reduce((v, n) => v + 0.05 + n.salience, 0);
    let draw = (hash(`${source.id}:${tick}:salience`) % 1000) / 1000 * total;
    const node = pool.find(n => { draw -= 0.05 + n.salience; return draw <= 0; });
    if (node) s = transmit(s, source, listener, node, influence, tick);
    const third = activeInfluences(s, source).find(e => e.sourceId !== listener.id && e.channels.includes('bond'));
    if (third) s = applyTriad(s, listener.id, source.id, third.sourceId);
  }
  if (!s.world?.knowledge) return s;
  const holders = new Set(s.characters.filter(c => c.diedAt === undefined).flatMap(c => Object.entries(c.cultural?.positions ?? {}).filter(([, p]) => p.adoption > ADOPTION_THRESHOLD).map(([id]) => id)));
  // Extinct nodes stay as ancestry, but stop circulating. Their descendants can remain alive.
  const nodes = s.world.knowledge.nodes.map(n => holders.has(n.id) ? n.extinctAt === undefined ? n : { ...n, extinctAt: undefined } : n.extinctAt !== undefined ? n : { ...n, extinctAt: tick });
  return { ...s, world: { ...s.world, knowledge: { ...s.world.knowledge, nodes, lastTick: tick } } };
}