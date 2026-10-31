// Names are fossils of a particular local state, not a live label recomputed as the map grows.
import type { AmnesiacState, Community } from './amnesiac';
import { surveyBorder, type InfillSite } from './atlas';
import { connectedGeography, type Geography } from './connected-geography';
import { elevation, humidity } from './hydrology';
import { hash } from './library';
import { placeDialect, placeName } from './naming';

export interface NamingEvidence {
  kind: 'inscription' | 'drainage' | 'ground' | 'apparatus' | 'counterform';
  sourceId: string;
  text: string;
  eventId?: string;
}
export interface SettlementNameLayer {
  name: string;
  tick: number;
  reason: string;
  evidence: NamingEvidence[];
}
export interface SettlementNaming {
  dialectIndex: number;
  layers: SettlementNameLayer[];
  legacyName?: string;
}
export interface LocalNameGround { feature: string; rootText: string; evidence: NamingEvidence[] }

const EXPLICIT: [RegExp, string, string][] = [
  [/\boxbow\b|cut-off loop/i, 'Oxbow', 'old river'],
  [/\bwaterfall\b|\bcascade\b/i, 'Fall', 'falling water'],
  [/\bford\b/i, 'Ford', 'river crossing'],
  [/\bspring(?:head)?\b/i, 'Spring', 'rising water'],
  [/\bcreek\b/i, 'Creek', 'tidal water'],
  [/\bscree\b/i, 'Scree', 'loose stone'],
  [/\bslate\b/i, 'Ledge', 'slate stone'],
  [/\bpeat\b/i, 'Moss', 'peat'],
  [/\b(?:cave|cavern|grotto)\b/i, 'Hollow', 'deep stone'],
  [/\bterrace\w*\b/i, 'Steps', 'stepped hill'],
  [/\bcairn\b/i, 'Cairn', 'heaped stone'],
  [/\b(?:coppice|copse|grove)\b/i, 'Grove', 'wood'],
  [/\bdune\w*\b/i, 'Slack', 'sand hollow'],
];
const GROUND_TERMS: Record<string, [string, string]> = {
  mountain: ['Ridge', 'stone hill'], forest: ['Holt', 'tree'], coast: ['Strand', 'salt sea'],
  lake: ['Mere', 'still water'], marsh: ['Fen', 'reeds water'], river: ['Bank', 'river'],
  cave: ['Hollow', 'deep stone'], island: ['Isle', 'sea'], ruin: ['Stead', 'old stone'],
  tower: ['Gate', 'stone wall'], shrine: ['Close', 'spirit'], plain: ['Meadow', 'earth grass'],
};
const distance = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

/** Small classifier of existing features. No limestone, glaciers, deltas or flood episodes are inferred. */
export function classifyNameGround(s: AmnesiacState, site: InfillSite, geography?: Geography): LocalNameGround {
  const prose = site.description.split(/\n\s*Name:/i)[0] ?? '';
  const explicit = EXPLICIT.find(([cue]) => cue.test(prose));
  if (explicit) return { feature: explicit[1], rootText: explicit[2], evidence: [{ kind: 'inscription', sourceId: site.id, text: prose }] };
  const sites = [...s.places, ...(s.world?.infill ?? [])];
  const geo = geography ?? connectedGeography(sites, surveyBorder(s.places), s.worldSeed ?? 0);
  // A confluence must actually have two incoming drawn segments; high order alone isn't a junction.
  const incoming = new Map<string, number>();
  for (const r of geo.rivers) {
    const end = r.points.at(-1); if (!end) continue;
    const key = `${end.x},${end.y}`; incoming.set(key, (incoming.get(key) ?? 0) + 1);
  }
  const junction = geo.cells.find(c => distance(site, c) <= geo.step * 1.5 && (incoming.get(`${c.x},${c.y}`) ?? 0) >= 2);
  if (junction) return { feature: 'Meet', rootText: 'joining rivers', evidence: [{ kind: 'drainage', sourceId: site.id, text: `Two mapped channels join near this site (stream order ${junction.order}).` }] };
  const segment = geo.rivers.find(r => r.points.some(p => distance(site, p) <= geo.step));
  if (segment && !/^(coast|island|lake|marsh)$/.test(site.terrain)) return { feature: segment.order >= 2 ? 'Reach' : 'Brook', rootText: 'flowing water', evidence: [{ kind: 'drainage', sourceId: site.id, text: `A mapped order-${segment.order} channel passes within one survey cell of the settlement.` }] };
  const height = elevation(site, sites, s.worldSeed ?? 0), wetness = humidity(site, sites, s.worldSeed ?? 0);
  const [feature, rootText] = site.terrain === 'plain' && height > 0.55 ? ['Rise', 'high earth']
    : site.terrain === 'plain' && wetness < 0.35 ? ['Wold', 'dry earth'] : GROUND_TERMS[site.terrain] ?? GROUND_TERMS['plain'] ?? ['Meadow', 'earth'];
  return { feature, rootText, evidence: [{ kind: 'ground', sourceId: site.id, text: `${site.description} Local ground: ${site.terrain}; elevation ${height.toFixed(2)}, moisture ${wetness.toFixed(2)}.` }] };
}

