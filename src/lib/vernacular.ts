// Living vernacular: how a settlement's inscribed name is actually said now. Derived at read time
// from real lineage depth (kin.generation) of living residents; never saved, never rewrites layers.
// Drift magnitude and folk etymology both key off naming witnesses: residents present at the current inscription who are
// not yet elders. The latest layer is the anchor, so a fresh inscription is a new fixed point.
import { chronicleYear, type AmnesiacState, type CharacterCard, type Community } from './amnesiac';
import { arrivalTickOf, kinAge, kinOf } from './kinship';
import { hash } from './library';
import { GRAMMARS, SCHEMA_KINDS, schemaWeights, type SchemaKind } from './schemas';

export const ELDER_AGE = 55;
/** Grace after inscription during which an arrival still counts as having heard the naming. */
export const WITNESS_GRACE_TICKS = 12;

export interface Vernacular {
  inscribed: string; spoken: string; drift: number; witnessShare: number; meanGeneration: number; witnesses: number;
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

const namedTickOf = (g: Community) => g.naming?.layers.at(-1)?.tick ?? g.foundedTick ?? 0;

/** Present at the current inscription: born by then, or arrived within the grace window. Unknown arrival counts as present. */
function presentAtNaming(c: CharacterCard, namedTick: number): boolean {
  if (c.kin?.bornYear !== undefined) return c.kin.bornYear <= chronicleYear(namedTick);
  const arrival = arrivalTickOf(c);
  return arrival === undefined || arrival <= namedTick + WITNESS_GRACE_TICKS;
}

/** Living, present at the naming, and not yet an elder. */
export function namingWitnesses(s: AmnesiacState, g: Community): CharacterCard[] {
  const t = namedTickOf(g);
  return g.residents.map(id => s.characters.find(c => c.id === id))
    .filter((c): c is CharacterCard => !!c && c.diedAt === undefined && presentAtNaming(c, t) && kinAge(c, s) < ELDER_AGE);
}

/** Continuous drift: 0 while every living resident witnessed the naming, rising as non-witnesses of deeper lineage replace them. Always in [0, 1). */
export function vernacularDrift(s: AmnesiacState, g: Community) {
  const living = g.residents.map(id => s.characters.find(c => c.id === id)).filter(c => !!c && c.diedAt === undefined);
  const witnesses = namingWitnesses(s, g).length;
  if (!living.length) return { drift: 0, witnessShare: 1, meanGeneration: 0, witnesses };
  const gens = living.map(c => kinOf(c!).generation);
  const witnessShare = Math.min(1, witnesses / living.length);
  const meanGeneration = gens.reduce((a, b) => a + b, 0) / living.length;
  return { drift: (1 - witnessShare) * (1 - 1 / (1 + meanGeneration)), witnessShare, meanGeneration, witnesses };
}

export function livingVernacular(s: AmnesiacState, g: Community): Vernacular | undefined {
  const inscribed = g.naming?.layers.at(-1)?.name ?? g.name;
  if (!inscribed) return undefined;
  const { drift, witnessShare, meanGeneration, witnesses } = vernacularDrift(s, g);
  const steps = Math.floor(drift * (RULES.length + 1));
  let spoken = inscribed; const applied: string[] = [];
  for (const [label, rule] of RULES) {
    if (applied.length >= steps) break;
    const next = rule(spoken);
    if (next !== spoken && next.length >= 3) { spoken = next; applied.push(label); }
  }
  const base: Vernacular = { inscribed, spoken, drift, witnessShare, meanGeneration, witnesses, applied };
  // Folk reading only once no active witness of the current naming remains and the sound has moved.
  if (witnesses > 0 || spoken === inscribed) return base;
  const w = schemaWeights(s, g);
  const schema = [...SCHEMA_KINDS].sort((a, b) => w[b] - w[a] || a.localeCompare(b))[0]!;
  const gr = GRAMMARS[schema];
  const agent = gr.agent[(hash(`${g.id}#folk#${spoken}`) >>> 0) % gr.agent.length]!;
  return { ...base, folk: { schema, agent, mechanism: gr.mechanism, resolution: gr.resolution } };
}
