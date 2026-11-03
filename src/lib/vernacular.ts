// Living vernacular: how a settlement's inscribed name is actually said now. Derived at read time
// from real lineage depth (kin.generation) of living residents; never saved, never rewrites layers.
import type { AmnesiacState, Community } from './amnesiac';
import { kinOf } from './kinship';
import { hash } from './library';
import { GRAMMARS, SCHEMA_KINDS, schemaWeights, type SchemaKind } from './schemas';

export interface Vernacular {
  inscribed: string; spoken: string; drift: number; founderShare: number; meanGeneration: number;
  applied: string[]; folk?: { schema: SchemaKind; agent: string; mechanism: string; resolution: string };
}

/** Ordered sound changes; each only counts when it actually alters the sound. */
const RULES: [string, (w: string) => string][] = [
  ['compound fusion', w => w.replace(/-/g, '').replace(/^(.)(.*)$/, (_, a: string, b: string) => a + b.toLowerCase())],
  ['doubled sounds simplified', w => w.replace(/([a-z])\1/gi, '$1')],
  ['clusters reduced', w => w.replace(/([^aeiouy\s])([^aeiouy\s])([^aeiouy\s])/gi, '$1$3')],
  ['weak vowels levelled', w => w.replace(/(?<=\w{3})[aiou](?=[^aeiouy]+$)/i, 'e')],
  ['final sound worn away', w => w.length > 4 ? w.replace(/[^aeiouy]$/i, '') : w],
];

/** Continuous drift: 0 while every living resident is a founder, rising as descendants of deeper generations replace them. */
export function vernacularDrift(s: AmnesiacState, g: Community) {
  const living = g.residents.map(id => s.characters.find(c => c.id === id)).filter(c => !!c && c.diedAt === undefined);
  if (!living.length) return { drift: 0, founderShare: 1, meanGeneration: 0, founders: 0 };
  const gens = living.map(c => kinOf(c!).generation);
  const founders = gens.filter(n => n === 0).length;
  const founderShare = founders / living.length;
  const meanGeneration = gens.reduce((a, b) => a + b, 0) / living.length;
  return { drift: (1 - founderShare) * (1 - 1 / (1 + meanGeneration)), founderShare, meanGeneration, founders };
}

export function livingVernacular(s: AmnesiacState, g: Community): Vernacular | undefined {
  const inscribed = g.naming?.layers.at(-1)?.name ?? g.name;
  if (!inscribed) return undefined;
  const { drift, founderShare, meanGeneration, founders } = vernacularDrift(s, g);
  const steps = Math.floor(drift * (RULES.length + 1));
  let spoken = inscribed; const applied: string[] = [];
  for (const [label, rule] of RULES) {
    if (applied.length >= steps) break;
    const next = rule(spoken);
    if (next !== spoken && next.length >= 3) { spoken = next; applied.push(label); }
  }
  const base: Vernacular = { inscribed, spoken, drift, founderShare, meanGeneration, applied };
  // Folk reading only once no living founder carries the naming generation and the sound has moved.
  if (founders > 0 || spoken === inscribed) return base;
  const w = schemaWeights(s, g);
  const schema = [...SCHEMA_KINDS].sort((a, b) => w[b] - w[a] || a.localeCompare(b))[0]!;
  const gr = GRAMMARS[schema];
  const agent = gr.agent[(hash(`${g.id}#folk#${spoken}`) >>> 0) % gr.agent.length]!;
  return { ...base, folk: { schema, agent, mechanism: gr.mechanism, resolution: gr.resolution } };
}
