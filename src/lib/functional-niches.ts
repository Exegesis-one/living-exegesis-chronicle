// Functional problems, not a list of devices. Attention is weighted by held forms and lived stakes.
import type { AmnesiacState, Community, CharacterCard } from './amnesiac';
import { adoptedReplicators, renderReplicator, unit } from './replicators';
import { lifeOf } from './livelihood';
import { groundOf } from './niche';
import { FUNCTIONAL_NICHES, SENSORY_MEDIA, type NicheVector, type MediaVector, type FunctionalNiche, type SensoryMedium, type WorldTransform, ZERO_TRANSFORM } from './apparatus-types';

const mediaCues: Record<SensoryMedium, RegExp> = {
  scent: /scent|smell|perfume|fragrant|aroma|incense|herb|apothecar|honey/i,
  sound: /sound|voice|song|bell|echo|drum|hear|music/i,
  aerial: /bird|wing|flight|sky|wind|height|heron|fowl|ridge|mountain/i,
  inscription: /genealog|ancestor|memory|archive|ledger|account|count|record|name|scribe|lineage|grave/i,
  water: /river|water|flood|flow|current|tide|fish|eel|omen/i,
  mechanical: /beam|weight|smith|stone|wheel|gear|measure|reckon|balance|mason/i,
};
const nicheCues: Record<FunctionalNiche, RegExp> = {
  Observation: /see|watch|horizon|bird|sky|omen|hidden|look/i,
  Communication: /scent|smell|signal|voice|song|message|stranger|speak|hear|echo/i,
  Memory: /ancestor|genealog|memory|lineage|grave|archive|remember|name/i,
  Transit: /travel|road|cross|river|flight|wing|carry|journey/i,
  Energy: /fire|heat|fuel|peat|force|wheel|charcoal/i,
  Agriculture: /harvest|food|hunger|grain|crop|garden|seed|field/i,
  Authority: /law|rule|dispute|judge|duty|oath|obligation/i,
  Measurement: /account|count|ledger|measure|weight|balance|reckon|number/i,
};
const blankNiches = (): NicheVector => Object.fromEntries(FUNCTIONAL_NICHES.map(n => [n, 0])) as NicheVector;
const blankMedia = (): MediaVector => Object.fromEntries(SENSORY_MEDIA.map(n => [n, 0])) as MediaVector;
export function activeApparatusEffects(s: AmnesiacState, g: Community): WorldTransform {
  const out = { ...ZERO_TRANSFORM }, tick = s.world?.ticks ?? 0;
  const nodes = s.world?.knowledge?.nodes ?? [];
  for (const install of g.apparatuses ?? []) {
    if (install.lastOperationTick === undefined || install.lastOperationTick >= tick || tick - install.lastOperationTick > INTEGRATION_WINDOW) continue;
    const building = s.world?.buildings?.find(b => b.id === install.buildingId);
    const node = nodes.find(n => n.id === install.nodeId);
    const operator = s.characters.find(c => c.id === install.operatorId && c.diedAt === undefined && g.residents.includes(c.id));
    if (!operator || !building || building.state !== undefined || building.completedTick === undefined || node?.domain !== 'apparatus') continue;
    for (const k of Object.keys(out) as (keyof WorldTransform)[]) out[k] = Math.min(k === 'tradeReach' || k === 'surveyReach' ? 12 : k === 'retention' ? 4 : 1, out[k] + node.payload.worldTransform[k]);
  }
  return out;
}
const INTEGRATION_WINDOW = 12;
function communityPeople(s: AmnesiacState, g: Community): CharacterCard[] { return s.characters.filter(c => g.residents.includes(c.id) && c.diedAt === undefined); }
export interface FunctionalProfile { attention: NicheVector; media: MediaVector; pressures: NicheVector; demand: NicheVector; capacity: NicheVector; basis: string[] }
export function functionalProfile(s: AmnesiacState, g: Community): FunctionalProfile {
  const people = communityPeople(s, g), count = Math.max(1, people.length);
  const attention = blankNiches(), media = blankMedia(), basis: string[] = [];
  const add = (text: string, weight: number, id?: string) => {
    for (const n of FUNCTIONAL_NICHES) if (nicheCues[n].test(text)) attention[n] += weight;
    for (const m of SENSORY_MEDIA) media[m] += Math.min(3, new Set((text.match(new RegExp(mediaCues[m].source, 'gi')) ?? []).map(w => w.toLowerCase())).size) * weight;
    if (id && weight > 0 && basis.length < 16 && !basis.includes(id)) basis.push(id);
  };
  for (const c of people) {
    const held = adoptedReplicators(s, c);
    for (const n of held) {
      const position = c.cultural?.positions[n.id];
      const domainCount = Math.max(1, held.filter(m => m.domain === n.domain).length);
      const domainWeight = n.domain === 'lexicon' ? 0.2 : n.domain === 'technique' ? 0.3 : 1;
      const weight = ((position?.attention ?? 0) + (position?.adoption ?? 0)) * (0.25 + n.salience) * domainWeight / (count * domainCount);
      if (n.domain === 'apparatus') {
        attention[n.payload.niche] += weight;
        for (const m of SENSORY_MEDIA) media[m] += (n.payload.attentionShift[m] ?? 0) * weight;
        if (basis.length < 16 && !basis.includes(n.id)) basis.push(n.id);
      } else {
        // Extract semantic slots, never the generic renderer's boilerplate ("recorded", etc.).
        const text = n.domain === 'lexicon' ? n.payload.referent : n.domain === 'technique' ? n.payload.trade : n.domain === 'ritual' ? s.world?.communities.find(g => g.id === n.payload.communityId)?.customs[n.payload.customIndex]?.text ?? '' : renderReplicator(s, n);
        add(text, weight, n.id);
      }
    }
    add(c.entries.filter(e => e.field === 'Occupation').at(-1)?.value ?? '', 0.25 / count);
    add((lifeOf(c).stories ?? []).filter(t => t.held !== 'doubts').map(t => t.tenet).join(' '), 0.3 / count);
  }
  // Customs without any known holders cannot drown out transmitted attention.
  if (!basis.length) for (const custom of g.customs) add(custom.text, 0.3 / Math.max(1, g.customs.length));
  const ground = groundOf(s, g);
  const wet = /marsh|river|water|fog|fen|bog/i.test(ground) ? 1 : 0;
  const high = /mountain|ridge|hill|height|crag/i.test(ground) ? 1 : 0;
  const hungry = people.filter(c => lifeOf(c).food <= 2).length / count;
  const empty = people.filter(c => Object.values(lifeOf(c).stores).reduce((v, n) => v + (n ?? 0), 0) < 3).length / count;
  const friction = unit((g.resentment ?? 0) / 6 + people.filter(c => Object.values(c.bonds ?? {}).some(v => v < -1)).length / count);
  const recent = (s.world?.events ?? []).filter(e => e.settlementId === g.id && (e.tick ?? 0) < (s.world?.ticks ?? 0) && (e.tick ?? 0) >= (s.world?.ticks ?? 0) - 240);
  const losses = Math.min(1, recent.filter(e => /death|wreck|flood|blight/.test(e.kind)).length / count);
  const density = unit(people.length / 20);
  const demand: NicheVector = { Observation: 0.35 + wet * 0.6 + losses * 0.3, Communication: 0.25 + density * 0.5 + wet * 0.5, Memory: 0.3 + losses * 0.5 + density * 0.25, Transit: 0.3 + wet * 0.5 + high * 0.6, Energy: 0.3 + empty * 0.7, Agriculture: 0.25 + hungry, Authority: 0.25 + friction, Measurement: 0.3 + density * 0.5 + empty * 0.2 };
  const capacity = blankNiches();
  for (const install of g.apparatuses ?? []) {
    if (install.lastOperationTick === undefined || install.lastOperationTick >= (s.world?.ticks ?? 0) || (s.world?.ticks ?? 0) - install.lastOperationTick > 12) continue;
    const node = s.world?.knowledge?.nodes.find(n => n.id === install.nodeId);
    const b = s.world?.buildings?.find(b => b.id === install.buildingId && b.state === undefined && b.completedTick !== undefined);
    if (node?.domain === 'apparatus' && b && people.some(c => c.id === install.operatorId)) capacity[node.payload.niche] += node.payload.efficacy;
  }
  const pressures = blankNiches();
  for (const n of FUNCTIONAL_NICHES) { attention[n] = Math.min(4, attention[n]); pressures[n] = Math.round(demand[n] * (0.25 + attention[n]) / (1 + capacity[n]) * 1000) / 1000; }
  // Environment changes feasibility, not a mandatory cognitive category.
  media.scent += wet * 0.15; media.aerial += high * 0.15; media.water += wet * 0.15;
  const total = SENSORY_MEDIA.reduce((v, m) => v + 0.1 + media[m], 0);
  for (const m of SENSORY_MEDIA) media[m] = (0.1 + media[m]) / total;
  return { attention, media, pressures, demand, capacity, basis };
}
export const nichePressuresOf = (s: AmnesiacState, g: Community) => functionalProfile(s, g).pressures;
export const mediaVectorOf = (s: AmnesiacState, g: Community) => functionalProfile(s, g).media;