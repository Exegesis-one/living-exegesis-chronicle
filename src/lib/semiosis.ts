// Peircean semiosis: a myth is a chain where each interpretant becomes the next sign's object.
// One recursive rule (sign-type × schema orientation) generates any myth; nothing is looked up
// from a story catalogue. Claims are derived on demand and never saved.
import { hash } from './library';
import type { AmnesiacState, Community } from './amnesiac';
import { GRAMMARS, SCHEMA_KINDS, schemaWeights, type SchemaKind } from './schemas';

export type SignType = 'icon' | 'index' | 'symbol';
export type InterpretantKind = 'affect' | 'practice' | 'institution' | 'identity';
export interface SignRelation { depth: number; object: string; sign: string; signType: SignType; interpretant: string; kind: InterpretantKind; schema: SchemaKind }

export interface CommunityClaim {
  id: string; settlementId: string; claim: string;
  claimType: 'identity' | 'origin' | 'practice' | 'relationship' | 'territory' | 'cosmology';
  schemaId: SchemaKind; provenance: 'direct_observation' | 'schema_rationalization' | 'inherited' | 'inter_settlement';
  warrantIntact: boolean; originalBasis?: string; generationDepth: number; linkedEntityIds: string[]; confidence: number;
}

/** Ticks per remembered generation of a settlement. */
export const GENERATION_TICKS = 240;
const KIND_ORDER: InterpretantKind[] = ['affect', 'practice', 'institution', 'identity'];
const AFFECT: Record<SchemaKind, string> = { ecological: 'endurance', contractual: 'grievance', purifying: 'shame', lineage: 'pride' };

function form(type: SignType, object: string, kind: InterpretantKind, schema: SchemaKind): { sign: string; interpretant: string } {
  const grammar = GRAMMARS[schema];
  const agent = grammar.agent[hash(object) % grammar.agent.length] ?? grammar.mechanism;
  const o = object.replace(/[.]$/, '');
  const sign = type === 'icon' ? `${o} is like the mark ${agent} left` : type === 'index' ? `${o} came because ${agent} willed it` : `${o} is what we name ourselves by`;
  const interpretant = kind === 'affect' ? `${AFFECT[schema]} at ${o}` : kind === 'practice' ? `we keep a custom against ${o}` : kind === 'institution' ? `the eldest hold the custom of ${o}` : `we are the people of ${o}`;
  return { sign, interpretant };
}

/** Bounded, deterministic myth chain from a material event and a community's schema weights. */
export function generateMythChain(event: string, weights: Record<SchemaKind, number>, seed: number, depth = 4): SignRelation[] {
  const ranked = [...SCHEMA_KINDS].sort((a, b) => (weights[b] ?? 0) - (weights[a] ?? 0) || a.localeCompare(b));
  const out: SignRelation[] = [];
  let object = event;
  for (let i = 0; i < Math.max(1, Math.min(depth, 8)); i++) {
    const h = hash(`${seed}#semiosis#${i}#${object}`);
    const schema = ranked[(h % 4) < 3 ? 0 : 1] ?? 'ecological';
    const signType: SignType = (['index', 'icon', 'symbol'] as const)[i === 0 ? 0 : h % 3] ?? 'symbol';
    const kind = i === Math.max(1, Math.min(depth, 8)) - 1 ? 'identity' : KIND_ORDER[Math.min(i, 2)] ?? 'institution';
    const { sign, interpretant } = form(signType, object, kind, schema);
    out.push({ depth: i, object, sign, signType, interpretant, kind, schema });
    object = interpretant.replace(/^.* (?:at|against|of) /, ''); // the interpretant's content grounds the next sign
  }
  return out;
}

const occupation = (s: AmnesiacState, id: string) => s.characters.find(c => c.id === id)?.entries.find(e => e.field === 'Occupation')?.value?.toLowerCase();

/** Identity crystallizes when one production dominates for ≥3 generations (≥50% labour or ≥60% buildings). */
export function crystallizeIdentity(s: AmnesiacState, g: Community): CommunityClaim[] {
  const generations = Math.floor(((s.world?.ticks ?? 0) - (g.foundedTick ?? 0)) / GENERATION_TICKS);
  if (generations < 3) return [];
  const jobs = g.residents.filter(id => s.characters.some(c => c.id === id && c.diedAt === undefined)).map(id => occupation(s, id)).filter((x): x is string => !!x);
  const built = (s.world?.buildings ?? []).filter(b => b.communityId === g.id).map(b => (b.use ?? b.kind).toLowerCase());
  const count = (xs: string[]) => xs.reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map<string, number>());
  const [job, jn] = [...count(jobs)].sort((a, b) => b[1] - a[1])[0] ?? ['', 0];
  const [use, un] = [...count(built)].sort((a, b) => b[1] - a[1])[0] ?? ['', 0];
  const labour = jobs.length ? jn / jobs.length : 0, share = built.length ? un / built.length : 0;
  const basis = labour >= 0.5 ? job : share >= 0.6 ? use : '';
  if (!basis) return [];
  const w = schemaWeights(s, g);
  const chain = generateMythChain(`the ${basis} work`, w, hash(g.id), 4);
  const top = chain.at(-1);
  if (!top) return [];
  const holders = s.characters.filter(c => c.communityId === g.id && c.diedAt === undefined && occupation(s, c.id) === basis).map(c => c.id);
  const makers = (s.world?.buildings ?? []).filter(b => b.communityId === g.id && (b.use ?? b.kind).toLowerCase() === basis).map(b => b.builderId);
  const linked = [...new Set([...holders, ...makers])].filter(id => s.characters.some(c => c.id === id && c.diedAt === undefined));
  const intact = linked.length > 0;
  return [{ id: `${g.id}#identity#${basis}`, settlementId: g.id, claim: top.interpretant, claimType: 'identity', schemaId: top.schema,
    provenance: intact ? 'direct_observation' : 'schema_rationalization', warrantIntact: intact, originalBasis: basis,
     generationDepth: generations, linkedEntityIds: linked,
    confidence: Math.min(0.95, 0.5 + Math.max(labour, share) * 0.4 + Math.min(generations, 6) * 0.03) }];
}
