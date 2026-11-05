// Compositional trades: a way of living exists only as [a lineage that actually lives in reach] ×
// [a physical operation its mechanical regime affords] × [the use the lineage already serves].
// Nothing here is a list of jobs: the operation vocabulary is a floor of kinetic verbs, and the
// trade's name is the local species name (already dialect-coined by the natural history) plus the
// agent of that operation. No resource in reach → no trade. Pure and deterministic.
import { hash } from './library';
import type { Material } from './livelihood';
import type { MechanicalRegime } from './materials-science';

/** Kinetic operations each mechanical regime affords (agent noun, process noun, tool, workplace). */
export const OPERATIONS: Record<MechanicalRegime, [agent: string, process: string, tool: string, place: string][]> = {
  brittle: [['cracker', 'cracking', 'anvil stone and hammerstone', 'cracking floor'], ['knapper', 'knapping', 'antler billet and pressure flaker', 'knapping floor']],
  granular: [['thresher', 'threshing', 'jointed flail and winnowing tray', 'threshing floor'], ['grinder', 'grinding', 'saddle quern and rubbing stone', 'quern house']],
  fibrous: [['stripper', 'stripping', 'bone stripping comb and soaking trough', 'retting pond'], ['twiner', 'twining', 'drop spindle and twining board', 'twining shed']],
  plastic: [['kneader', 'kneading', 'kneading board and wetting bowl', 'kneading yard'], ['moulder', 'moulding', 'wooden moulds and smoothing paddle', 'moulding shed']],
  viscous: [['renderer', 'rendering', 'rendering pot and skimming ladle', 'rendering hearth'], ['smoker', 'smoking', 'smoke racks and slow-fire pit', 'smokehouse']],
  fluid: [['churner', 'churning', 'plunge churn and settling pans', 'churning room'], ['skimmer', 'skimming', 'shallow pans and horn skimmer', 'cool room']],
};
const AGENTS = new Map(Object.entries(OPERATIONS).flatMap(([regime, ops]) => ops.map(o => [o[0], { regime: regime as MechanicalRegime, op: o }] as const)));

export interface LocalResource { id: string; name: string; value: string; kind: string; regime?: MechanicalRegime | undefined }
export interface ComposedTrade { trade: string; sourceId: string; regime: MechanicalRegime; gathers: Material[]; kit: string; building: string; detail: string }

/** What the worked matter becomes, read from the regime and the use the lineage already serves. */
function gathersOf(regime: MechanicalRegime, value: string, kind: string): Material[] {
  if (value === 'timber') return ['timber'];
  if (value === 'fibre') return ['fleece'];
  if (value === 'pigment') return ['herbs'];
  if (value === 'milk' || regime === 'granular') return ['grain'];
  if (regime === 'viscous') return kind === 'fauna' ? ['meat'] : ['herbs'];
  if (regime === 'fibrous') return kind === 'fauna' ? ['pelt'] : ['herbs'];
  return kind === 'fauna' ? ['meat'] : ['herbs'];
}

/** Uses that open composed work. Racing and narcotics stay with their socially gated trades. */
const WORKABLE = new Set(['food', 'fibre', 'timber', 'milk', 'pigment']);

export function composeTrade(r: LocalResource): ComposedTrade | undefined {
  if (!r.regime || !WORKABLE.has(r.value)) return undefined;
  const ops = OPERATIONS[r.regime];
  const [agent, process, tool, place] = ops[(hash(`op#${r.id}`) >>> 0) % ops.length]!;
  const species = r.name.trim().split(/\s+/).map(w => w[0]!.toUpperCase() + w.slice(1).toLowerCase()).join(' ');
  return {
    trade: `${species} ${agent}`, sourceId: r.id, regime: r.regime, gathers: gathersOf(r.regime, r.value, r.kind),
    kit: tool, building: `${r.name.toLowerCase()} ${place}`, detail: `with ${r.name.toLowerCase()} laid out for ${process}`,
  };
}

/** Every trade the lineages in reach afford; unique by name, ordered for determinism. */
export function composeTrades(resources: LocalResource[] | undefined): ComposedTrade[] {
  const out = new Map<string, ComposedTrade>();
  for (const r of resources ?? []) { const t = composeTrade(r); if (t && !out.has(t.trade.toLowerCase())) out.set(t.trade.toLowerCase(), t); }
  return [...out.values()].sort((a, b) => a.trade.localeCompare(b.trade));
}

/** Recover a saved composed trade's work from its own name (no world needed), or undefined. */
export function parseComposedTrade(trade: string): Omit<ComposedTrade, 'sourceId'> | undefined {
  const words = trade.trim().split(/\s+/); if (words.length < 2) return undefined;
  const hit = AGENTS.get(words[words.length - 1]!.toLowerCase()); if (!hit) return undefined;
  const species = words.slice(0, -1).join(' ').toLowerCase(), [, process, tool, place] = hit.op;
  return { trade, regime: hit.regime, gathers: gathersOf(hit.regime, 'food', 'flora'), kit: tool, building: `${species} ${place}`, detail: `with ${species} laid out for ${process}` };
}
