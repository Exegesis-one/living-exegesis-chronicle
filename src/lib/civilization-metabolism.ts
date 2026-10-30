// Civilization metabolism: operation -> consequences -> cultural intake -> installation -> invention.
// Cadences share the world's active tick. Designs are knowledge; paid installations enact them.
import type { AmnesiacState, Community, CharacterCard } from './amnesiac';
import { characterName, chronicleYear } from './amnesiac';
import { hash } from './library';
import { recordWorldEvent } from './events';
import { lifeOf, type Material } from './livelihood';
import { capacitiesOf, groundOf } from './niche';
import { adoptedReplicators, ensureKnowledge, MAX_POSITIONS, ADOPTION_THRESHOLD, type ApparatusReplicator, type CulturalReplicator } from './replicators';
import { functionalProfile } from './functional-niches';
import { APPARATUS_CAP, EPOCH_TICKS, INTEGRATION_TICKS, PULSE_TICKS, ZERO_TRANSFORM, FUNCTIONAL_NICHES, SENSORY_MEDIA, type Technology, type SensoryMedium, type FunctionalNiche, type WorldTransform } from './apparatus-types';

const mediaMaterials: Record<SensoryMedium, Material[]> = { scent: ['herbs', 'clay'], sound: ['timber', 'stone'], aerial: ['fleece', 'timber'], inscription: ['stone', 'clay', 'timber'], water: ['timber', 'clay'], mechanical: ['stone', 'timber'] };
const processes: Record<SensoryMedium, string[]> = { scent: ['steeping', 'drying', 'sealing'], sound: ['hollowing', 'tensioning', 'striking'], aerial: ['weaving', 'balancing', 'lifting'], inscription: ['carving', 'impressing', 'binding'], water: ['channeling', 'floating', 'gauging'], mechanical: ['balancing', 'turning', 'joining'] };
const feasible: [RegExp, Material, string][] = [[/reed|wood|tree|forest|peat|willow|oak/i, 'timber', 'local fibre'], [/stone|ridge|mountain|hill|slate|flint/i, 'stone', 'local stone'], [/clay|marsh|river|silt/i, 'clay', 'bank clay'], [/herb|flower|heath|honey|garden/i, 'herbs', 'local simples'], [/sheep|wool|fleece|pasture|goat/i, 'fleece', 'local fleece']];
function peopleOf(s: AmnesiacState, g: Community) { return s.characters.filter(c => g.residents.includes(c.id) && c.diedAt === undefined); }
function materialsOf(s: AmnesiacState, g: Community) {
  const ground = groundOf(s, g);
  const options = feasible.filter(([re]) => re.test(ground)).map(([, material, substance]) => ({ material, substance }));
  for (const c of peopleOf(s, g)) for (const material of Object.keys(lifeOf(c).stores) as Material[]) if ((lifeOf(c).stores[material] ?? 0) >= 2 && !options.some(o => o.material === material)) options.push({ material, substance: material });
  return options;
}
export function dependenciesAvailable(s: AmnesiacState, c: CharacterCard, n: ApparatusReplicator) {
  const held = adoptedReplicators(s, c);
  return n.payload.dependencies.every(id => held.some(m => m.id === id || m.familyId === id));
}
function transforms(niche: FunctionalNiche, efficacy: number): WorldTransform {
  const t = { ...ZERO_TRANSFORM };
  if (niche === 'Agriculture' || niche === 'Energy') t.resourceYield = efficacy;
  if (niche === 'Energy' || niche === 'Measurement') t.stockSaving = efficacy;
  if (niche === 'Transit' || niche === 'Communication') t.tradeReach = efficacy * 8;
  if (niche === 'Observation') t.surveyReach = efficacy * 8;
  if (niche === 'Memory') t.retention = efficacy * 4;
  if (niche === 'Authority' || niche === 'Communication') t.coordination = efficacy;
  return t;
}
/** Same grammar for all cultures; no apparatus is assigned to a scenario or unlocked by a biome. */
export function proposeApparatus(s: AmnesiacState, g: Community, tick: number): Technology | undefined {
  if ((g.techs?.length ?? 0) >= APPARATUS_CAP) return undefined;
  const people = peopleOf(s, g);
  if (people.length < 3) return undefined;
  const score = (c: CharacterCard) => capacitiesOf(c).cunning + capacitiesOf(c).plasticity;
  const inventor = [...people].filter(c => score(c) >= 2).sort((a, b) => score(b) - score(a) || a.id.localeCompare(b.id))[0];
  if (!inventor) return undefined;
  const profile = functionalProfile(s, g), materials = materialsOf(s, g), held = adoptedReplicators(s, inventor).filter(n => n.tick < tick);
  const technique = held.find(n => n.domain === 'technique');
  if (!technique) return undefined;
  const ranked = [...FUNCTIONAL_NICHES].sort((a, b) => profile.pressures[b] - profile.pressures[a]);
  const seed = hash(`${g.id}:apparatus:${tick}`) >>> 0;
  for (const niche of ranked) {
    if (profile.pressures[niche] < 0.2) continue;
    const media = [...SENSORY_MEDIA].sort((a, b) => profile.media[b] - profile.media[a]);
    for (const medium of media) {
      const material = materials.find(m => mediaMaterials[medium].includes(m.material));
      if (!material) continue;
      const available = processes[medium];
      const process = available[seed % available.length]; if (!process) continue;
      const name = `${material.substance} ${process} for ${niche.toLowerCase()}`;
      if (g.techs?.some(t => t.name === name)) continue;
      const cultural = held.filter(n => n.id !== technique.id && (n.domain === 'ritual' || n.domain === 'etiology' || n.domain === 'lexicon' || n.domain === 'apparatus')).sort((a, b) => b.salience - a.salience)[0];
      const parents = [technique, ...(cultural ? [cultural] : [])];
      const efficacy = Math.min(0.8, 0.25 + score(inventor) * 0.08 + (cultural?.domain === 'apparatus' ? cultural.payload.efficacy * 0.15 : 0));
      const building = `${material.substance} ${process} house`;
      const detail = `a ${medium} arrangement of ${material.substance}, maintained for ${niche.toLowerCase()}`;
      const id = `${g.id}-apparatus-${seed.toString(36)}-${tick}`;
      const apparatus = { name, niche, medium, ...material, process, building, detail, dependencies: [technique.familyId], efficacy, maintenance: 1, attentionShift: { [medium]: 0.3 }, worldTransform: transforms(niche, efficacy), pressure: profile.pressures[niche], attentionBasis: profile.basis };
      return { id, name, building, detail, material: material.material, substance: material.substance, depth: 1 + Math.max(...parents.map(n => n.generation)), parents: parents.map(n => n.id), inventorId: inventor.id, tick, apparatus, replicatorId: `rep-${id}` };
    }
  }
  return undefined;
}
/** Register only a recorded invention (or explicitly reconstructed legacy design), preserving origin. */
export function registerApparatus(s: AmnesiacState, tech: Technology, g: Community): AmnesiacState {
  const graph = s.world?.knowledge, payload = tech.apparatus, id = tech.replicatorId;
  const inventor = s.characters.find(c => c.id === tech.inventorId);
  const event = s.world?.events?.find(e => e.id === `invention-${tech.id}` && e.witnesses?.includes(tech.inventorId));
  if (!s.world || !graph || !payload || !id || !inventor || !event || graph.nodes.some(n => n.id === id)) return s;
  const parents = (tech.parents ?? []).filter(id => graph.nodes.some(n => n.id === id));
  if (!parents.length) return s;
  const node: ApparatusReplicator = { id, familyId: id, origin: { kind: 'event', eventId: event.id }, originPersonId: inventor.id, contributorId: inventor.id, communityId: g.id, parentIds: parents, tick: tech.tick, generation: tech.depth, fidelity: 0.9, prestige: 0.3, salience: Math.min(1, 0.4 + payload.pressure / 4), domain: 'apparatus', payload };
  const positions = { ...inventor.cultural?.positions, [id]: { attention: 0.9, adoption: 0.9, rejection: 0, tick: tech.tick } };
  const kept = Object.entries(positions).sort((a, b) => Number(b[0] === id) - Number(a[0] === id) || b[1].adoption - a[1].adoption).slice(0, MAX_POSITIONS);
  return { ...s, world: { ...s.world, knowledge: { ...graph, nodes: [...graph.nodes, node] } }, characters: s.characters.map(c => c.id === inventor.id ? { ...c, cultural: { ...c.cultural, positions: Object.fromEntries(kept) } } : c) };
}
export function growApparatusEpoch(input: AmnesiacState): AmnesiacState {
  if (!input.world || input.world.ticks % EPOCH_TICKS !== 0) return input;
  if (input.world.communities.every(g => g.metabolism?.lastEpoch === input.world?.ticks)) return input;
  let s = ensureKnowledge(input); const tick = input.world.ticks;
  for (const original of input.world.communities) {
    const found = s.world?.communities.find(g => g.id === original.id);
    if (!found || found.metabolism?.lastEpoch === tick) continue;
    let g: Community = found;
    const tech = proposeApparatus(s, g, tick);
    g = { ...g, metabolism: { ...g.metabolism, lastEpoch: tick }, ...(tech ? { techs: [...(g.techs ?? []), tech] } : {}) };
    if (!s.world) break;
    s = { ...s, world: { ...s.world, communities: s.world.communities.map(c => c.id === g.id ? g : c) } };
    if (!tech) continue;
    const inventor = s.characters.find(c => c.id === tech.inventorId);
    const source = inventor?.entries.filter(e => e.field === 'Occupation').at(-1)?.citation ?? inventor?.memory?.citation;
    if (!inventor || !source) continue;
    const text = `${characterName(inventor, 0)} of ${g.name} devised ${tech.name}; ${tech.apparatus?.medium} handling answered ${tech.apparatus?.niche.toLowerCase()} pressure`;
    s = recordWorldEvent(s, { id: `invention-${tech.id}`, kind: 'invention', year: chronicleYear(tick), tick, text, citation: { ...source, note: text }, settlementId: g.id, witnesses: [inventor.id], motifs: ['memory'] });
    s = registerApparatus(s, tech, g);
  }
  return s;
}
/** A heard design does not become a machine until there is a completed house and real stock. */
export function integrateApparatus(input: AmnesiacState): AmnesiacState {
  if (!input.world || input.world.ticks % INTEGRATION_TICKS !== 0) return input;
  let s = input; const tick = input.world.ticks;
  for (const original of input.world.communities) {
    const found = s.world?.communities.find(g => g.id === original.id);
    if (!found || found.metabolism?.lastIntegration === tick) continue;
    let g: Community = found;
    const installs = [...(g.apparatuses ?? [])];
    for (const c of peopleOf(s, g)) {
      const node = adoptedReplicators(s, c).find((n): n is ApparatusReplicator => n.domain === 'apparatus' && n.tick < tick && !installs.some(i => i.nodeId === n.id) && dependenciesAvailable(s, c, n));
      if (!node || installs.length >= APPARATUS_CAP) continue;
      const building = s.world?.buildings?.find(b => b.communityId === g.id && b.use === node.payload.building && b.completedTick !== undefined && b.completedTick < tick && b.state === undefined && !installs.some(i => i.buildingId === b.id));
      const l = lifeOf(c), cost = 2;
      if (!building || (l.stores[node.payload.material] ?? 0) < cost) continue;
      s = { ...s, characters: s.characters.map(p => p.id === c.id ? { ...p, life: { ...l, stores: { ...l.stores, [node.payload.material]: (l.stores[node.payload.material] ?? 0) - cost } } } : p) };
      installs.push({ nodeId: node.id, operatorId: c.id, buildingId: building.id, installedTick: tick, operations: 0 });
      const text = `${characterName(c, 0)} installed ${node.payload.name} in ${building.name}, using ${cost} ${node.payload.material}`;
      s = recordWorldEvent(s, { id: `apparatus-install-${g.id}-${node.id}`, kind: 'craft', year: chronicleYear(tick), tick, text, citation: { ...building.citation, note: text }, settlementId: g.id, witnesses: [c.id], motifs: ['memory'] });
      break; // At most one new installation per community per integration.
    }
    g = { ...g, apparatuses: installs, metabolism: { ...g.metabolism, lastIntegration: tick } };
    if (s.world) s = { ...s, world: { ...s.world, communities: s.world.communities.map(c => c.id === g.id ? g : c) } };
  }
  return s;
}
export function growApparatusPulse(input: AmnesiacState): AmnesiacState {
  if (!input.world || input.world.ticks % PULSE_TICKS !== 0) return input;
  let s = input; const tick = input.world.ticks;
  for (const original of input.world.communities) {
    const found = s.world?.communities.find(g => g.id === original.id);
    if (!found || found.metabolism?.lastPulse === tick || !found.apparatuses?.length) continue;
    let g: Community = found;
    const installs = found.apparatuses.map(install => {
      if (install.installedTick >= tick || install.lastOperationTick === tick) return install;
      const node = s.world?.knowledge?.nodes.find((n): n is ApparatusReplicator => n.id === install.nodeId && n.domain === 'apparatus');
      const operator = s.characters.find(c => c.id === install.operatorId && c.diedAt === undefined && g.residents.includes(c.id));
      const building = s.world?.buildings?.find(b => b.id === install.buildingId && b.state === undefined && b.completedTick !== undefined);
      if (!node || !operator || !building || !dependenciesAvailable(s, operator, node) || (operator.cultural?.positions[node.id]?.adoption ?? 0) <= ADOPTION_THRESHOLD) return install;
      const l = lifeOf(operator), cost = node.payload.maintenance;
      if ((l.stores[node.payload.material] ?? 0) < cost) return install;
      const text = `${characterName(operator, 0)} operated ${node.payload.name}, spending ${cost} ${node.payload.material} to sustain ${node.payload.niche.toLowerCase()}`;
      s = { ...s, characters: s.characters.map(c => c.id === operator.id ? { ...c, life: { ...l, stores: { ...l.stores, [node.payload.material]: (l.stores[node.payload.material] ?? 0) - cost }, log: [...l.log, { tick, kind: 'craft' as const, text }].slice(-(8 + Math.floor(node.payload.worldTransform.retention))) } } : c) };
      // First operation and sparse milestones are real consequences, not every-pulse ledger spam.
      if (install.operations === 0 || (install.operations + 1) % 12 === 0) s = recordWorldEvent(s, { id: `apparatus-work-${g.id}-${node.id}-${tick}`, kind: 'craft', year: chronicleYear(tick), tick, text, citation: { ...building.citation, note: text }, settlementId: g.id, witnesses: [operator.id], motifs: ['memory'] });
      return { ...install, lastOperationTick: tick, operations: install.operations + 1 };
    });
    g = { ...g, apparatuses: installs, metabolism: { ...g.metabolism, lastPulse: tick } };
    if (s.world) s = { ...s, world: { ...s.world, communities: s.world.communities.map(c => c.id === g.id ? g : c) } };
  }
  return s;
}