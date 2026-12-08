// Engine posit: ecological strategy is a quantitative trade-off, not a finished-species catalogue.
// Mutation/selection and niche construction are inspired by Darwin (1859) and Odling-Smee et al.
// (2003). These dimensionless fitness functions are hypotheses, not calibrated biological laws.
import { hash, rng } from './library';
import type { Cascade } from './glob-cascade';
import { BASIN } from './origin-basin';
import { synthesizeTelos, TELOS_KEYS } from './telos-synthesis';
import type { PlanetaryAffordanceVector } from './planetary-affordance';
import { ancestralGenome, capture, express as expressGenes, mutateGenome } from './genome-lineage';
import { matingOf, type MatingContext } from './mating-strategy';
import type { Biology } from './organism-lineage';
import type { EcologicalNode, GeneralizedCell, OrganismTraits, Radiation, DescentRecord, Repro } from './descent-types';

// Hidden telos (Tony's rule): a per-playthrough seed that steers ONLY what physics leaves open --
// which inherited trait varies next and which of near-equal variants is kept. It never adds a
// trait the lineage lacks, never overrides metabolic cost and is never shown in the replay.
// Weights come from the two-way synthesis in telos-synthesis.ts (backward cultural demand × forward drift).
export function radiationTelos(seedId: string, pav?: PlanetaryAffordanceVector) { return { ...synthesizeTelos(seedId, pav).weights }; }
/** Smallest trait distance at which two lineages of one niche count as different kinds (engine posit). */
const MIN_APART = 0.09;
/** Richer radiation (engine posits): size shelters from eaters and costs upkeep, eaters of other lineages pull the standing community apart, and similar lineages of one niche share what they live on, so more kinds stand and they differ. `rich: false` is the earlier radiation (three per niche, no predation). */
export const RADIATE = { rich: false, /** Diminishing returns on body traits and a convex upkeep, so a trait pays up to a point and then costs more than it earns (0 = off: returns are linear and traits run to 0 or 1) */ SPREAD: 0, /** What remembering where the good ground is is worth on dry land, where food and water lie in patches: memory x mobility x how far onto land (0 = off, as the baked worlds were grown) */ RETURN: 0, /** Generations a lineage that meets the sapience criterion keeps evolving before the world takes it (0: at once, as the first baked worlds were) */ SETTLE: 0, ceiling: 40, PRED: 0.5, SHARE: 4, SIGMA: 0.35, SIZE_GAIN: 0.1, BRAIN: 0.2, SENSE: 0.45, BP: 0.6, CO: 0.1, /** habitat drift per daughter, drying stress, buoyancy relief, and the gain of open ground */ HAB_STEP: 0.12, DRY: 0.35, BUOY: 0.5, GROUND: 0.12, /** What standing producer biomass adds to a recycler's living (dead matter to work on); 0 = off, as the baked worlds were grown */ DETRITUS: 0 };
/** Patchy, persistent food (engine posits): the food an eater can reach is split among K patches whose levels persist from one generation to the next with chance RHO and are redrawn otherwise. An eater only sees how rich a patch is as far as it senses (noise falls as sensing rises), remembers last generation's levels as far as memory goes (worth RHO of what it recalls), and reaches more of the patches the more mobile it is; it goes to the best patch it perceives. Nothing here says which trait wins: sensing, memory and mobility pay exactly as far as the patches are readable, persistent and reachable. Off: one shared food number, as before. */
export const PATCH = { on: false, K: 8, RHO: 0.7, /** share of the food that sits in patches */ SHARE: 0.8, /** time to move between patches for a body that cannot move, as a share of feeding time; the share of time a body will spend looking; how far a bad sense misreads a patch */ TRAVEL: 0.4, LOOK: 0.5, NOISE: 1.2, DRAWS: 24 };
/** How much of the food a body gets relative to an even share (1), as the mean over DRAWS seeded starts and misreadings. It begins at a patch and sees only that one. Going to look at another costs time off feeding, less the more mobile it is; it looks first at the places it remembers (as many as its memory holds) in the order they were richest last time, which is worth something only as far as patches persist; it reads each as accurately as it senses; then it feeds at the best it saw. `u` gives the seeded uniform draws (same for every body, so differences between bodies are not luck). */
/** A second gradient in the same patches (engine posits, default off; needs PATCH.on): each patch also carries danger (the places predators work), persisting like the food. C is how far danger follows food (0 = independent; 1 = the richest patch is the most dangerous), COST what a patch of average danger takes off an unprotected eater's feeding, LAMBDA how heavily a body that reads both counts danger against food when it chooses. Size and mobility protect. Nothing here says which trait deals with the conflict. */
export const DANGER = { on: false, C: 0.6, COST: 0.5, LAMBDA: 1 };
/** Safety in numbers (engine posits, default off; needs DANGER.on): a body that holds together with others and can read them (cohesion x sensing: it keeps its neighbours' heading and distance, as a starling does with its few nearest) is one of many in a predator's view and is taken less (D, the share of danger it sheds), but a crowd at one patch shares what is there (I, feeding lost to interference). Nothing says flocking wins: it pays only where danger is heavy and the patches are rich enough to share. */
export const FLOCK = { on: false, D: 0.7, I: 0.25 };
/** A seasonal cycle in the same patches (engine posits, default off; needs PATCH.on): each patch's food swings through the year with its own phase (a patch that fruits early, one that fruits late), persisting with the patch. AMP is the swing (0 = flat; the year's mean is unchanged). An eater is fed through four phases of the year; it reads the patch as it is at that phase (as accurately as it senses), and what it remembers of last generation is the year-mean level plus, as far as its memory holds, the phase pattern. Nothing says which trait pays: a sense that reads the present, a memory that knows when each place is good, or a body that can move on as the season turns. */
export const SEASON = { on: false, AMP: 0.8 };
export function patchGainOf(now: number[], prev: number[], t: { sensing: number; memory: number; mobility: number; size?: number; cohesion?: number }, u: (tag: string) => number, dng?: number[], dprev?: number[], off?: number[]): number {
  if (SEASON.on && off) { let tot = 0; for (let ph = 0; ph < 4; ph++) { const f = (j: number) => Math.max(0, 1 + SEASON.AMP * Math.cos(2 * Math.PI * (ph / 4 - (off[j] ?? 0)))); tot += patchGainCore(now.map((x, j) => x * f(j)), prev.map((x, j) => x * (1 + t.memory * (f(j) - 1))), t, u, dng, dprev); } return tot / 4; }
  return patchGainCore(now, prev, t, u, dng, dprev);
}
function patchGainCore(now: number[], prev: number[], t: { sensing: number; memory: number; mobility: number; size?: number; cohesion?: number }, u: (tag: string) => number, dng?: number[], dprev?: number[]): number {
  const K = now.length, tm = PATCH.TRAVEL / (1 + 4 * t.mobility), looks = Math.min(K - 1, Math.floor(PATCH.LOOK / tm)), M = Math.round(t.memory * K);
  let sum = 0;
  for (let d = 0; d < PATCH.DRAWS; d++) {
    const perm = now.map((_, j) => [u(`${d}:order:${j}`), j] as const).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    const start = perm[0]!, rest = perm.slice(1), known = rest.slice(0, M).sort((a, b) => ((prev[b] ?? 1) - (dng ? DANGER.LAMBDA * (dprev?.[b] ?? 1) : 0)) - ((prev[a] ?? 1) - (dng ? DANGER.LAMBDA * (dprev?.[a] ?? 1) : 0))), unknown = rest.slice(M), seq = [start, ...known, ...unknown].slice(0, looks + 1);
    let best = -Infinity, pick = start;
    for (const j of seq) { const seen = now[j]! + (1 - t.sensing) * (u(`${d}:noise:${j}`) * 2 - 1) * PATCH.NOISE - (dng ? DANGER.LAMBDA * (dng[j]! + (1 - t.sensing) * (u(`${d}:dnoise:${j}`) * 2 - 1) * PATCH.NOISE) : 0); if (seen > best) { best = seen; pick = j; } }
    const flock = FLOCK.on ? (t.cohesion ?? 0) * t.sensing : 0, prot = Math.min(0.9, 0.5 * (t.size ?? 0) + 0.4 * t.mobility + FLOCK.D * flock);
    sum += ((1 - PATCH.SHARE) + PATCH.SHARE * now[pick]!) * (dng ? Math.max(0.05, 1 - DANGER.COST * dng[pick]! * (1 - prot)) : 1);
  }
  return (sum / PATCH.DRAWS) * (1 - tm * looks) * (1 - (FLOCK.on ? FLOCK.I * (t.cohesion ?? 0) : 0));
}
/** The patches of a generation: each persists with chance RHO and is redrawn otherwise; scaled to mean 1. */
export function patchesFor(prevRaw: number[], u: (tag: string) => number, prevD: number[] = [], prevOff: number[] = []): { raw: number[]; now: number[]; draw: number[]; dnow: number[]; off: number[] } {
  const off = Array.from({ length: PATCH.K }, (_, j) => prevRaw[j] !== undefined && u(`${j}:keep`) < PATCH.RHO && prevOff[j] !== undefined ? prevOff[j]! : u(`${j}:off`));
  const raw = Array.from({ length: PATCH.K }, (_, j) => prevRaw[j] !== undefined && u(`${j}:keep`) < PATCH.RHO ? prevRaw[j]! : 0.05 + 0.95 * u(`${j}:new`) ** 2), mu = raw.reduce((a, b) => a + b, 0) / PATCH.K;
  const draw = Array.from({ length: PATCH.K }, (_, j) => prevD[j] !== undefined && u(`${j}:dkeep`) < PATCH.RHO ? prevD[j]! : DANGER.C * raw[j]! / mu + (1 - DANGER.C) * (0.05 + 0.95 * u(`${j}:dnew`) ** 2) * 1), dm = draw.reduce((a, b) => a + b, 0) / PATCH.K;
  return { raw, now: raw.map(x => x / mu), draw, dnow: draw.map(x => x / dm), off };
}
/** The people this engine can grow are land people (they forage, burn, shelter, walk): in the rich radiation a sapient lineage must also stand on dry ground. */
export const LAND = 0.7;
const isSapient = (n: EcologicalNode) => sapientTraits(n.traits) && (!RADIATE.rich || (n.habitat ?? 0) >= LAND);
const sapientTraits = (t: OrganismTraits) => t.sensing > 0.35 && t.memory > 0.35 && t.manipulation > 0.35 && t.cohesion > 0.25;

