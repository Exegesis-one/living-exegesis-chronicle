// How a world's living things reproduce, as a CAUSAL RECORD of its descent rather than a label.
// The origin of exchange (sex) is run by organism-lineage.ts on the world's own substrate (its glob
// cascade): a Muller's-ratchet / DNA-repair trigger, so exchange appears where the IAS makes damage
// pay for it and stays out where it does not. What that leaves is the share of the population that
// still reproduces by exchange at the end (`competence`). Tony's rules, built from it:
//  - two sexes (two mating types: Hurst & Hamilton 1992; anisogamy is not modelled);
//  - clones are identical at first, with differences only by mutation (like plants);
//  - where the two coexist the clones are a THIRD sex;
//  - family bonds are by choice (not built here).
// The thresholds below (>= 0.8 of the population exchanging = sexual, < 0.05 = clonal, between = mixed)
// are this engine's own posits, not research. Pure and deterministic.
import './sapient-body'; // load order: breaks an init cycle through free-attributes
import type { Cascade } from './glob-cascade';
import { biology, type Biology } from './organism-lineage';
import { fillFree, type Filled } from './free-attributes';
import { readWorld } from './caf/world-reading';
import type { DescentRecord, DescentWorld } from './descent-types';
import { hash } from './library';
import type { Need } from './caf/telos';

export type ReproMode = 'clonal' | 'sexual' | 'mixed';
export type Sex = 'female' | 'male' | 'clone';
export const SEXUAL_AT = 0.8, CLONAL_BELOW = 0.05;
export interface Reproduction {
  mode: ReproMode; sexes: Sex[]; cloneShare: number; competence: number;
  origin?: { first: number; established?: number };
  damage: number; why: string;
  /** What the hidden goals asked of reproduction and how the history answered (held, or read another way). */
  accommodations: string[];
  /** Attributes the history leaves open (how the young are born, what covers the body), filled with the goals' cues only where nothing established refuses them. */
  free: Filled[];
  record: DescentRecord;
}

export function reproductionOf(world: DescentWorld, cascade: Cascade, goalNeeds: readonly Need[] = [], bio: Biology = biology(world.seed, cascade)): Reproduction {
  // The people are of the sapient lineage: where the radiation recorded that lineage as exchanging (or not), that settles whether its people have sexes; the world's share only says how many of them are clones.
  const line = world.radiation?.nodes.find(n => n.id === world.radiation.sapientId);
  const competence = bio.final.competence, cloneShare = line?.exchange === false ? 1 : line?.exchange === true && competence < CLONAL_BELOW ? 0.05 : 1 - competence;
  const mode: ReproMode = line?.exchange === false ? 'clonal' : line?.exchange === true ? (competence >= SEXUAL_AT ? 'sexual' : 'mixed') : competence >= SEXUAL_AT ? 'sexual' : competence < CLONAL_BELOW ? 'clonal' : 'mixed';
  const sexes: Sex[] = mode === 'clonal' ? ['clone'] : mode === 'sexual' ? ['female', 'male'] : ['female', 'male', 'clone'];
  const o = bio.origin;
  const why = `exchange ${o ? `first appeared in generation ${o.first}${o.established !== undefined ? ` and took hold in generation ${o.established}` : ' but never took hold'}` : 'never appeared'}, under a damage rate of ${bio.env.baseDamage.toFixed(3)} per locus per division; ${(competence * 100).toFixed(0)}% of the population still exchanges at the end, so this world is ${mode}${mode === 'mixed' ? ': two sexes and a third, the clones' : mode === 'sexual' ? ': two sexes' : ': every one is a clone, identical at first and different only by mutation'}`;
  const accommodations: string[] = [];
  if (goalNeeds.includes('paired-kin') && mode === 'clonal') accommodations.push('a goal asked for descent from two; this world has none, so it is read as descent along a clone line');
  if (goalNeeds.includes('clone-line') && mode === 'sexual') accommodations.push('a goal asked for descent from one; every one here is born of two, so it is read as descent from two');
  const body = world.body;
  const suggestions: Record<string, string> = goalNeeds.includes('egg-laying') ? { birth: 'egg-clutch' } : {};
  const free = body ? fillFree(world.seed, undefined, { world: readWorld(world.pav), body, pav: world.pav }, suggestions, ['birth', 'cover']) : [];
  for (const f of free) if (f.telosRefused) accommodations.push(`a goal suggested ${f.id} ${suggestions[f.id] ?? ''}; refused: ${f.telosRefused}`);
  const record: DescentRecord = { id: 'reproduction:mode', parents: [world.origin.ancestor?.id ?? 'cell:gca', body?.ancestorId ?? 'cell:gca'], step: 162, domain: 'body', process: `reproduction by ${mode === 'mixed' ? 'exchange and cloning together' : mode === 'sexual' ? 'exchange' : 'cloning'}`, parts: ['template'],
    values: { competence, damage: bio.env.baseDamage }, reason: why };
  return { mode, sexes, cloneShare, competence, ...(o ? { origin: { first: o.first, ...(o.established !== undefined ? { established: o.established } : {}) } } : {}), damage: bio.env.baseDamage, why, accommodations, free, record };
}

/** The sex of one person, and for a clone how many mutations it carries from its line's founder. Deterministic in the person's id. */
export function sexOfPerson(r: Reproduction, personId: string): { sex: Sex; mutations?: number } {
  const h = hash(`${personId}:sex`), u = (h % 1000) / 1000;
  if (r.mode === 'clonal' || (r.mode === 'mixed' && u < r.cloneShare)) return { sex: 'clone', mutations: Math.floor(((h >>> 10) % 1000) / 1000 * 4) };
  return { sex: ((h >>> 20) & 1) ? 'male' : 'female' };
}