function compose(rootText: string, feature: string, id: string, index: number, occupied: string[]) {
  for (let variant = 0; variant < 32; variant++) {
    const draft = placeName(rootText, (hash(id) + variant) >>> 0, index).name;
    const root = draft.split(' ')[0] ?? 'Earth';
    const name = `${root}-${feature}`;
    if (!occupied.includes(name)) return name;
  }
  // Collisions grow a pronounceable local sound, never a visible internal ID or invented deed.
  const root = placeName(rootText, 0, index).name.split(' ')[0] ?? 'Earth';
  const onsets = ['b', 'c', 'd', 'f', 'g', 'l', 'm', 'n', 'r', 's', 't', 'v'];
  const vowels = ['a', 'e', 'i', 'o', 'u'];
  for (let attempt = 0; ; attempt++) {
    const h = hash(`${id}:${attempt}:local-sound`);
    const sound = `${onsets[h % onsets.length] ?? 'l'}${vowels[(h >>> 5) % vowels.length] ?? 'a'}${onsets[(h >>> 9) % onsets.length] ?? 'r'}`;
    const name = `${root}${sound}-${feature}`;
    if (!occupied.includes(name)) return name;
  }
}

export function foundingSettlementName(s: AmnesiacState, site: InfillSite, communityId: string): { name: string; naming: SettlementNaming } {
  const index = Math.max(0, s.world?.infill.findIndex(p => p.id === site.id) ?? 0);
  const ground = classifyNameGround(s, site);
  const name = compose(ground.rootText, ground.feature, communityId, index, s.world?.communities.map(c => c.name) ?? []);
  return { name, naming: { dialectIndex: index, layers: [{ name, tick: s.world?.ticks ?? 0, reason: `Named for the local ${ground.feature.toLowerCase()}.`, evidence: ground.evidence }] } };
}

/** Repair only the exact old generator output, never an authored name merely ending in Commons. */
export function repairSettlementNames(s: AmnesiacState): AmnesiacState {
  const world = s.world; if (!world) return s;
  let next = s;
  for (const g of world.communities) {
    if (g.naming) continue;
    const site = world.infill.find(p => p.id === g.siteId); if (!site) continue;
    const anchor = s.places.find(p => p.id === site.anchors[0]);
    const oldGenerated = `${anchor?.name.split(',')[0] ?? 'The hollow'} Commons`;
    if (g.name !== oldGenerated) continue;
    const generated = foundingSettlementName(next, site, g.id);
    const naming = { ...generated.naming, legacyName: g.name, layers: generated.naming.layers.map(l => ({ ...l, reason: `Formerly ${g.name}; the old placeholder is replaced from surviving local ground, not a recovered historical naming act.` })) };
    if (!next.world) continue;
    next = { ...next, world: { ...next.world, communities: next.world.communities.map(c => c.id === g.id ? { ...c, name: generated.name, naming } : c) } };
  }
  return next;
}

