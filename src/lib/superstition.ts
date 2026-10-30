// Customs retain immutable founding atoms. Only typed interpretation slots mutate.
import type { AmnesiacState, Community, Citation, CharacterCard } from './amnesiac';
import { hash } from './library';
import { capacitiesOf } from './niche';
import { heritageOf } from './corpus-reasoning';
import { composeDepths, type SignalChannel, type SignalHistory, type DepthType } from './depth-engine';
export type CustomSchema = 'ecological' | 'contractual' | 'purifying' | 'lineage';
export interface FoundingAtoms { siteId: string; terrain: string; resource: string; founderId: string; trade: string; scruple: number; heritage: string; citation: Citation; seed: number }
export interface CustomMutation { tick: number; parentTick: number; slot: 'participation' | 'frequency' | 'explanation'; value: string; eventIds: string[] }
export interface AtomicCustom { id: string; atoms: FoundingAtoms; schema: CustomSchema; channel: SignalChannel; weights: Record<CustomSchema, number>; practice: string; warrant: string; mutations: CustomMutation[] }
export type ReligiousStage = 'practice' | 'superstition' | 'folk religion' | 'ritual calendar' | 'theology';
const schemas: CustomSchema[] = ['ecological', 'contractual', 'purifying', 'lineage'];
export function atomEntropy(weights: number[]): number {
  const sum = weights.reduce((a, b) => a + Math.max(0, b), 0); if (!sum) return 0;
  return weights.reduce((a, b) => { const p = Math.max(0, b) / sum; return p ? a - p * Math.log2(p) : a; }, 0);
}
export function foundingAtoms(s: AmnesiacState, g: Community, founder: CharacterCard): FoundingAtoms | undefined {
  const site = s.world?.infill.find(p => p.id === g.siteId), entry = founder.entries.find(e => e.field === 'Name');
  if (!site || !entry) return undefined;
  const resource = (site.flora?.[0]?.split(' — ')[0] ?? site.fauna?.split(' — ')[0] ?? site.name).replace(/\s+(?:lying|growing|standing|found|living)\b.*$/i, '');
  return { siteId: site.id, terrain: site.terrain, resource, founderId: founder.id, trade: founder.entries.find(e => e.field === 'Occupation')?.value ?? 'foraging', scruple: capacitiesOf(founder).scruple, heritage: heritageOf(founder).label, citation: entry.citation, seed: hash(`${s.worldSeed ?? s.places.map(p => p.name).join('|')}:${site.x}:${site.y}:${entry.citation.cite}:${founder.id}`) >>> 0 };
}
export function deriveFoundingCustoms(atoms: FoundingAtoms): AtomicCustom[] {
  const strengths = [1 + atoms.seed % 7, 1 + (atoms.seed >>> 4) % 7, 1 + Math.abs(atoms.scruple), 1 + (atoms.seed >>> 8) % 7];
  // The entropy formula is bounded below by three distinct founding practices, not one motif.
  const count = Math.max(3, Math.min(5, Math.floor(atomEntropy(strengths) / 2 * 4) + 1));
  const raw = schemas.map((_, i) => (strengths[i] ?? 1) * (0.5 - Math.log(Math.max(0.001, (hash(`${atoms.seed}:projection:${i}`) % 1000) / 1000))));
  const sum = raw.reduce((a, b) => a + b, 0);
  const weights = Object.fromEntries(schemas.map((k, i) => [k, (raw[i] ?? 1) / sum])) as Record<CustomSchema, number>;
  return Array.from({ length: count }, (_, i) => {
    const schema = schemas[(i + atoms.seed % 4) % 4] ?? 'ecological';
    const measure = 1 + (hash(`${atoms.seed}:${i}:measure`) % 3);
    const actions = {
      ecological: `We inspect the ${atoms.terrain} around ${atoms.resource} ${measure} times before the ${atoms.trade.toLowerCase()}'s work begins.`,
      contractual: `We count the ${atoms.trade.toLowerCase()}'s shares with ${measure} witnesses at the edge of the ${atoms.terrain}.`,
      purifying: `We keep used ${atoms.trade.toLowerCase()} stock away from the household threshold and the ground around ${atoms.resource}.`,
      lineage: `We teach the ${atoms.trade.toLowerCase()}'s work beside ${atoms.resource}, keeping the founder's reading of ${atoms.heritage.replace(/^the /i, '')}.`,
    };
    const practice = i === 4 ? `We return to ${atoms.resource} on each change of season to inspect our ${atoms.trade.toLowerCase()} stock.` : actions[schema];
    const channel: SignalChannel = schema === 'ecological' ? 'material_stress' : schema === 'contractual' ? 'social_strain' : schema === 'purifying' ? 'kinetic_drag' : 'schema_pressure';
    return { id: `custom-${atoms.seed}-${i}`, atoms, schema, channel: i === 4 ? 'boundary_friction' : channel, weights, practice, warrant: `A protective interpretation of ${atoms.terrain}, ${atoms.resource} and ${atoms.trade.toLowerCase()}, read through ${atoms.heritage}; no successful protection is established by the founding passage.`, mutations: [] };
  });
}
export function stageFor(depth: number, type: DepthType): ReligiousStage {
  if (depth < 1) return 'practice';
  if (type === 'oscillating') return 'ritual calendar';
  if (depth >= 5 && type === 'cascading') return 'theology';
  return depth >= 3 ? 'folk religion' : 'superstition';
}
export function customAccount(custom: AtomicCustom, history?: SignalHistory) {
  const depth = composeDepths(history), profile = depth.profiles[custom.channel];
  const compound = depth.correlated.some(pair => pair.includes(custom.channel));
  const d = compound ? Math.max(profile.depth, depth.firstCauseDepth) : profile.depth;
  const type = compound ? depth.type : profile.type;
  const stage = stageFor(d, type), a = custom.atoms;
  const agent = `${a.resource} ${custom.schema === 'lineage' ? 'ancestor' : custom.schema === 'purifying' ? 'warden' : custom.schema === 'contractual' ? 'reckoner' : 'keeper'}`;
  const explanation = stage === 'practice' ? custom.warrant : stage === 'theology' ? `Some now explain ${agent} as one face of a first cause behind their connected troubles.` : stage === 'ritual calendar' ? `Some keep a recurring observance of ${agent}, following the repeated rise and fall of pressure.` : stage === 'folk religion' ? `Some honour ${agent} as a local power; repeated hardship has made the protective practice binding in their telling.` : `Some take ${agent} as an omen of hardship, although the connection remains unproved.`;
  return { depth: d, stage, type, agent, explanation, evidence: history?.samples.flatMap(p => p.eventIds) ?? [] };
}
export function mutateCustom(custom: AtomicCustom, history: SignalHistory, tick: number): AtomicCustom {
  if (custom.mutations.at(-1)?.tick === tick) return custom;
  const account = customAccount(custom, history); if (account.stage === 'practice') return custom;
  const slot = account.type === 'oscillating' ? 'frequency' : account.stage === 'theology' ? 'explanation' : 'participation';
  const value = slot === 'frequency' ? 'season' : slot === 'participation' ? account.stage === 'folk religion' ? 'neighbours' : 'household' : 'first cause';
  if (custom.mutations.at(-1)?.slot === slot && custom.mutations.at(-1)?.value === value) return custom;
  return { ...custom, mutations: [...custom.mutations, { tick, parentTick: custom.mutations.at(-1)?.tick ?? 0, slot, value, eventIds: history.samples.at(-1)?.eventIds ?? [] }] };
}