import { earthActive } from './native-earth';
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
import type { DescentWorld, EcologicalNode, OrganismTraits } from './descent-types';
export type PhenotypeWorld = { descent: Pick<DescentWorld, 'seed' | 'pav' | 'origin' | 'radiation'> };

/** How fast bodies change down the tree: the chance a proposed change is tried per generation of gap, how many generations are tried at most, and how forgiving selection is. */
const DRIFT = { RATE: 0.12, MAX: 12, T: 0.5, T0: 0.05 };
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
  // Body plan and way of life (animals mostly; a plant has its own senses of them: how it is anchored, defended, how it stands in company).
  symmetry: ['none', 'radial', 'bilateral'],
  skeleton: ['none', 'hydrostatic', 'shell', 'jointed', 'internal'],
  anchor: ['none', 'taproot', 'fibrous', 'holdfast', 'buttress'],
  defence: ['none', 'armour', 'spines', 'venom', 'camouflage', 'speed'],
  rearing: ['scatter', 'eggs', 'brood', 'live'],
  society: ['solitary', 'pairs', 'groups', 'colony'],
  diet: ['none', 'grazer', 'browser', 'hunter', 'scavenger', 'parasite', 'filterer'],
  activity: ['day', 'night', 'dusk', 'any'],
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
  /** What its enzymes make: scent, taste, poison, nourishment (absent on the root). */ chem?: Chem | undefined;
  /** Fibre qualities 0..1 of a maker, when FIBRE.on. */ fibre?: Fibre | undefined;
}
const PALETTE: Record<string, readonly string[]> = {
  'high-periodic': ['green', 'yellow', 'red', 'violet', 'brown'], 'steady-thermal': ['dark red', 'black', 'bronze', 'amber', 'rust'],
  'chaotic-flaring': ['pale', 'silver', 'white', 'grey-blue', 'ash'], 'low-geothermal': ['pallid', 'ochre', 'orange', 'pink', 'clear'],
};
type Ctx = { n: EcologicalNode; t: OrganismTraits; hab: number; has: (p: string) => boolean; pav: PhenotypeWorld['descent']['pav']; cur: Record<Char, string> };
type Fam = keyof OrganismTraits;
// ── Genotype → phenotype ────────────────────────────────────────────────────────────────────────────────────────────────────────────
// A gene is a locus: its identity is where it came from (an ancestral or first-cell gene is shared by every lineage; a duplicate is its
// source again, so a copy adds dosage at the same locus; a transferred or captured gene brings its own identity; a new one is new). Each
// locus touches the characters its trait family bears on, and one more by chance of its identity, and for each pushes some states up and
// some down. A character's state is the one with the highest summed push of every gene in the genome, weighted by the gene's weight, among
// those this world and this lineage's way of life allow. So a duplication adds weight to a locus's push, a loss removes it, a point change
// shifts it, and the first cell's loci are in everyone.
const FAM_CHARS: Record<Fam, Char[]> = {
  harvest: ['organ', 'hue', 'fruit', 'cycle', 'activity'], ingestion: ['organ', 'fruit', 'store', 'diet'], mobility: ['form', 'spread', 'surface', 'diet', 'defence'], branching: ['branching', 'head', 'form', 'display', 'symmetry'],
  cohesion: ['support', 'surface', 'form', 'head', 'skeleton', 'anchor', 'society'], sensing: ['display', 'organ', 'activity', 'defence', 'society'], memory: ['display', 'society', 'rearing'], manipulation: ['organ', 'form', 'spread', 'defence', 'diet'], flexibility: ['support', 'surface', 'store', 'skeleton', 'symmetry'], size: ['cycle', 'form', 'support', 'skeleton', 'anchor', 'rearing'],
};
type G = { id: string; family: Fam; w: number; origin: string };
function locusKey(g: G, genes: readonly G[], depth = 0): string {
  if (g.origin.startsWith('dup:') && depth < 6) { const src = genes.find(x => x.id === g.origin.slice(4) && x !== g); return src ? locusKey(src, genes, depth + 1) : g.origin; }
  return g.origin === 'ancestral' || g.origin.startsWith('cell:') ? `${g.origin}:${g.id}` : g.origin.startsWith('transfer:') || g.origin.startsWith('capture:') ? `${g.origin}:${g.family}` : `${g.id}|${g.origin}`;
}
const touches = (sd: number, key: string, fam: Fam): Char[] => { const t = FAM_CHARS[fam].filter((c, i) => u(sd, key, 'touch', c) < 0.75 - 0.1 * i); t.push(CHARS[Math.floor(u(sd, key, 'extra') * CHARS.length)]!); return [...new Set(t)]; };
const push = (sd: number, key: string, ch: Char, st: number) => u(sd, key, ch, st) * 2 - 1;
/** What this world and this way of life allow: a swimmer needs liquid to hold it, a flier thin gas or small size, a maker bears fruit and an eater does not, and so on. */
function allowed(ch: Char, st: string, c: Ctx): boolean {
  const maker = c.n.niche === 'harvester', dense = c.pav.fluidDensity !== 'thin-gaseous', t = c.t;
  switch (ch) {
    case 'form': return maker ? ['film', 'mat', 'creeping', 'tufted', 'upright', 'climbing'].includes(st) && (st !== 'upright' || (t.size > 0.3 && c.hab > 0.3)) && (st !== 'film' || t.size < 0.5) : ['drifting', 'burrowing', 'crawling', 'swimming', 'walking', 'flying'].includes(st) && (st !== 'swimming' || dense && c.hab < 0.75) && (st !== 'drifting' || c.hab < 0.6) && (st !== 'flying' || (!dense || t.size < 0.4) && t.mobility > 0.3) && (st !== 'walking' || (c.hab > 0.4 && t.mobility > 0.2)) && (st !== 'drifting' || t.mobility < 0.4);
    case 'organ': return maker ? ['sheets', 'threads', 'lobes', 'spines'].includes(st) : ['filter', 'jaws', 'probe', 'beak'].includes(st) && (st !== 'filter' || dense) && (st !== 'beak' || t.size > 0.3);
    case 'fruit': return maker || st === 'none';
    case 'store': return st === 'none' || c.has(st === 'seed' ? 'bud' : 'store') || (maker && st === 'stem' && t.cohesion > 0.4);
    case 'skeleton': return maker ? st === 'none' : (st !== 'internal' && st !== 'jointed' || t.size > 0.25) && (st !== 'shell' || t.cohesion > 0.2);
    case 'anchor': return maker ? (st !== 'buttress' || t.size > 0.35) && (st !== 'holdfast' || !c.has('tether') === false || c.hab < 0.5) : st === 'none';
    case 'defence': return !(maker && st === 'speed') && (st !== 'speed' || t.mobility > 0.3) && (st !== 'armour' || t.cohesion > 0.2);
    case 'rearing': return maker ? st === 'scatter' : (c.n.repro?.provision ?? 0) < 0.35 ? st === 'scatter' || st === 'eggs' : (c.n.repro?.provision ?? 0) < 0.65 ? st !== 'scatter' && st !== 'live' : st === 'brood' || st === 'live';
    case 'society': return maker ? st === 'solitary' || st === 'colony' : (st !== 'groups' && st !== 'colony' || t.cohesion > 0.15) && (st !== 'pairs' || t.memory > 0.05 || t.sensing > 0.2);
    case 'diet': return maker ? st === 'none' : c.n.niche === 'recycler' ? st === 'scavenger' : st !== 'none' && (st !== 'filterer' || c.cur.organ === 'filter') && (c.cur.organ !== 'filter' || st === 'filterer') && (st !== 'hunter' || ['jaws', 'probe', 'beak'].includes(c.cur.organ)) && (st !== 'parasite' || t.size < 0.45);
    case 'activity': return maker ? st === 'day' : true;
    case 'symmetry': return maker || t.mobility > 0.15 || st !== 'none' ? (st !== 'bilateral' || !maker || t.branching < 0.5) : true;
    case 'spread': return st !== 'runners' || (maker && c.has('tether') && t.mobility < 0.3);
    case 'head': case 'display': return maker || ch === 'display' || st === 'single';
    default: return true;
  }
}
// ── Chemistry from the genome ───────────────────────────────────────────────────────────────────────────────────────────────────────
// This world has a small chemistry of its own: a few compounds with properties (how volatile, bitter, sweet, poisonous, nourishing, which
// light they absorb, what they smell of), drawn from the world and tilted by its solvent. The environment supplies a few feedstock
// compounds. Each locus is an enzyme that turns one compound into another; a lineage makes what its enzymes (at the weight of their genes)
// can reach from the feedstock. What it smells of, how it tastes, whether it poisons and what colour it is are read from that mix.
/** Default off, `SHARP`: how strongly the network favours its dominant compounds (cooperative kinetics: the rate an enzyme acts at rises faster than the amount of its substrate). 0 leaves the linear network, which fills a body with most of the world's compounds and so averages every property. */
export const CHEMISTRY = { SHARP: 0 };
/** Default off, `on`: a maker's fibre has a length, a strength and a softness, each read from its whole genome as the sum of its genes' weighted pushes on that quality, in units of what that many genes would give by chance (so one point change or one more copy of a locus moves it a little, and a new fibre grades from the old). */
export const FIBRE = { on: false };
export interface Fibre { length: number; strength: number; soft: number }
const N_CMP = 24, ODORS = ['sweet', 'resinous', 'sour', 'musky', 'acrid'] as const;
export interface Compound { i: number; /** How readily it links into long chains when worked (0..1): most compounds do not, a few do. A posit of this world's chemistry. */ chain: number; volatile: number; bitter: number; sweet: number; toxic: number; nutrient: number; pigment: number; hue: number; odor: typeof ODORS[number]; /** How its poison behaves when worked: lost to heat, washed out, on the surface, or stable. */ stab: 'labile' | 'soluble' | 'surface' | 'stable' }
const TILT: Record<string, Partial<Record<Compound['odor'], number>>> = { 'aqueous-rapid': { sweet: 2, sour: 1 }, 'viscous-hydrocarbon': { resinous: 3, musky: 1 }, ammoniacal: { acrid: 3, musky: 1 }, 'vapor-sparse': { sour: 1, acrid: 1, resinous: 1 } };
const compoundsCache = new WeakMap<object, Compound[]>();
export function compoundsOf(w: PhenotypeWorld): Compound[] {
  let c = compoundsCache.get(w.descent.pav); if (c) return c; const sd = w.descent.seed, tilt = TILT[w.descent.pav.fluidMedium] ?? {};
  c = Array.from({ length: N_CMP }, (_, i) => {
    const r = u(sd, 'cmp', i, 'odor') * (ODORS.length + Object.values(tilt).reduce((a, x) => a + (x ?? 0), 0)); let odor: Compound['odor'] = ODORS[Math.floor(u(sd, 'cmp', i, 'odor0') * ODORS.length)]!, acc = 0;
    for (const o of ODORS) { acc += 1 + (tilt[o] ?? 0); if (r < acc) { odor = o; break; } }
    return { i, chain: u(sd, 'cmp', i, 'chain') ** 3, volatile: u(sd, 'cmp', i, 'vol') ** 1.5, bitter: (0.55 * u(sd, 'cmp', i, 'bit') + 0.45 * u(sd, 'cmp', i, 'tox')) ** 2, sweet: u(sd, 'cmp', i, 'swe') ** 2, toxic: u(sd, 'cmp', i, 'tox') ** 3, nutrient: u(sd, 'cmp', i, 'nut'), pigment: u(sd, 'cmp', i, 'pig') ** 2, hue: Math.floor(u(sd, 'cmp', i, 'hue') * 5), odor, stab: (['labile', 'soluble', 'surface', 'stable'] as const)[Math.floor(u(sd, 'cmp', i, 'stab') * 4)]! };
  }); compoundsCache.set(w.descent.pav, c); return c;
}
export interface Chem { /** Share of the body's chemistry that links into long chains when worked. */ chain: number; toxType: Compound['stab']; scent: string; bitter: number; sweet: number; toxic: number; nutrient: number; hue: number; compounds: number; made: number[] }
function chemistry(w: PhenotypeWorld, genes: readonly G[], maker: boolean): Chem {
  const sd = w.descent.seed, cs = compoundsOf(w), conc = new Float64Array(N_CMP), mat = w.descent.pav.mineralPrecipitation;
  for (let k = 0; k < 4; k++) conc[Math.floor(u(sd, 'feed', k, mat) * N_CMP)] = 1; // what the environment supplies
  // Each locus is one enzyme; its activity is its genes' summed weight (copies add; a negative weight represses it), saturating at 0.25.
  const dose = new Map<string, number>(); for (const g of genes) { const k = locusKey(g, genes); dose.set(k, (dose.get(k) ?? 0) + g.w); }
  const enz = [...dose].filter(([, d]) => d > 0.02).map(([key, d]) => { const a = Math.floor(u(sd, key, 'from') * N_CMP); let b = Math.floor(u(sd, key, 'to') * N_CMP); if (b === a) b = (b + 1) % N_CMP; return { a, b, w: Math.min(1, d / 0.25) }; });
  if (!maker) for (let k = 0; k < 3; k++) { const i = Math.floor(u(sd, 'eat', k) * N_CMP); conc[i] = (conc[i] ?? 0) + 0.5; } // an eater takes in a few of the makers' compounds
  const eaters = new Float64Array(N_CMP); for (const e of enz) eaters[e.a]! += e.w;
  for (let round = 0; round < 8; round++) { const add = new Float64Array(N_CMP); for (const e of enz) if (conc[e.a]! > 0.01) add[e.b]! += 0.5 * (e.w / Math.max(1, eaters[e.a]!)) * conc[e.a]!; for (let i = 0; i < N_CMP; i++) conc[i] = Math.min(2, conc[i]! * 0.85 + add[i]!); if (CHEMISTRY.SHARP > 0) { let top = 0; for (let i = 0; i < N_CMP; i++) top = Math.max(top, conc[i]!); if (top > 0) for (let i = 0; i < N_CMP; i++) conc[i] = top * (conc[i]! / top) ** (1 + CHEMISTRY.SHARP); } }
  const sum = (f: (c: Compound) => number) => cs.reduce((a, c) => a + f(c) * conc[c.i]!, 0), tot = conc.reduce((a, x) => a + x, 0) || 1;
  const scentOf = cs.map(c => ({ c, v: c.volatile * conc[c.i]! })).sort((a, b) => b.v - a.v)[0]!, hueOf = cs.map(c => ({ c, v: c.pigment * conc[c.i]! })).sort((a, b) => b.v - a.v)[0]!;
  const toxOf = cs.map(c => ({ c, v: c.toxic * conc[c.i]! })).sort((a, b) => b.v - a.v)[0]!;
  return { chain: Math.min(1, cs.reduce((m, c) => Math.max(m, c.chain * conc[c.i]!), 0) / tot * 3.5), /* the strongest chain-former's share, as for poison: a broad mix averages to nothing */ toxType: toxOf.c.stab, scent: scentOf.v > 0.12 ? scentOf.c.odor : 'none', bitter: Math.min(1, sum(c => c.bitter) / tot * 1.3), sweet: Math.min(1, sum(c => c.sweet) / tot * 1.1), toxic: Math.min(1, toxOf.v / tot * 3.5) /* dose: the strongest toxin's share of the body's chemistry, so a broad mix is not poison;*/ /* the strongest toxin at its real concentration, not an average share (a broad mix of many compounds is not poison) */, nutrient: Math.min(1, sum(c => c.nutrient) / tot), hue: hueOf.v > 0.02 ? hueOf.c.hue : Math.floor(u(sd, 'nohue') * 5), compounds: [...conc].filter(x => x > 0.05).length, made: [...conc].map(x => x > 0.05 ? 1 : 0) };
}