/** One earned second name: a durable practice or working instrument leaves a linguistic fossil. */
export function growSettlementNames(s: AmnesiacState): AmnesiacState {
  const world = s.world; if (!world || world.ticks % 48 !== 0) return s;
  let next = s;
  for (const g of world.communities) {
    if (!g.naming || g.naming.layers.length !== 1 || world.ticks - (g.foundedTick ?? g.naming.layers[0]?.tick ?? world.ticks) < 96) continue;
    const site = world.infill.find(p => p.id === g.siteId); if (!site) continue;
    const naming = g.naming;
    const ground = naming.layers[0]?.evidence ?? [];
    let cause: { root: string; feature: string; reason: string; evidence: NamingEvidence } | undefined;
    const forms = (world.knowledge?.nodes ?? []).filter(n => n.domain === 'counterform' && n.communityId === g.id && n.extinctAt === undefined && world.ticks - n.tick >= 96).sort((a, b) => a.tick - b.tick || a.id.localeCompare(b.id));
    for (const form of forms) {
      if (form.domain !== 'counterform') continue;
      const carriers = s.characters.filter(c => c.diedAt === undefined && g.residents.includes(c.id) && (c.cultural?.positions[form.id]?.adoption ?? 0) >= 0.5);
      if (carriers.length < 2) continue;
      const event = world.events?.find(e => e.id === form.payload.incidentEventId);
      const target = world.knowledge?.nodes.find(n => n.id === form.payload.targetNodeId);
      if (!event && !target) continue;
      cause = { root: form.payload.mode, feature: 'Garth', reason: `The name follows the repeated ${form.payload.mode}, carried by ${carriers.length} living residents.`, evidence: { kind: 'counterform', sourceId: form.id, text: event?.text ?? `The form responds to the recorded cultural ancestor ${target?.id}.`, ...(event ? { eventId: event.id } : {}) } };
      break;
    }
    if (!cause) for (const installation of [...(g.apparatuses ?? [])].sort((a, b) => a.installedTick - b.installedTick || a.nodeId.localeCompare(b.nodeId))) {
      const node = world.knowledge?.nodes.find(n => n.id === installation.nodeId);
      const building = world.buildings?.find(b => b.id === installation.buildingId && b.communityId === g.id);
      if (node?.domain !== 'apparatus' || node.extinctAt !== undefined || installation.operations < 3 || installation.lastOperationTick === undefined || world.ticks - installation.lastOperationTick > 48 || !building || building.completedTick === undefined || building.state) continue;
      const feature = node.payload.niche === 'Memory' || node.payload.niche === 'Measurement' ? 'Row' : node.payload.niche === 'Transit' ? 'Way' : 'Hearth';
      cause = { root: `${node.payload.substance} ${node.payload.process}`, feature, reason: `The name follows ${node.payload.name}, operated ${installation.operations} times in ${building.name}.`, evidence: { kind: 'apparatus', sourceId: node.id, text: `Installed at ${building.name} on tick ${installation.installedTick}; ${node.payload.niche.toLowerCase()} through ${node.payload.medium}.` } };
      break;
    }
    if (!cause || !next.world) continue;
    const name = compose(cause.root, cause.feature, g.id, g.naming.dialectIndex, next.world.communities.map(c => c.name));
    const layer: SettlementNameLayer = { name, tick: world.ticks, reason: cause.reason, evidence: [...ground, cause.evidence] };
    next = { ...next, world: { ...next.world, communities: next.world.communities.map(c => c.id === g.id ? { ...c, name, naming: { ...naming, layers: [...naming.layers, layer] } } : c) }, journal: [...next.journal, { chapter: s.chapter, phase: s.phase, tick: world.ticks, heading: `A name takes hold: ${name}`, text: `${g.name} is now called ${name}. ${cause.reason}`, citation: null }] };
  }
  return next;
}

export const settlementDialect = (g: Community) => placeDialect(g.naming?.dialectIndex ?? 0);