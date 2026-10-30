// Bartlett schema engine. When a practice has no recorded origin, a community does not invent at
// random: it rationalizes the gap through causal grammars it already holds. Each schema is a grammar
// (agent, mechanism, resolution, vocabulary, template), not a content category. The four Bartlett
// transformations run in order — omission, conventionalization, causal rationalization, importation.
// Pure and deterministic; nothing is saved. Imports draw only from world entities (residents,
// buildings, customs), never from the conversation archive, so speech cannot become folklore.
import { hash } from './library';
import type { AmnesiacState, CharacterCard, Community } from './amnesiac';
import { culturalPressure, type Culture } from './culture';
import { capacitiesOf } from './niche';
import { composeDepths } from './depth-engine';

export type SchemaKind = 'ecological' | 'contractual' | 'purifying' | 'lineage';
export interface CausalGrammar {
  kind: SchemaKind; agent: string[]; mechanism: string; resolution: string; vocabulary: string[];
  template: (practice: string, agent: string, imported: string) => string;
}
export const GRAMMARS: Record<SchemaKind, CausalGrammar> = {
  ecological: { kind: 'ecological', agent: ['the land', 'the water', 'the beasts of the ground'], mechanism: 'the land answers what is given or withheld', resolution: 'balance is restored',
    vocabulary: ['soil', 'rain', 'growth', 'season', 'yield'],
    template: (p, a, i) => `${p} because ${a} gives back what it is given; ${i} kept the yield coming that way` },
  contractual: { kind: 'contractual', agent: ['the reckoning', 'the old reckoning', 'whoever keeps the count'], mechanism: 'every act is owed against a debt', resolution: 'the debt is paid down',
    vocabulary: ['debt', 'due', 'count', 'measure', 'pledge'],
    template: (p, a, i) => `${p} as a payment owed to ${a}; ${i} were the ones who first fell due, and the debt never closed` },
  purifying: { kind: 'purifying', agent: ['a taint', 'what comes in with strangers', 'the rot'], mechanism: 'uncleanness passes by touch and threshold', resolution: 'the taint is kept out',
    vocabulary: ['clean', 'threshold', 'smoke', 'ward', 'rot'],
    template: (p, a, i) => `${p} to keep out ${a}; since ${i}, nothing unclean crosses that way` },
  lineage: { kind: 'lineage', agent: ['the founders', 'the first families', 'the dead of this place'], mechanism: 'what the ancestors did binds their heirs', resolution: 'the line is honoured',
    vocabulary: ['blood', 'founder', 'heir', 'grave', 'name'],
    template: (p, a, i) => `${p} because ${a} did so, and ${i} would think us strangers to them otherwise` },
};
export const SCHEMA_KINDS = Object.keys(GRAMMARS) as SchemaKind[];
export type Transformation = 'omission' | 'conventionalization' | 'causal rationalization' | 'importation';
export interface Rationalization {
  primary: SchemaKind; secondary: SchemaKind; weights: Record<SchemaKind, number>;
  practice: string; omitted: string[]; imported: string; claim: string; transformations: Transformation[];
}

/** Schema weights from a community's values and grievances; not a lookup of culture names. */
export function schemaWeights(s: AmnesiacState, g: Community): Record<SchemaKind, number> {
  const c: Culture = g.culture ?? culturalPressure(s, g);
  const v = (k: keyof Culture) => c[k] ?? 0;
  const seed = (k: SchemaKind) => ((hash(`${g.id}#schema#${k}`) >>> 0) % 100) / 200;
  const raw: Record<SchemaKind, number> = {
    ecological: 1 + v('openness') * 0.4 + v('thrift') * 0.2 + seed('ecological'),
    contractual: 1 + v('order') * 0.4 + v('thrift') * 0.3 + (g.resentment ?? 0) * 0.15 + seed('contractual'),
    purifying: 1 + v('piety') * 0.5 - v('openness') * 0.3 + seed('purifying'),
    lineage: 1 + v('martial') * 0.3 + v('order') * 0.2 - v('openness') * 0.2 + (g.residents.length > 8 ? 0.3 : 0) + seed('lineage'),
  };
  const foundations = g.customs.flatMap(c => c.atomic ? [c.atomic] : []);
  for (const a of foundations) for (const k of SCHEMA_KINDS) raw[k] += a.weights[k] / Math.max(1, foundations.length);
  const depth = composeDepths(g.atomic?.history);
  if (depth.firstCauseDepth >= 5 && depth.type === 'cascading') { raw.purifying *= 1.25; raw.lineage *= 1.25; }
  const floor = Object.fromEntries(SCHEMA_KINDS.map(k => [k, Math.max(0.05, raw[k])])) as Record<SchemaKind, number>;
  const sum = SCHEMA_KINDS.reduce((a, k) => a + floor[k], 0);
  return Object.fromEntries(SCHEMA_KINDS.map(k => [k, Math.round(floor[k] / sum * 100) / 100])) as Record<SchemaKind, number>;
}

