// Reproductive strategy of a lineage, read from its own traits and its world's physics.
// Sexual selection (Darwin 1871), costly signals (Zahavi 1975), r/K provisioning (MacArthur &
// Wilson 1967) and sensory drive (Endler 1992) motivate the shape; every number here is an
// uncalibrated engine posit. Pure and deterministic; computed once when a lineage arises.
import type { EcologicalNode, OrganismTraits, Repro } from './descent-types';
import type { PlanetaryAffordanceVector } from './planetary-affordance';
import { carryingOf } from './signal-channels';

export type MatingMode = 'budding' | 'broadcast' | 'vector' | 'courtship' | 'brood';
export type MatingChannel = 'current' | 'chemical' | 'sound' | 'sight' | 'touch';
export interface Mating {
  mode: MatingMode; channel: MatingChannel;
  /** Signal elaboration 0..1 (crests, plumes, resonators, scent pads). */ display: number;
  /** Provisioning per young 0..1 (seed stores, husks, pouches, brood care). */ investment: number;
  /** Young per bout 0..1; trades off against investment. */ fecundity: number;
  /** Net establishment term added to lineage quality, bounded to +-0.05. */ term: number;
  /** Lineage id where this mode+channel first arose (inherited, not re-invented). */ since: string;
  why: string;
}
type Pav = Pick<PlanetaryAffordanceVector, 'energyFlux' | 'fluidMedium' | 'fluidDensity' | 'dissipationRate'>;
const c01 = (n: number) => Math.max(0, Math.min(1, n));

/** Which channel a mate signal can travel in here. Only carried channels compete; the lineage's
 * own capacities break the tie. Dense, slow-dissipating media hold scent plumes longer. */
function channelOf(t: OrganismTraits, pav: Pav): MatingChannel {
  const carry = carryingOf(pav);
  const dense = pav.fluidDensity === 'deep-abyssal' || pav.fluidDensity === 'dense-supercritical' || pav.fluidDensity === 'shallow-marine';
  const slow = pav.dissipationRate !== 'rapid-weathering' || pav.fluidMedium === 'viscous-hydrocarbon';
  const score: [MatingChannel, number][] = [
    ['sight', carry.sight ? t.sensing * (0.6 + t.branching) : -1],
    ['sound', carry.sound ? t.sensing * 0.5 + t.mobility * 0.5 * (dense ? 1.2 : 0.8) : -1],
    ['chemical', (dense ? 0.35 : 0.15) + (slow ? 0.15 : 0) + t.harvest * 0.1],
    ['touch', t.manipulation * 0.8 + t.cohesion * 0.2],
  ];
  return score.sort((a, b) => b[1] - a[1])[0]![0];
}

/** What the lineage's own history and its living neighbours settle (all optional: without it the strategy is read from traits and physics alone, as on old saves). `exchange`: it exchanges genes (the world's origin of exchange reached it); `repro`: its evolved reproductive loci; `carriers`: mobile eaters stand to carry gametes; `damage`: the world's damage rate, which exchange repairs (Muller 1964). */
export interface MatingContext { exchange?: boolean | undefined; repro?: Repro | undefined; carriers?: boolean | undefined; damage?: number | undefined }
export function matingOf(t: OrganismTraits, niche: EcologicalNode['niche'], pav: Pav, parent?: Mating, id = '', ctx?: MatingContext): Mating {
  if (ctx?.repro) return matingFrom(t, niche, pav, parent, id, ctx as MatingContext & { repro: Repro });
  const dense = pav.fluidDensity !== 'thin-gaseous';
  const scarcity = pav.energyFlux === 'low-geothermal' ? 1 : pav.energyFlux === 'chaotic-flaring' ? 0.7 : 0.35;
  let mode: MatingMode, channel: MatingChannel;
  if (niche === 'virus' || niche === 'microbe') { mode = 'budding'; channel = 'current'; }
  else if (niche === 'harvester' || t.mobility < 0.15) {
    // Sessile lines: cloned modules where cohesion+branching hold ground; gametes ride a dense medium;
    // otherwise they need a mobile carrier (animal-vector), which only pays once mobile eaters stand.
    mode = t.branching * t.cohesion > 0.12 ? 'budding' : dense ? 'broadcast' : 'vector';
    channel = mode === 'vector' ? 'chemical' : 'current';
  } else {
    channel = channelOf(t, pav);
    mode = t.memory * t.cohesion > 0.15 ? 'brood' : 'courtship';
  }
  const signalling = mode === 'courtship' || mode === 'brood' || mode === 'vector';
  const display = signalling ? c01((t.sensing + t.branching) / 2 * (channel === 'current' ? 0 : 1)) : 0;
  const investment = c01(mode === 'brood' ? (t.memory + t.cohesion) / 2 : (t.cohesion * 0.6 + t.size * 0.4));
  const fecundity = c01(1 - investment * 0.8);
  // Benefit: finding a mate and establishing young. Cost: display draws on the same finite energy.
  const find = mode === 'budding' ? 0.02 : mode === 'broadcast' ? (dense ? 0.03 : 0.005) * fecundity : (t.mobility + t.sensing) * 0.03;
  const establish = investment * 0.03 * (1 + scarcity);
  const cost = display * display * (0.01 + scarcity * 0.03) + investment * fecundity * 0.01;
  const term = Math.max(-0.05, Math.min(0.05, find + establish - cost - 0.02));
  const since = parent && parent.mode === mode && parent.channel === channel ? parent.since : id;
  const why = `${mode} by ${channel}: ${mode === 'budding' ? 'modules copy themselves where the body holds ground' : mode === 'broadcast' ? 'gametes ride a dense medium' : mode === 'vector' ? 'gametes need a carrier and a scent to draw it' : mode === 'brood' ? 'few young, carried and fed' : 'mates found by signal'}${display > 0.3 ? `; display elaborated where ${channel} carries` : ''}`;
  return { mode, channel, display, investment, fecundity, term, since, why };
}

