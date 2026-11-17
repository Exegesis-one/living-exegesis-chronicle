// Authoritative bounded generative run. This is a simulation with explicit engine hypotheses,
// not a claim to reproduce all real physics or all possible biological/cultural evolution.
import type { AmnesiacState } from './amnesiac';
import { worldSeedOf } from './community-text';
import { planetaryAffordanceOf } from './planetary-affordance';
import { globCascade } from './glob-cascade';
import { deriveLECA } from './leca';
import { radiateClades, RADIATE } from './trophic-fork';
import { carryingOf, viableChannels } from './signal-channels';
import { phonemeLineage } from './phoneme-lineage';
import { reproductionOf } from './reproduction';
import { biology } from './organism-lineage';
import { readMilestones } from './milestones';
import { synthesizeTelos } from './telos-synthesis';
import { evolveCulture } from './evolved-culture';
import type { DescentWorld } from './descent-types';

export function buildEvolutionaryWorld(s: AmnesiacState, native = false): DescentWorld {
  const seed = worldSeedOf(s), pav = planetaryAffordanceOf(s, native), cascade = globCascade(seed, pav), origin = deriveLECA(cascade), bio = biology(seed, cascade);
  const radiation = origin.ancestor ? radiateClades(origin.ancestor, cascade, 160, 1600, pav, bio) : { nodes: [], records: [], faults: ['Ecology cannot begin without an enclosed inherited ancestor.'] };
  let world: DescentWorld = { version: 1, seed, pav, origin, radiation, tools: [], lexicon: [], episodes: [], games: [], records: [...origin.chemistry.records, ...origin.records, ...radiation.records], faults: [...origin.faults, ...radiation.faults] };
  const descendant = radiation.nodes.find(n => n.id === radiation.sapientId);
  if (!descendant) return world;
  const t = descendant.traits, carrying = carryingOf(pav);
  // Anatomy is now an inherited quantitative constraint, not an unrelated FAUNA_SLOTS draw.
  // These anatomical thresholds are our own broad functional posits, not Earth research.
  const apparatus = { jaw: t.ingestion > 0.2, lips: t.flexibility > 0.45, tongueTip: t.manipulation > 0.5,
    tongueBody: t.ingestion > 0.35, softPalate: t.flexibility > 0.55 };
  const mouth = apparatus.lips ? 'teeth' as const : apparatus.tongueTip ? 'beak' as const : 'mandible' as const;
  const rearing = t.cohesion > 0.5 ? 'provisioned' as const : 'self-feeding' as const;
  const anatomy = { mouth, rearing, apparatus, hands: t.manipulation > 0.35, darkSight: !carrying.sight && t.sensing > 0.35 };
  const channels = viableChannels(anatomy, carrying);
  const body = { ...anatomy, ancestorId: descendant.id, rejected: [], settled: channels.length > 0, channels,
    sightBy: carrying.sight ? carrying.why.sight : 'Selected gradient-sensitive receptors track nearby thermal and contact differences.' };
  world = { ...world, body, records: [...world.records, { id: 'body:derived', parents: [descendant.id], step: 161, domain: 'body', process: 'inherited coordinated sensorimotor body', parts: descendant.parts, values: { ...t }, reason: 'Uptake, flexibility, sensing, retention and manipulators are inherited from the selected ingestor; no independent body is posited.' }] };
  // How the living things reproduce comes from the origin of exchange on this world's own substrate; the hidden goals only cue what the history leaves open.
  // The milestone telos, read from what actually descended (milestones.ts): recorded so the replay and the lab can show where the world got to.
  const ms = readMilestones(world, cascade);
  world = { ...world, records: [...world.records, { id: 'telos:milestones', parents: [world.origin.ancestor?.id ?? 'cell:gca'], step: 163, domain: 'ecology', process: 'milestone telos read from the descent', parts: ['template'],
    values: Object.fromEntries(ms.map(m => [m.id, m.progress])), reason: ms.map(m => `${m.id}: ${m.met ? 'reached' : 'NOT reached'} (${m.detail})`).join('; ') }] };
  const repro = reproductionOf(world, cascade, synthesizeTelos(cascade.bioSeed.id, pav).needs, bio);
  world = { ...world, reproduction: repro, records: [...world.records, repro.record] };
  if (!channels.length) return { ...world, faults: [...world.faults, 'Selected anatomy has no carrying contrast channel.'] };
  const signals = phonemeLineage(`${seed}:${descendant.id}`, body, pav, channels, undefined, RADIATE.rich ? 120 : 60, RADIATE.rich ? Math.round(radiation.nodes.filter(n => n.extinctAt === undefined && n.niche !== 'virus' && n.niche !== 'microbe').length / 4) : 0);
  const signalRecords: DescentWorld['records'] = signals.lineage.nodes.map(n => ({ id: `signal:${n.id}`, parents: [n.parent ? `signal:${n.parent}` : 'body:derived'],
    step: n.generation, domain: 'usage', process: n.change, parts: ['template', 'tether'], values: { fitness: n.fitness.score },
    reason: 'Inherited sensorimotor contrasts vary, retain distinct functions and pay carrying and effort costs; rejected variants remain in the lineage.' }));
  return evolveCulture({ ...world, signals, records: [...world.records, ...signalRecords] });
}