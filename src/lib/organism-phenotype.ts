// What each lineage in a world's tree is like to look at, smell and harvest. Read-time and deterministic: nothing is saved, nothing is
// assigned to a species by hand. Every character starts in this world's own first cell (the ancestor that the host and organelle gene
// sets made, `origin.ancestor`) and is walked down the tree: a child keeps its parent's state unless a change comes up, and a change is
// drawn toward what that lineage's traits, genome dosage, habitat, reproduction and the world's physics favour (neutral drift still
// happens). Siblings therefore resemble each other, deep clades share a body plan, and the first cell's own make-up (compartments,
// how flexible its envelope was, how much of its genome harvested or sensed) is in every descendant.
// The state names are engine posits for kinds of structure, and the rates are uncalibrated: they say WHAT differs between lineages,
// not that real taxa look so. The English for them (stoloniferous, corymb...) is what a speaker who has the whole dictionary would
// reach for; it lives in native-explain.ts, which also says how well a given person perceived it.
import { hash } from './library';
import type { NativeCivilization } from './native-civilization';
import type { EcologicalNode, OrganismTraits } from './descent-types';

const u = (...k: (string | number)[]) => (hash(k.join(':')) % 100000) / 100000;
export const STATES = {
  support: ['soft', 'fibrous', 'mineralised'],
  form: ['film', 'mat', 'creeping', 'tufted', 'upright', 'climbing', 'drifting', 'burrowing', 'crawling', 'swimming', 'walking', 'flying'],
  branching: ['single', 'forked', 'whorled', 'plumed', 'clustered'],
  surface: ['smooth', 'ridged', 'scaled', 'furred', 'crusted'],
  organ: ['sheets', 'threads', 'lobes', 'spines', 'filter', 'jaws', 'probe', 'beak'],
  display: ['none', 'knobs', 'spikes', 'plumes', 'clusters'],
  head: ['single', 'rowed', 'tight', 'loose'],
  spread: ['none', 'runners', 'wind', 'float', 'carried'],
  store: ['none', 'root', 'stem', 'seed'],
  fruit: ['none', 'fleshy', 'dry', 'pod'],
  scent: ['none', 'sweet', 'resinous', 'sour', 'musky', 'acrid'],
  hue: ['a', 'b', 'c', 'd', 'e'],
  cycle: ['brief', 'seasonal', 'many-year', 'long-lived'],
} as const;
export type Char = keyof typeof STATES;
export const CHARS = Object.keys(STATES) as Char[];
export interface Phenotype {
  id: string; niche: EcologicalNode['niche'];
  s: Record<Char, string>;
  /** Fraction of the year its fruit or young can be taken. */ window: number;
  /** Body length in metres on this world. */ length: number;
  eyes: number; limbs: number;
  /** Characters that changed from the parent (what makes this lineage distinct from its parent). */ novel: Char[];
  /** Colour names for this world's light, in order of hue index. */ palette: readonly string[];
}
const PALETTE: Record<string, readonly string[]> = {
  'high-periodic': ['green', 'yellow', 'red', 'violet', 'brown'], 'steady-thermal': ['dark red', 'black', 'bronze', 'amber', 'rust'],
  'chaotic-flaring': ['pale', 'silver', 'white', 'grey-blue', 'ash'], 'low-geothermal': ['pallid', 'ochre', 'orange', 'pink', 'clear'],
};
type Ctx = { n: EcologicalNode; t: OrganismTraits; dt: OrganismTraits; fam: Record<string, number>; hab: number; has: (p: string) => boolean; depth: number; pav: NativeCivilization['descent']['pav']; cell: any };
const famCount = (n: EcologicalNode) => { const r: Record<string, number> = {}; for (const g of n.genome ?? []) r[g.family] = (r[g.family] ?? 0) + 1; return r; };
const sw = (x: number, c: number, k = 6) => 1 / (1 + Math.exp(-k * (x - c)));
/** How strongly each state is favoured for this lineage (a weight, not a probability). */
function pull(ch: Char, c: Ctx): number[] {
  const { t, n, hab, pav } = c, maker = n.niche === 'harvester', rp = n.repro ?? { display: 0, provision: 0, dispersal: 0 }, big = t.size, mob = t.mobility;
  const mineral = pav.mineralPrecipitation !== 'carbon-neutral', dense = pav.fluidDensity !== 'thin-gaseous';
  switch (ch) {
    case 'support': return [1 - sw(t.cohesion, 0.4) + (1 - hab) * 0.6, 0.5 + big * hab, (mineral ? 0.6 : 0.1) + big * hab * (1 + c.fam.cohesion / 20)];
    case 'form': return maker
      ? [big < 0.2 ? 1 : 0.05, big < 0.4 ? 0.8 : 0.1, c.has('tether') && mob < 0.2 ? 0.6 + t.branching * 0.5 : 0.05, 0.4 + t.branching * 0.4, big * hab * sw(t.cohesion, 0.4), t.flexibility * t.branching * hab * 0.6, 0, 0, 0, 0, 0, 0]
      : [0, 0, 0, 0, 0, 0, mob < 0.2 ? 1 : 0.1, mob < 0.3 && hab > 0.5 ? 0.5 : 0.05, hab < 0.7 ? 0.5 + mob : 0.3, dense ? mob * (1 - hab) * 1.4 : 0.1, hab * mob * (0.3 + t.manipulation), !dense ? hab * mob * (1 - big) : 0.02];
    case 'branching': return [1 - t.branching, t.branching * 0.5, t.branching * (c.fam.branching > 6 ? 1 : 0.4), t.branching * t.cohesion * (1 - big * 0.5), t.branching * (c.fam.module ?? 0.5) * 0.3 + t.cohesion * t.branching * 0.5];
    case 'surface': return [1 - t.cohesion * 0.6, t.cohesion * 0.5, (mineral ? 0.8 : 0.2) * t.cohesion, (1 - hab) * 0.2 + t.flexibility * 0.2, (pav.dissipationRate === 'glass-static' ? 0.7 : 0.1) * t.cohesion];
    case 'organ': return maker ? [hab * t.harvest * 0.8 + 0.1, (1 - hab) * 0.8 + 0.1, t.cohesion * 0.5, t.cohesion * hab * 0.4, 0, 0, 0, 0] : [0, 0, 0, 0, dense ? (1 - mob) : 0.1, t.ingestion * mob + 0.2, t.manipulation * 0.5 + 0.05, t.sensing * t.size * 0.6];
    case 'display': return [1 - rp.display, rp.display * 0.5, rp.display * 0.4, rp.display * 0.4 * (1 - big), rp.display * (t.branching + 0.3)];
    case 'head': return [1 - t.branching * 0.5, t.branching * 0.4, t.branching * t.cohesion * (rp.display + 0.4), t.branching * (1 - t.cohesion) + 0.1];
    case 'spread': return [0.2, c.has('tether') && mob < 0.2 && maker ? 0.9 : 0.05, !dense || hab > 0.8 ? rp.dispersal * (1 - big) : 0.1, dense ? rp.dispersal * (1 - hab) + 0.1 : 0.05, rp.dispersal * (n.mating?.channel === 'touch' ? 1 : 0.4)];
    case 'store': return [1, c.has('store') ? 1.4 : 0.1, c.has('store') ? 0.6 : 0.1, c.has('bud') ? 0.9 : 0.1];
    case 'fruit': return [maker ? 0.3 : 3, maker && rp.provision > 0.3 ? 1 + rp.provision : 0.2, maker && rp.provision < 0.3 ? 1 : 0.2, maker ? 0.3 + rp.dispersal * 0.4 : 0];
    case 'scent': return [0.6, rp.display * 0.8 + (maker ? 0.3 : 0), maker ? t.cohesion * 0.5 : 0.1, 0.3, maker ? 0.1 : 0.5 * t.ingestion, t.ingestion * (1 - big) * 0.5 + 0.1];
    case 'hue': return [1, 1, 1, 1, 1].map((x, i) => x + (rp.display > 0.3 ? (i === 2 || i === 3 ? 0.8 : 0) : (i === 0 || i === 4 ? 0.5 : 0)));
    case 'cycle': return [1 - sw(big, 0.3), 0.6, sw(big, 0.5) * 0.8, sw(big, 0.8) * (1 + rp.provision)];
  }
}
function draw(ch: Char, w: number[], r: number): number { const tot = w.reduce((a, x) => a + Math.max(0.01, x), 0); let a = r * tot; for (let i = 0; i < w.length; i++) { a -= Math.max(0.01, w[i]!); if (a <= 0) return i; } return w.length - 1; }