export function radiateClades(cell: GeneralizedCell, c: Cascade, generations = 160, maxGenerations = 1600, pav?: PlanetaryAffordanceVector, bio?: Biology, founders?: { hue: number; share: number; ground: number }[]): Radiation {
  const telos = radiationTelos(c.bioSeed.id, pav); let telosTotal = TELOS_KEYS.reduce((a, k) => a + telos[k], 0);
  const nodes: EcologicalNode[] = [], byId = new Map<string, EcologicalNode>(), records: DescentRecord[] = [], s = c.substrate;
  const root: OrganismTraits = { harvest: cell.metabolism.harvest, ingestion: cell.metabolism.ingestion, mobility: 0.05,
    branching: 0.05, cohesion: 0.15, sensing: 0.05, memory: 0.02, manipulation: 0.02, flexibility: cell.boundary.flexibility, size: 0.1 };
  const keys = Object.keys(root) as (keyof OrganismTraits)[];
  const add = (parents: string[], generation: number, niche: EcologicalNode['niche'], traits: OrganismTraits, fitness: number, population: number, genome?: EcologicalNode['genome'], event?: EcologicalNode['event'], life?: { exchange: boolean; repro: Repro; carriers: boolean }, habitat?: number) => {
    const id = `life:${nodes.length}`;
    const parts: EcologicalNode['parts'] = ['template', 'envelope', 'catalyst', 'compartment'];
    if (traits.cohesion > 0.25) parts.push('matrix', 'module');
    if (traits.mobility > 0.2 || traits.branching > 0.2) parts.push('axis', 'tether');
    if (traits.ingestion > 0.2) parts.push('aperture');
    // What a maker offers to eat (engine posit, from its own traits): a store it fills when it is big and held together (a root or tuber), a bud-bearing habit when it is loose-bodied (fruit and seed).
    if (RADIATE.rich && niche === 'harvester') { if (traits.size > 0.6 && traits.cohesion > 0.5 && traits.flexibility >= 0.5) (parts as string[]).push('store'); if (traits.flexibility < 0.5 && traits.branching > 0.5) (parts as string[]).push('bud'); }
    const parent = byId.get(parents[0] ?? '');
    const mating = pav ? matingOf(traits, niche, pav, parent?.mating, id, life ? { ...life, damage: bio?.env.baseDamage } : undefined) : undefined;
    const n: EcologicalNode = { id, parents, generation, niche, traits, fitness, population, parts, ...(RADIATE.rich ? { habitat: habitat ?? 0 } : {}), ...(genome ? { genome } : {}), ...(event ? { event } : {}), ...(mating ? { mating } : {}), ...(life ? { exchange: life.exchange, repro: life.repro } : {}) };
    nodes.push(n); byId.set(id, n); return n;
  };
  // The first cell copies itself: it does not exchange, shows nothing, and provisions and sends its copies a little.
  const initial = add([cell.id], 0, 'microbe', root, 0, 1, ancestralGenome(root, cell.genes), undefined, bio ? { exchange: false, repro: { display: 0, provision: 0.05, dispersal: 0.3 }, carriers: false } : undefined);
  // Horizontal transfer is likelier where the first cell copied poorly (the IAS inheritance channel).
  const rates = { transfer: 0.02 + (1 - s.fidelity) * 0.2 };
  // Default off (CLOUD.on): where the world's coloured cloud (cloud-field.ts) has persistent spots, each is a further starting lineage beside the first cell. A spot's colour is the band of light it takes
  // (harvest up where its band is plentiful in this world's light, ingestion down in step), and the ground under it is the habitat it starts on. Engine posit; the first cell is unchanged.
  const starts = [initial];
  if (founders?.length) for (const [i, f] of founders.entries()) {
    const band = 0.5 + 0.5 * (hash(`${c.bioSeed.id}:band:${f.hue}`) % 1000) / 1000, t = { ...root, harvest: Math.min(1, root.harvest * (0.7 + 0.6 * band)), ingestion: Math.min(1, root.ingestion * (1.3 - 0.6 * band)) };
    starts.push(add([cell.id], 0, 'microbe', t, 0, Math.max(0.05, f.share), ancestralGenome(t, cell.genes), undefined, bio ? { exchange: false, repro: { display: 0, provision: 0.05, dispersal: 0.3 }, carriers: false } : undefined, f.ground));
    void i;
  }
  let standing = starts; let sapientId: string | undefined, foundAt: number | undefined;
  const pushes: Record<string, number> = {};
  // Reproductive establishment is read once per trait set; ranking sorts call quality repeatedly.
  const reproMemo = new WeakMap<OrganismTraits, Partial<Record<EcologicalNode['niche'], number>>>();
  let carriersNow = false, lifeMemo = new WeakMap<Repro, number>();
  const reproTerm = (t: OrganismTraits, niche: EcologicalNode['niche'], life?: { exchange: boolean; repro: Repro }) => {
    if (life) { const hit = lifeMemo.get(life.repro); if (hit !== undefined) return hit; const v = matingOf(t, niche, pav!, undefined, '', { ...life, carriers: carriersNow, damage: bio?.env.baseDamage }).term; lifeMemo.set(life.repro, v); return v; }
    const m = reproMemo.get(t) ?? {}; reproMemo.set(t, m); return m[niche] ??= matingOf(t, niche, pav!).term; };
  let predP = 0, preyShare = 0.5;
  let patchRaw: number[] = [], patchNow: number[] = [], patchPrev: number[] = [], patchGen = 0, dangerRaw: number[] = [], dangerNow: number[] = [], dangerPrev: number[] = [], patchOff: number[] = []; const patchMemo = new Map<string, number>(), pu = (tag: string) => (hash(`${c.bioSeed.id}:patch:${tag}`) % 100000) / 100000;
  const patchGain = (t: OrganismTraits) => {
    if (!PATCH.on || !patchNow.length) return 1;
    const q = (x: number) => Math.round(x * 10), key = `${q(t.sensing)}:${q(t.memory)}:${q(t.mobility)}:${q(t.size)}:${q(t.cohesion)}`, hit = patchMemo.get(key); if (hit !== undefined) return hit;
    const g = patchGainOf(patchNow, patchPrev, t, (tag) => pu(`${patchGen}:${tag}`), DANGER.on ? dangerNow : undefined, dangerPrev, patchOff); patchMemo.set(key, g); return g;
  };
  const quality = (t: OrganismTraits, niche: EcologicalNode['niche'], food: number, life?: { exchange: boolean; repro: Repro }, hab = 0) => {
    // Diminishing returns: the benefit of a trait saturates (the first of it pays most), while its upkeep grows faster than linearly; so an interior amount can be best.
    const K = RADIATE.SPREAD * 3, cv = (x: number) => K > 0 ? (1 - Math.exp(-K * x)) / (1 - Math.exp(-K)) : x, raw = t;
    if (K > 0) t = { ...t, size: cv(t.size), mobility: cv(t.mobility), harvest: cv(t.harvest), cohesion: cv(t.cohesion), branching: cv(t.branching) };
    // Leaving the liquid dries a body unless it holds itself together; a body in liquid is held up (cheaper to be large); open ground has fewer rivals and more light/air.
    const habitat = RADIATE.rich ? RADIATE.GROUND * hab * (1 - hab * 0.5) - RADIATE.DRY * hab * hab * Math.max(0, 1 - 1.4 * t.cohesion) : 0;
    const price = BASIN.on && cell.capacity !== undefined ? 1 + BASIN.PRICE * (1 - cell.capacity) : 1;
    const upkeep = price * (RADIATE.rich ? 0.08 * (t.mobility + t.size * (1 - RADIATE.BUOY * (1 - hab))) + RADIATE.BRAIN * (t.memory + t.manipulation + t.sensing) + 0.05 * t.branching + 0.04 * t.cohesion + RADIATE.SPREAD * 0.25 * (raw.size ** 2 + raw.mobility ** 2 + raw.cohesion ** 2 + raw.branching ** 2) : 0.08 * (t.mobility + t.memory + t.manipulation + t.size) + 0.05 * t.branching);
    // Being eaten: the standing eaters' pressure on this lineage falls with its size (shelter) and its own speed and watchfulness (escape); a large body also stands taller over rivals for light or reach.
    const shelter = RADIATE.rich ? RADIATE.SIZE_GAIN * t.size * (niche === 'harvester' ? t.harvest : 1) - RADIATE.PRED * predP * Math.max(0, 1 - 0.8 * t.size) * (1 - 0.5 * t.mobility * t.sensing) * (niche === 'ingestor' ? 0.5 : 1) : 0;
    const harvest = t.harvest * (0.4 + cell.metabolism.throughput) * (1 + t.branching * t.cohesion);
    const ingestion = RADIATE.rich ? t.ingestion * food * (niche === 'ingestor' ? patchGain(t) : 1) * (0.3 + t.mobility * (0.25 + RADIATE.SENSE * t.sensing)) * (1 + RADIATE.BP * t.memory * t.manipulation * (0.02 + 3 * preyShare) + RADIATE.RETURN * t.memory * t.mobility * hab) : t.ingestion * food * (0.25 + t.mobility * t.sensing) * (1 + t.memory * t.manipulation);
    const repair = t.cohesion * s.fidelity * 0.12;
    // Sensing/memory must earn their cost through movement and uptake; plant cognition is not prohibited.
    const coordination = t.mobility * t.ingestion * (t.sensing + t.memory + t.manipulation) * (RADIATE.rich ? RADIATE.CO : 0.18);
    // Telos only tips near-ties (strongest among ingestors): a small bounded pull, never larger than upkeep.
    const pull = RADIATE.rich ? 0 : (niche === 'ingestor' ? 0.05 : 0.02) * TELOS_KEYS.reduce((a, k) => a + Math.min(t[k], 0.6) * telos[k], 0) / telosTotal;
    const repro = pav ? reproTerm(t, niche, life) : 0;
    return habitat + shelter + repro + (niche === 'harvester' ? harvest : niche === 'recycler' ? t.ingestion * (0.35 + s.cooling) * (1 + RADIATE.DETRITUS * food) : ingestion) + repair + coordination - upkeep + pull;
  };
  // Descent continues past the base horizon until a lineage meets the conjunction or the ceiling.
  for (let gen = 1; gen <= maxGenerations; gen++) {
    if (gen > generations && standing.some(n => n.niche === 'ingestor' && isSapient(n))) { foundAt ??= gen; if (gen - foundAt >= RADIATE.SETTLE) break; }
    // Mobile eaters standing are what a sessile line's carrier-borne gametes can ride; makers that provision their young leave more to eat.
    carriersNow = standing.some(n => n.niche === 'ingestor' && n.traits.mobility > 0.2); lifeMemo = new WeakMap();
    if (PATCH.on) { patchGen = gen; patchPrev = patchNow; dangerPrev = dangerNow; const pf = patchesFor(patchRaw, tag => pu(`${gen}:${tag}`), dangerRaw, patchOff); patchOff = pf.off; patchRaw = pf.raw; patchNow = pf.now; dangerRaw = pf.draw; dangerNow = pf.dnow; patchMemo.clear(); }
    const food = 0.4 + standing.filter(n => n.niche === 'harvester').reduce((sum, n) => sum + n.traits.harvest * n.population * (1 + 0.5 * (n.repro?.provision ?? 0)), 0) / Math.max(1, standing.length);
    predP = standing.filter(n => n.niche === 'ingestor').reduce((a, n) => a + n.traits.ingestion * n.traits.mobility * (0.3 + 0.7 * n.traits.sensing) * (0.5 + n.traits.size), 0) / Math.max(1, standing.length) * 2;
    { const es = standing.filter(n => n.niche === 'ingestor'); preyShare = es.length ? es.filter(n => (n.traits.sensing + n.traits.memory + n.traits.manipulation) / 3 < 0.6).length / es.length : 0.5; }
    const candidates = [...standing], noEater = !standing.some(n => n.niche === 'ingestor');
    const makers = standing.filter(n => n.niche === 'harvester').length, eaters = standing.filter(n => n.niche === 'ingestor').length;
    for (const p of standing) {
      for (let daughter = 0; daughter < 3; daughter++) {
        const r = rng(hash(`${c.bioSeed.id}:${gen}:${p.id}:${daughter}`));
        // Which trait varies is underdetermined by physics; for motile lines the telos weights it.
        let key = keys[Math.floor(r() * keys.length)], drift = 0;
        if (!RADIATE.rich && p.niche !== 'virus' && r() < (p.niche === 'harvester' ? 0.25 : 0.5)) {
          let x = r() * telosTotal; key = TELOS_KEYS.find(k => (x -= telos[k]) <= 0) ?? 'sensing'; drift = 0.04 * telos[key];
        }
        // Milestone telos (milestones.ts): once the descent is well under way, a missing kind of life is pulled for.
        // Fewer than two makers pulls non-eaters toward making; fewer than two eaters pulls eaters toward eating. Only underdetermined variation is chosen, never a trait set.
        if (!RADIATE.rich && gen > 30 && p.niche !== 'virus') {
          const want = makers < 2 && p.niche !== 'ingestor' ? 'harvest' : eaters < 2 && (p.niche === 'ingestor' || noEater) ? 'ingestion' : undefined;
          if (want && r() < 0.35) { key = want; drift = 0.05; pushes[want] = (pushes[want] ?? 0) + 1; }
        }
        if (!key) continue;
        // The same requested change as before, now realised as an event on genes (genome-lineage.ts) from a dedicated stream, so the main draws are untouched.
        const delta = (r() - 0.5) * 0.24 + drift, gr = rng(hash(`${c.bioSeed.id}:${gen}:${p.id}:${daughter}:genome`));
        const mutation = capture(p, gen, standing, gr, cell.organization.coupling) ?? mutateGenome(p, key, delta, gen, gr, standing, rates);
        const traits = p.genome ? { ...p.traits, ...expressGenes(mutation.genes, keys) } : { ...p.traits, [key]: Math.min(1, Math.max(0, p.traits[key] + delta)) };
        // The first trophic forks are alternative uptake investments of the same chassis.
        // Standing producer biomass (food) makes eating a real alternative. When no eater stands yet the
        // commitment of a mixed-uptake daughter is underdetermined, and the hidden telos settles it.
        // An eater's daughters inherit its committed uptake (phylogenetic inertia), so they also eat.
        const open = noEater || p.niche === 'ingestor';
        const eat = traits.ingestion * (1 + traits.mobility) * (open ? Math.max(1, food) * (0.6 + (RADIATE.rich ? 0.5 : telos.ingestion)) : 1);
        const niche = traits.harvest * (1 + traits.branching) >= eat
          ? 'harvester' : traits.mobility > (open ? 0.05 : 0.12) ? 'ingestor' : 'recycler';
        // Reproduction: the world's own origin of exchange (organism-lineage.ts) reaches a lineage with the share of the population exchanging then (loss is rare);
        // the reproductive loci are copied with error from a dedicated stream, so the main draws are untouched.
        let life: { exchange: boolean; repro: Repro; carriers: boolean } | undefined;
        if (bio && p.repro) {
          const rr = rng(hash(`${c.bioSeed.id}:${gen}:${p.id}:${daughter}:repro`)), share = bio.origin && gen >= bio.origin.first ? bio.trace[Math.min(gen, bio.trace.length - 1)]?.competence ?? 0 : 0;
          // Uptake follows the world's share; loss is steep where exchange never took hold, so a rare early exchanger does not spread by drift alone.
          const exchange = p.exchange ? rr() > 0.3 * (1 - share) : bio.origin?.established !== undefined && rr() < share * 0.5;
          const nudge = (v: number) => rr() < 0.4 ? Math.min(1, Math.max(0, v + (rr() - 0.5) * 0.24)) : v;
          life = { exchange, repro: { display: nudge(p.repro.display), provision: nudge(p.repro.provision), dispersal: nudge(p.repro.dispersal) }, carriers: carriersNow };
        }
        // Habitat drifts from a dedicated stream so the main draws are untouched; the first move out of the liquid is a small step, never assigned.
        const hr = rng(hash(`${c.bioSeed.id}:${gen}:${p.id}:${daughter}:habitat`)), hab = RADIATE.rich ? Math.min(1, Math.max(0, (p.habitat ?? 0) + (hr() - 0.5) * 2 * RADIATE.HAB_STEP)) : 0;
        const fit = quality(traits, niche, food, life, hab);
        const kid = add([p.id], gen, niche, traits, fit, Math.max(0.01, 1 + fit), mutation.genes, mutation.event, life, hab);
        if (life?.exchange && !p.exchange) records.push({ id: `exchange:${kid.id}`, parents: [p.id], step: gen, domain: 'ecology', process: 'a lineage took up exchange of genes', parts: ['template'], values: { share: bio?.trace[Math.min(gen, bio.trace.length - 1)]?.competence ?? 0, damage: bio?.env.baseDamage ?? 0 }, reason: `The world's own origin of exchange (first at generation ${bio?.origin?.first}) had reached ${(100 * (bio?.trace[Math.min(gen, bio.trace.length - 1)]?.competence ?? 0)).toFixed(0)}% of the population; repair of damage pays for it, finding a mate costs.` });
        candidates.push(kid);
      }
    }
    const keep: EcologicalNode[] = [];
    // Distinct resource strategies compete locally, so a single global optimum cannot erase ecology.
    // Limiting similarity (MacArthur & Levins 1967): within a niche the best stays, then each next place goes to the best that is
    // not a near-copy of those already kept; if none differs, the best remaining. The milestone telos wants kinds, not clones.
    const apart = (a: OrganismTraits, b: OrganismTraits) => Math.sqrt(keys.reduce((q, k) => q + (a[k] - b[k]) ** 2, 0));
    for (const niche of ['harvester', 'ingestor', 'recycler', 'microbe'] as const) {
      const lifeOf = (n: EcologicalNode) => n.repro ? { exchange: !!n.exchange, repro: n.repro } : undefined, ranked = candidates.filter(n => n.niche === niche).sort((a, b) => quality(b.traits, niche, food, lifeOf(b), b.habitat ?? 0) - quality(a.traits, niche, food, lifeOf(a), a.habitat ?? 0) || a.generation - b.generation), chosen: EcologicalNode[] = [];
      if (!RADIATE.rich) {
        for (const n of ranked) if (chosen.length < 3 && chosen.every(o => apart(o.traits, n.traits) >= MIN_APART)) chosen.push(n);
        for (const n of ranked) if (chosen.length < 3 && !chosen.includes(n)) chosen.push(n);
      } else {
        // Fitness sharing: each place goes to the best that is least like what already stands, so one optimum cannot fill the niche with copies.
        // No fixed number of kinds: a lineage stays while it still pays after sharing with the similar kinds already standing (the ceiling is only a bound on work), and at least the best one always stands.
        const cap = RADIATE.ceiling, q = new Map(ranked.map(n => [n, quality(n.traits, niche, food, lifeOf(n), n.habitat ?? 0)]));
        while (chosen.length < cap) {
          let best: EcologicalNode | undefined, bv = -Infinity;
          for (const n of ranked) { if (chosen.includes(n)) continue; const v = q.get(n)! - RADIATE.SHARE * chosen.reduce((a, o) => a + Math.exp(-(((apart(o.traits, n.traits) + Math.abs((o.habitat ?? 0) - (n.habitat ?? 0))) / RADIATE.SIGMA) ** 2)), 0); if (v > bv) { bv = v; best = n; } }
          if (!best || (chosen.length && bv <= 0)) break; chosen.push(best);
        }
      }
      keep.push(...chosen);
    }
    const kept = new Set(keep.map(n => n.id));
    for (const p of standing) if (!kept.has(p.id) && p.extinctAt === undefined) p.extinctAt = gen;
    for (const n of candidates.filter(n => n.generation === gen)) if (!kept.has(n.id)) n.extinctAt = gen;
    standing = keep;
    // The forming world revises the telos: every 40 generations each weight bends toward what the
    // standing eaters actually carry, so a pull the world never rewarded fades instead of persisting.
    if (gen % 40 === 0) {
      const eaters = standing.filter(n => n.niche === 'ingestor');
      if (eaters.length) for (const k of TELOS_KEYS) {
        const held = eaters.reduce((a, n) => a + n.traits[k], 0) / eaters.length;
        telos[k] = Math.min(1, Math.max(0.2, telos[k] * 0.85 + (0.4 + held * 0.6) * 0.15));
      }
      telosTotal = TELOS_KEYS.reduce((a, k) => a + telos[k], 0);
    }
    // Viral escape AND reductive origins are separate events from actual hosts (Koonin et al. 2006,
    // multiple-origin hypotheses). No viruses precede a copying host.
    const viralDraw = rng(hash(`${c.bioSeed.id}:viral:${gen}`));
    if (viralDraw() < (1 - s.fidelity + s.cooling * 0.1)) {
      const host = standing.find(n => n.niche === 'ingestor') ?? standing[0];
      if (host) {
        const v = add([host.id], gen, 'virus', { ...host.traits, size: 0.02, harvest: 0, mobility: 0, cohesion: 0 }, 0.1, 0.2, (host.genome ?? []).filter(g => g.family !== 'harvest' && g.family !== 'mobility' && g.family !== 'cohesion').map(g => ({ ...g })));
        records.push({ id: v.id, parents: v.parents, step: gen, domain: 'ecology', process: viralDraw() < 0.5 ? 'reductive host-dependent copying' : 'template escape into host-dependent copying', parts: ['template', 'envelope', 'tether'], values: { hostDependence: 1 }, reason: 'A copying host exists first; copy error and weathering gate host-dependent variants, never a scheduled origin.' });
        // Microbial/viral pressure has a real selective cost on host abundance.
        host.population *= Math.max(0.5, 1 - s.cooling * 0.2);
      }
    }
  }
  // Genomes are kept only for lineages still standing and the ancestors that lead to them; dead branches keep their traits and their one event.
  const lineage = new Set<string>();
  // The rich radiation runs far more lineages; there only the standing ones and the sapient line's ancestry keep genomes (the rest were 170 MB of a 260 MB world).
  const keepFrom = RADIATE.rich ? standing.filter(n => n.niche === 'ingestor' && isSapient(n)) : standing;
  for (const n of keepFrom) { let cur: EcologicalNode | undefined = n; while (cur && !lineage.has(cur.id)) { lineage.add(cur.id); cur = byId.get(cur.parents[0] ?? ''); } }
  if (RADIATE.rich) for (const n of standing) lineage.add(n.id);
  for (const n of nodes) if (!lineage.has(n.id)) delete n.genome;
  // In the rich radiation almost every variant (31,798 of 31,905 in one world) is turned away the generation it appears and parents nothing: a mutant that never stood.
  // Those are tallied rather than kept as lineages, so the record keeps every lineage that ever stood and each failed variant's cost, without 140 MB of copies.
  let turnedAway = 0;
  if (RADIATE.rich) {
    const parentsOf = new Set<string>(); for (const n of nodes) for (const q of n.parents) parentsOf.add(q);
    const stillborn = new Set(nodes.filter(n => n.extinctAt !== undefined && n.extinctAt === n.generation && !parentsOf.has(n.id) && n.id !== initial.id).map(n => n.id));
    turnedAway = stillborn.size; if (turnedAway) { for (let i = nodes.length - 1; i >= 0; i--) if (stillborn.has(nodes[i]!.id)) nodes.splice(i, 1); for (const id of stillborn) byId.delete(id); }
  }
  // Sapience is a functional conjunction, not an animal name or a forced generation switch.
  const sapients = standing.filter(n => n.niche === 'ingestor' && isSapient(n));
  sapientId = sapients.sort((a, b) => b.fitness - a.fitness)[0]?.id;
  for (const n of nodes.filter(n => n.niche !== 'virus')) records.push({ id: n.id, parents: n.parents, step: n.generation, domain: 'ecology', process: `${n.niche} variation and local selection`,
    parts: n.parts, values: { ...n.traits, fitness: n.fitness, population: n.population, surviving: n.extinctAt === undefined ? 1 : 0, genes: n.genome?.length ?? 0 },
    reason: 'Uptake pays for movement, sensing, retention and manipulation; inherited modules compete inside their resource strategy.' });
  for (const n of nodes) if (n.event && n.event.kind !== 'tune') records.push({ id: `gene-event:${n.id}`, parents: [n.id, ...(n.event.from ? [n.event.from] : [])], step: n.generation, domain: 'ecology', process: `gene ${n.event.kind}${n.event.kind === 'capture' ? ' (endosymbiosis)' : n.event.kind === 'transfer' ? ' (horizontal)' : ''}`, parts: ['template'],
    values: { delta: n.event.delta }, reason: n.event.note });
  if (Object.keys(pushes).length) records.push({ id: 'telos:milestone-pushes', parents: [initial.id], step: maxGenerations, domain: 'ecology', process: 'milestone telos pulled variation toward a missing kind of life', parts: ['template'], values: pushes,
    reason: 'Hidden telos wants makers and eaters both to persist (kingdom diversity): where one ran short, underdetermined variation was tilted toward it; selection still decided what stayed.' });
  if (turnedAway) records.push({ id: 'variants:turned-away', parents: [initial.id], step: maxGenerations, domain: 'ecology', process: 'variants that never stood', parts: ['template'], values: { count: turnedAway }, reason: 'Each generation every lineage threw variants; these lost the place-by-place competition (limiting similarity, shelter, upkeep) the generation they appeared and left no descendants.' });
  return { nodes, records, ...(sapientId ? { sapientId } : {}), faults: sapientId ? [] : [RADIATE.rich ? 'No ingestor lineage on dry ground met the joint sensing, memory, manipulation and coordination criterion.' : 'No ingestor lineage met the joint sensing, memory, manipulation and coordination criterion.'] };
}