/** Strategy from evolved loci. A lineage that does not exchange has no mates: no courtship, no carrier-borne gametes, no signal. Exchange pays where damage is high (repair) and costs finding a mate; display wins mates but is paid from the same energy; provisioning trades fecundity for the young's survival. */
function matingFrom(t: OrganismTraits, niche: EcologicalNode['niche'], pav: Pav, parent: Mating | undefined, id: string, ctx: MatingContext & { repro: Repro }): Mating {
  const { repro } = ctx, exchange = !!ctx.exchange, dense = pav.fluidDensity !== 'thin-gaseous';
  const scarcity = pav.energyFlux === 'low-geothermal' ? 1 : pav.energyFlux === 'chaotic-flaring' ? 0.7 : 0.35;
  let mode: MatingMode, channel: MatingChannel = 'current';
  if (niche === 'virus' || niche === 'microbe') mode = 'budding';
  else if (niche === 'harvester' || t.mobility < 0.15) {
    // Sessile: clones bud or cast spores; those that exchange cast gametes into a dense medium, lure a carrier where mobile eaters stand, or stay modular.
    if (!exchange) mode = repro.dispersal > 0.5 && dense ? 'broadcast' : 'budding';
    else mode = repro.dispersal < 0.35 && t.branching * t.cohesion > 0.12 ? 'budding' : ctx.carriers && repro.display >= 0.15 && !dense ? 'vector' : dense ? 'broadcast' : ctx.carriers ? 'vector' : 'broadcast';
    if (mode === 'vector') channel = 'chemical';
  } else {
    if (!exchange) mode = repro.provision >= 0.4 ? 'brood' : 'budding';
    else if (repro.provision >= 0.4) mode = 'brood';
    else mode = repro.dispersal > 0.6 && dense ? 'broadcast' : 'courtship';
    if (mode === 'brood' || mode === 'courtship') channel = channelOf(t, pav);
  }
  const mates = exchange && (mode === 'courtship' || mode === 'brood' || mode === 'vector');
  const display = mates && channel !== 'current' ? c01(repro.display) : 0;
  const investment = c01(repro.provision), fecundity = c01(1 - investment * 0.8);
  // Young per bout falls as provisioning rises, so provisioning pays with diminishing returns and costs energy: the optimum is inside the range and moves with scarcity.
  const find = mode === 'budding' ? 0.02 * (0.3 + fecundity) : mode === 'broadcast' ? (dense ? 0.03 : 0.005) * fecundity * (0.5 + repro.dispersal) : (t.mobility + t.sensing) * 0.03 * (0.5 + fecundity * 0.5) + (mates ? display * 0.04 : 0);
  const establish = 0.06 * (1 + scarcity) * (investment - 0.5 * investment * investment);
  const cost = display * display * (0.01 + scarcity * 0.03) + investment * (0.02 + 0.03 * scarcity) + repro.dispersal * 0.015 * (1 + scarcity);
  const exch = exchange ? Math.min(0.04, (ctx.damage ?? 0) * 0.5) - 0.01 : 0;
  const term = Math.max(-0.05, Math.min(0.05, find + establish + exch - cost - 0.02));
  const since = parent && parent.mode === mode && parent.channel === channel ? parent.since : id;
  const why = `${exchange ? 'exchanging' : 'cloning'}: ${mode}${channel === 'current' ? '' : ` by ${channel}`}${display > 0 ? `, display ${display.toFixed(2)}` : ''}${investment >= 0.3 ? `, young provisioned ${investment.toFixed(2)}` : ''}`;
  return { mode, channel, display, investment, fecundity, term, since, why };
}

/** The nearest ancestor (inclusive) carrying a mating reading; walks real parent edges only. */
const byCache = new WeakMap<readonly EcologicalNode[], Map<string, EcologicalNode>>();
export function ancestralMating(id: string | undefined, nodes: readonly EcologicalNode[]): EcologicalNode | undefined {
  let by = byCache.get(nodes); if (!by) { by = new Map(nodes.map(n => [n.id, n])); byCache.set(nodes, by); }
  const memo = foundCache.get(nodes) ?? new Map<string, EcologicalNode | undefined>(); foundCache.set(nodes, memo);
  if (id && memo.has(id)) return memo.get(id);
  const found = walk(id, by); if (id) memo.set(id, found); return found;
}
const foundCache = new WeakMap<readonly EcologicalNode[], Map<string, EcologicalNode | undefined>>();
function walk(id: string | undefined, by: Map<string, EcologicalNode>) {
  for (let n = id ? by.get(id) : undefined, guard = 0; n && guard < 4000; n = by.get(n.parents[0] ?? ''), guard++) if (n.mating) return n;
  return undefined;
}