const ODD = /\b(dry|dried|odd|strange|little|small|old|green|grey|gray|white|black|red|three|seven|twice|always|every)\s+/g;
/** Strip the question frame and turn the practice into a first-person-plural clause. */
export function practiceClause(question: string): string {
  const t = question.toLowerCase().replace(/[’‘]/g, "'").replace(/[?.!]+$/, '').trim();
  const m = t.match(/^(?:why|how come)\s+(?:do|does|did|must|should)?\s*(?:you|we|people|everyone|folk)(?: here| all)?\s+(.+)$/);
  return (m?.[1] ?? t.replace(/^(why|how come)\s+/, '')).replace(/\byour\b/g, 'our').trim();
}

export function rationalizePractice(s: AmnesiacState, c: CharacterCard, question: string, individual = false): Rationalization | undefined {
  const g = (s.world?.communities ?? []).find(x => x.id === c.communityId);
  if (!g) return undefined;
  const weights = schemaWeights(s, g);
  if (individual) {
    const cap = capacitiesOf(c);
    const tilt: Record<SchemaKind, number> = { ecological: cap.cunning + cap.plasticity, contractual: cap.scruple, purifying: cap.scruple - cap.plasticity, lineage: cap.brawn - cap.plasticity };
    for (const kind of SCHEMA_KINDS) weights[kind] *= Math.max(0.25, 1 + tilt[kind] * 0.15);
    const total = SCHEMA_KINDS.reduce((sum, kind) => sum + weights[kind], 0);
    for (const kind of SCHEMA_KINDS) weights[kind] /= total;
  }
  const ranked = [...SCHEMA_KINDS].sort((a, b) => weights[b] - weights[a] || a.localeCompare(b));
  const primary = ranked[0], secondary = ranked[1];
  if (!primary || !secondary) return undefined;
  const grammar = GRAMMARS[primary];
  const raw = practiceClause(question);
  if (!raw || raw.split(' ').length < 2) return undefined;
  // 1. Omission: unfamiliar specifics fall away in retelling.
  const omitted = [...raw.matchAll(ODD)].flatMap(x => x[1] ? [x[1]] : []);
  const practice = raw.replace(ODD, '').replace(/\s+/g, ' ').trim();
  // 2. Conventionalization: the agent is phrased in the dominant schema's vocabulary.
  const agent = grammar.agent[(hash(`${g.id}#${practice}#agent`) >>> 0) % grammar.agent.length];
  if (!agent) return undefined;
  // 4. Importation (computed before rendering): a real local name, never conversational speech.
  const imported = importLocal(s, g, c, primary, practice);
  // 3. Causal rationalization: the grammar's template closes the broken warrant.
  const claim = `We ${grammar.template(practice, agent, imported)}`;
  return { primary, secondary, weights, practice, omitted, imported, claim,
    transformations: ['omission', 'conventionalization', 'causal rationalization', 'importation'] };
}

// Importation carries the teller's voice: seeds include the teller's id, so neighbours diverge
// while each person retells the same way. Contractual tellers may blame a resented neighbour.
function importLocal(s: AmnesiacState, g: Community, c: CharacterCard, kind: SchemaKind, practice: string): string {
  const pick = <T,>(xs: T[], seed: string) => xs[(hash(seed) >>> 0) % xs.length];
  const named = (id: string) => [...(s.characters.find(x => x.id === id)?.entries ?? [])].reverse().find(e => e.field === 'Name')?.value;
  const rivalId = kind === 'contractual' ? Object.entries(c.bonds ?? {}).filter(([id, v]) => v < 0 && id !== c.id).sort((a, b) => a[1] - b[1])[0]?.[0] : undefined;
  const rival = rivalId ? named(rivalId) : undefined;
  if (rival && (hash(`${c.id}#${practice}#rival-cite`) >>> 0) % 2 === 0) return `${rival.split(' ')[0]}'s kin`;
  if (kind === 'lineage' || kind === 'contractual') {
    const names = g.residents.filter(id => id !== c.id).map(named).filter((x): x is string => !!x);
    const founder = names.length ? pick(names, `${g.id}#${c.id}#${practice}#founder`) : undefined;
    if (founder) return kind === 'lineage' ? `old ${founder.split(' ')[0]}'s people` : `${founder.split(' ')[0]}'s kin`;
  }
  const built = s.world?.buildings?.filter(b => b.communityId === g.id && b.completedTick !== undefined) ?? [];
  const b = built.length ? pick(built, `${g.id}#${c.id}#${practice}#import`) : undefined;
  if (b) return kind === 'purifying' ? `the ${b.name} was raised` : `the folk of the ${b.name}`;
  return kind === 'purifying' ? `${g.name} was first settled` : `the first settlers of ${g.name}`;
}

export const SCHEMA_LABEL: Record<SchemaKind, string> = { ecological: 'land-answering', contractual: 'debt-reckoning', purifying: 'taint-warding', lineage: 'ancestral' };