const cache = new WeakMap<object, Map<string, Phenotype>>();
/** The root phenotype, from the first cell. Its make-up is what every lineage starts from. */
export function rootPhenotypeOf(w: PhenotypeWorld): Phenotype {
  const a = w.descent.origin.ancestor, pav = w.descent.pav, sd = w.descent.seed;
  const s = {} as Record<Char, string>; for (const ch of CHARS) s[ch] = STATES[ch][0];
  s.support = (a?.boundary.flexibility ?? 0.4) > 0.5 ? 'soft' : 'fibrous'; s.surface = (a?.boundary.retention ?? 0.5) > 0.65 ? 'crusted' : 'smooth'; s.form = 'film'; s.cycle = 'brief';
  return { id: a?.id ?? 'cell', niche: 'microbe', s, window: 0.3 + 0.4 * u(sd, 'root:win'), length: 0.00002, eyes: 0, limbs: 0, novel: [], palette: PALETTE[earthActive() ? 'high-periodic' : pav.energyFlux] ?? PALETTE['high-periodic']!, chem: undefined };
}
/** Grow one body from a genome (its lineage's, or a local variety's), starting from the parent's states. */
function grow(w: PhenotypeWorld, n: EcologicalNode, genes: G[], pp: Phenotype, gap = 0): Phenotype {
  const sd = w.descent.seed, pav = w.descent.pav, t = n.traits, s0 = {} as Record<Char, string>;
  const ctx: Ctx = { n, t, hab: n.habitat ?? 0, has: p => (n.parts as string[]).includes(p), pav, cur: s0 };
  // One pass over the genome: each locus's push on each state of each character it touches, summed at the gene's weight.
  const score = new Map<Char, number[]>(); for (const ch of CHARS) score.set(ch, STATES[ch].map(() => 0));
  for (const g of genes) { const key = locusKey(g, genes); for (const ch of touches(sd, key, g.family)) { const sc = score.get(ch)!; for (let i = 0; i < sc.length; i++) sc[i]! += g.w * push(sd, key, ch, i); } }
  const chem = chemistry(w, genes, n.niche === 'harvester'), s = { ...pp.s } as Record<Char, string>, novel: Char[] = [];
  Object.assign(s0, pp.s);
  for (const ch of CHARS) {
    if (ch === 'scent') { s.scent = chem.scent; continue; } if (ch === 'hue') { s.hue = STATES.hue[chem.hue]!; continue; }
    const sc = score.get(ch)!; let best = -1, bv = -Infinity;
    STATES[ch].forEach((st, i) => { if (allowed(ch, st, ctx) && sc[i]! > bv) { bv = sc[i]!; best = i; } });
    if (best < 0) continue;
    if (gap <= 0) { s[ch] = STATES[ch][best]!; s0[ch] = s[ch]; continue; } // a local variety is read straight from its genome
    // A lineage inherits its parent's state. Over the generations between them, changes are proposed by chance (mutation and drift) and
    // accepted by how well the lineage's genome and the world's constraints bear them out (sc), warmer where the genome is thin, so the
    // closer the genome backs a state the likelier it is kept, and a state nothing backs drifts. Deep clades keep their body plan; siblings part ways.
    let cur = STATES[ch].indexOf(pp.s[ch] as never); if (cur < 0 || !allowed(ch, pp.s[ch]!, ctx)) cur = best;
    const spread = Math.max(1e-6, Math.max(...sc) - Math.min(...sc)), T = DRIFT.T * spread + DRIFT.T0 * (1 + 2 * (1 - Math.min(1, genes.length / 40)));
    for (let k = 0; k < Math.min(DRIFT.MAX, gap); k++) {
      if (u(sd, n.id, ch, 'try', k) > DRIFT.RATE) continue; const q = Math.floor(u(sd, n.id, ch, 'to', k) * STATES[ch].length);
      if (q === cur || !allowed(ch, STATES[ch][q]!, ctx)) continue; if (u(sd, n.id, ch, 'acc', k) < Math.exp(Math.min(0, (sc[q]! - sc[cur]!) / T))) cur = q;
    }
    s[ch] = STATES[ch][cur]!; s0[ch] = s[ch];
  }
  for (const ch of CHARS) if (s[ch] !== pp.s[ch]) novel.push(ch);
  // Counted structures come from dosage: each extra copy of a locus in these families adds a repeat (a duplicated module is another limb or eye).
  const dups = (fams: Fam[]) => genes.filter(g => fams.includes(g.family) && g.origin.startsWith('dup:')).length;
  const timing = genes.reduce((a, g) => a + g.w * push(sd, locusKey(g, genes), 'cycle', 99), 0) / Math.max(1, genes.length);
  const win = Math.min(0.9, Math.max(0.02, 0.3 + 0.9 * timing + 0.3 * (n.repro?.provision ?? 0))), buoy = pav.fluidDensity === 'thin-gaseous' ? 0 : 0.25;
  const length = 0.0005 * Math.pow(10, (3.6 + buoy - 0.6 * t.mobility * (s.form === 'flying' ? 1.5 : 1)) * t.size) * (0.7 + 0.6 * u(sd, n.id, 'len'));
  const eaters = n.niche === 'ingestor', eyes = eaters ? Math.min(length < 0.01 ? 2 : length < 0.1 ? 4 : 8, Math.round(1 + 4 * t.sensing + 0.5 * dups(['sensing']))) : 0, limbs = eaters && s.form !== 'swimming' && s.form !== 'drifting' ? Math.min(12, 2 * (1 + Math.round(t.mobility * 2) + Math.floor(dups(['mobility', 'manipulation']) / 2))) : 0;
  const fq = (q: string) => Math.max(0, Math.min(1, 0.5 + 0.2 * genes.reduce((a, g) => a + g.w * (u(sd, locusKey(g, genes), q, 77) * 2 - 1), 0) / Math.sqrt(Math.max(1e-9, genes.reduce((a, g) => a + g.w * g.w, 0) / 3)))), fibre = FIBRE.on && n.niche === 'harvester' ? { length: fq('fib:length'), strength: fq('fib:strength'), soft: fq('fib:soft') } : undefined;
  return { id: n.id, niche: n.niche, s, window: win, length, eyes, limbs, novel, palette: pp.palette, chem, ...(fibre ? { fibre } : {}) };
}
const genesOf = (n: EcologicalNode): G[] => (n.genome as G[] | undefined) ?? (Object.keys(n.traits) as Fam[]).map(k => ({ id: `g:${k}:0`, family: k, w: n.traits[k], origin: 'ancestral' }));
const CK = ['bitter', 'sweet', 'toxic', 'nutrient'] as const;
const medians = new WeakMap<object, Map<string, Record<typeof CK[number], number>>>();
/** A reading is how a lineage stands against the living of its world, so it is centred on that world's median and widened. */
export function centre(w: PhenotypeWorld, p: Phenotype): Phenotype {
  const r = medians.get(w.descent.radiation.nodes)?.get(p.niche === 'harvester' ? 'maker' : 'other'); if (!r || !p.chem) return p;
  const c = { ...p.chem }; for (const k of CK) c[k] = Math.max(0, Math.min(1, 0.5 + 3 * (c[k] - r[k]))); return { ...p, chem: c };
}
export function phenotypes(w: PhenotypeWorld): Map<string, Phenotype> {
  const it = buildPhenotypes(w); let r = it.next(); while (!r.done) r = it.next(); return r.value;
}
/** The same computation as `phenotypes`, as slices: a caller on the page drives it a little at a time (`yield*`) so the first read of a large tree never freezes the screen. Same result, same cache. */
export function* buildPhenotypes(w: PhenotypeWorld): Generator<void, Map<string, Phenotype>> {
  const nodes = w.descent.radiation.nodes; let m = cache.get(nodes); if (m) return m;
  m = new Map(); let since = 0; const root = rootPhenotypeOf(w), byId = new Map(nodes.map(n => [n.id, n]));
  // Loading/inspection may reorder the retained array. Resolve the real primary
  // parent first, never silently start a later descendant from LECA again.
  for (const n of [...nodes].sort((a, b) => a.generation - b.generation)) { if (++since % 2 === 0) yield; const par = byId.get(n.parents[0] ?? ''); m.set(n.id, grow(w, n, genesOf(n), (par && m.get(par.id)) || root, Math.max(1, n.generation - (par?.generation ?? 0)))); }
  // Raw mixes are near each other (most loci are shared). Medians are taken over the living of each kind (makers, others).
  const med = new Map<string, Record<typeof CK[number], number>>(), liveOf = (g: string) => nodes.filter(n => (n.niche === 'harvester' ? 'maker' : 'other') === g && n.population > 0 && n.extinctAt === undefined);
  for (const g of ['maker', 'other']) { const r = {} as Record<typeof CK[number], number>; for (const k of CK) { const xs = liveOf(g).map(n => m!.get(n.id)?.chem?.[k]).filter((x): x is number => x !== undefined).sort((a, b) => a - b); r[k] = xs[Math.floor(xs.length / 2)] ?? 0.5; } med.set(g, r); }
  medians.set(nodes, med);
  for (const n of nodes) { const p = m.get(n.id); if (p) m.set(n.id, centre(w, p)); }
  cache.set(nodes, m); return m;
}
export { grow as growPhenotype, genesOf, locusKey };
export type { G };
export const phenotypeOf = (w: PhenotypeWorld, id: string) => phenotypes(w).get(id);