const cache = new WeakMap<object, Map<string, Phenotype>>();
/** The root phenotype, from the first cell. Its make-up is what every lineage starts from. */
function rootOf(w: NativeCivilization): Phenotype {
  const a = w.descent.origin.ancestor, pav = w.descent.pav, sd = w.descent.seed;
  const fn = (f: string) => (a?.genes ?? []).filter((g: any) => g.fn === f).length, tot = Math.max(1, (a?.genes ?? []).length);
  const s = {} as Record<Char, string>;
  for (const ch of CHARS) s[ch] = STATES[ch][0];
  // The first cell's envelope and compartments decide the founding surface and support; its harvesting genes decide whether it starts pigmented and how.
  s.support = (a?.boundary.flexibility ?? 0.4) > 0.5 ? 'soft' : 'fibrous'; s.surface = (a?.boundary.retention ?? 0.5) > 0.65 ? 'crusted' : 'smooth';
  s.hue = STATES.hue[Math.floor(u(sd, 'root:hue', fn('harvest') / tot) * 5)]!; s.form = 'film'; s.cycle = 'brief';
  return { id: a?.id ?? 'cell', niche: 'microbe', s, window: 0.3 + 0.4 * u(sd, 'root:win'), length: 0.00002, eyes: 0, limbs: 0, novel: [], palette: PALETTE[pav.energyFlux] ?? PALETTE['high-periodic']! };
}
export function phenotypes(w: NativeCivilization): Map<string, Phenotype> {
  const nodes = w.descent.radiation.nodes; let m = cache.get(nodes); if (m) return m;
  m = new Map(); const sd = w.descent.seed, pav = w.descent.pav, root = rootOf(w), byId = new Map(nodes.map(n => [n.id, n]));
  const depthOf = new Map<string, number>(); const zero = { harvest: 0, ingestion: 0, mobility: 0, branching: 0, cohesion: 0, sensing: 0, memory: 0, manipulation: 0, flexibility: 0, size: 0 } as OrganismTraits;
  for (const n of nodes) {
    const par = byId.get(n.parents[0] ?? ''), pp = (par && m.get(par.id)) || root, d = (depthOf.get(par?.id ?? '') ?? 0) + (par ? 1 : 0); depthOf.set(n.id, d);
    const t = n.traits, pt = par?.traits ?? zero, dt = Object.fromEntries((Object.keys(t) as (keyof OrganismTraits)[]).map(k => [k, t[k] - pt[k]])) as unknown as OrganismTraits;
    const ctx: Ctx = { n, t, dt, fam: famCount(n), hab: n.habitat ?? 0, has: p => (n.parts as string[]).includes(p), depth: d, pav, cell: w.descent.origin.ancestor };
    const s = { ...pp.s } as Record<Char, string>, novel: Char[] = [];
    const moved = Math.max(...(Object.values(dt) as number[]).map(Math.abs), 0) + (par && par.niche !== n.niche ? 0.5 : 0) + Math.abs((n.habitat ?? 0) - (par?.habitat ?? 0));
    for (const ch of CHARS) {
      const rate = Math.min(0.9, 0.12 + moved * 0.9 + (n.event && ch === 'surface' ? 0.1 : 0)), r = u(sd, n.id, ch, 'chg');
      if (!par || r < rate || (ch === 'form' && par.niche !== n.niche)) { const to = STATES[ch][draw(ch, pull(ch, ctx), u(sd, n.id, ch, 'to'))]!; if (to !== s[ch]) { s[ch] = to; novel.push(ch); } }
    }
    // Continuous characters drift from the parent's.
    const win = Math.min(0.9, Math.max(0.02, pp.window + (u(sd, n.id, 'win') - 0.5) * 0.3 * (0.4 + moved))), buoy = pav.fluidDensity === 'thin-gaseous' ? 0 : 0.25;
    // A body's length: size runs the cells' scale up to a few metres, a little more where liquid holds it up, a little less if it must run or fly.
    const length = 0.0005 * Math.pow(10, (3.6 + buoy - 0.6 * t.mobility * (s.form === 'flying' ? 1.5 : 1)) * t.size) * (0.7 + 0.6 * u(sd, n.id, 'len'));
    const eyes = Math.round(t.sensing * 6 * (n.niche === 'ingestor' ? 1 : 0)), limbs = n.niche === 'ingestor' ? Math.round(t.mobility * 8 * (0.5 + 0.5 * u(sd, n.id, 'limbs'))) + ((ctx.fam.manipulation ?? 0) > 3 ? 2 : 0) : 0;
    m.set(n.id, { id: n.id, niche: n.niche, s, window: win, length, eyes, limbs, novel, palette: pp.palette });
  }
  cache.set(nodes, m); return m;
}
export const phenotypeOf = (w: NativeCivilization, id: string) => phenotypes(w).get(id);
