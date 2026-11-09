// Natural history engine: founder flora and fauna from the field guide, built from ~50 discrete
// morphological features plus continuous stretches, then replayed generation by generation
// against elevation, humidity, wind and water. Crossing, drift, domestic breeding and speciation
// are deterministic functions of the places and the world clock — nothing is saved.
import { FIELD_GUIDE } from './ecology';
import { personName } from './naming';
import { hash } from './library';
import { downstream, elevation, humidity, weatherAt, windVector, type Ground } from './hydrology';

export const FAUNA_SLOTS = {
  body: ['round', 'long', 'segmented', 'serpentine', 'shelled'],
  head: ['small', 'wedge', 'broad', 'beaked', 'crested'],
  eyes: ['pair', 'four', 'six', 'single', 'stalked'],
  mouth: ['teeth', 'mandible', 'beak', 'proboscis', 'filter'],
  covering: ['fur', 'feather', 'scale', 'plate', 'bare'],
  ornament: ['none', 'horns', 'antlers', 'frill', 'spines'],
  tail: ['none', 'plume', 'stinger', 'whip', 'fan'],
  legs: ['none', 'two', 'four', 'six', 'eight'],
  wings: ['none', 'feathered', 'membrane', 'gauze'],
} as const;
export const FLORA_SLOTS = {
  habit: ['tree', 'shrub', 'herb', 'vine', 'rosette'],
  root: ['tap', 'fibrous', 'bulb', 'rhizome', 'stilt'],
  stem: ['smooth', 'ringed', 'thorned', 'woody', 'succulent'],
  leaf: ['needle', 'lance', 'round', 'lobed', 'frond'],
  arrangement: ['alternate', 'opposite', 'whorled'],
  bloom: ['none', 'star', 'bell', 'spike', 'umbel'],
  fruit: ['berry', 'pod', 'nut', 'cone', 'capsule'],
  seed: ['wind', 'water', 'animal', 'burst'],
} as const;
export type FaunaGenes = { [K in keyof typeof FAUNA_SLOTS]: (typeof FAUNA_SLOTS)[K][number] } & { segments: number };
export type FloraGenes = { [K in keyof typeof FLORA_SLOTS]: (typeof FLORA_SLOTS)[K][number] };
/** Continuous stretches (0.6–1.4) that deform the plate. */
export interface Morph { length: number; height: number; girth: number; head: number; limb: number; tail: number; leaf: number; bloom: number }
export interface Tolerance { cold: number; salt: number; drought: number }

export interface Lineage {
  id: string; kind: 'flora' | 'fauna'; name: string; binomial: string;
  genes: FaunaGenes | FloraGenes; morph: Morph; tolerance: Tolerance;
  siteIndex: number; habitat: string; parents: string[]; origin: string; generation: number;
  analogue?: string; sizeCm?: number; fangCm?: number; value?: 'milk' | 'racing' | 'fibre' | 'narcotic' | 'timber' | 'food' | 'pigment'; cite: string; domestic?: boolean; extinct?: number; note: string;
}
export interface SpeciationEvent { generation: number; kind: 'drift' | 'hybrid' | 'breed' | 'extinct' | 'spread'; text: string; lineageId: string }
export interface NaturalHistory { lineages: Lineage[]; events: SpeciationEvent[]; generation: number; years: number }

export const GENERATION_TICKS = 60;
export const PREHISTORY_YEARS = 2000;
export const YEARS_PER_GENERATION = 20;
export const MUTATION_CHANCE = 0.24;
const PREHISTORY_GENERATIONS = PREHISTORY_YEARS / YEARS_PER_GENERATION;
const MAX_LIVING = 36, MAX_GENERATIONS = 240;

const rng = (seed: number) => { let t = seed >>> 0; return () => { t = (t + 0x6d2b79f5) >>> 0; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; };
const pickOf = <T,>(list: readonly T[], r: () => number) => (() => { const value = list[Math.floor(r() * list.length)]; if (value === undefined) throw new Error('Empty natural-history bank'); return value; })();
const clampM = (n: number) => Math.max(0.6, Math.min(2.4, n));
const clamp1 = (n: number) => Math.max(-1, Math.min(1, n));

function seedMorph(r: () => number): Morph {
  const m = () => 0.75 + r() * 0.5;
  return { length: m(), height: m(), girth: m(), head: m(), limb: m(), tail: m(), leaf: m(), bloom: m() };
}
/** Slot cues from the field-guide name and note keep founders recognisable. */
function faunaFounder(name: string, note: string, r: () => number): FaunaGenes {
  const t = `${name} ${note}`.toLowerCase();
  const bird = /owl|lark|heron|gull|crow|rook|wren|swallow|kite|hawk|duck|plover|bird|thrush|finch|snipe|curlew|raven|swan|goose/.test(t);
  const insect = /beetle|moth|bee|fly|ant|spider|wasp|butterfly|gnat/.test(t);
  const fish = /trout|eel|pike|fish|salmon|minnow|perch/.test(t);
  const snake = /adder|snake|worm|slow-worm|eel/.test(t);
  const shell = /snail|crab|whelk|limpet|mussel/.test(t);
  if (bird) return { body: 'round', head: 'beaked', eyes: 'pair', mouth: 'beak', covering: 'feather', ornament: r() < 0.3 ? 'frill' : 'none', tail: r() < 0.5 ? 'fan' : 'plume', legs: 'two', wings: 'feathered', segments: 1 };
  if (insect) return { body: 'segmented', head: 'small', eyes: r() < 0.5 ? 'four' : 'six', mouth: r() < 0.5 ? 'mandible' : 'proboscis', covering: 'plate', ornament: 'spines', tail: r() < 0.3 ? 'stinger' : 'none', legs: /spider/.test(t) ? 'eight' : 'six', wings: /spider|ant|beetle/.test(t) ? 'none' : 'gauze', segments: 3 };
  if (snake) return { body: 'serpentine', head: 'wedge', eyes: 'pair', mouth: 'teeth', covering: 'scale', ornament: 'none', tail: 'whip', legs: 'none', wings: 'none', segments: 5 };
  if (fish) return { body: 'long', head: 'wedge', eyes: 'pair', mouth: 'filter', covering: 'scale', ornament: 'spines', tail: 'fan', legs: 'none', wings: 'none', segments: 1 };
  if (shell) return { body: 'shelled', head: 'small', eyes: 'stalked', mouth: 'filter', covering: 'plate', ornament: 'none', tail: 'none', legs: 'six', wings: 'none', segments: 2 };
  return { body: r() < 0.5 ? 'long' : 'round', head: pickOf(['small', 'broad', 'wedge'] as const, r), eyes: 'pair', mouth: 'teeth', covering: 'fur', ornament: /deer|stag|ram|goat|ox|cattle/.test(t) ? (/deer|stag/.test(t) ? 'antlers' : 'horns') : 'none', tail: pickOf(['whip', 'plume', 'none'] as const, r), legs: 'four', wings: /bat/.test(t) ? 'membrane' : 'none', segments: 1 };
}
function floraFounder(name: string, note: string, tree: boolean, r: () => number): FloraGenes {
  const t = `${name} ${note}`.toLowerCase();
  return {
    habit: tree ? 'tree' : /ivy|bindweed|vine|briony|honeysuckle/.test(t) ? 'vine' : /thorn|bramble|gorse|buckthorn|broom|hazel|elder/.test(t) ? 'shrub' : /plantain|dandelion|daisy/.test(t) ? 'rosette' : 'herb',
    root: /reed|rush|sedge|iris/.test(t) ? 'rhizome' : /onion|garlic|bluebell|lily/.test(t) ? 'bulb' : /mangrove|alder/.test(t) ? 'stilt' : tree ? 'tap' : pickOf(['fibrous', 'tap'] as const, r),
    stem: /thorn|bramble|gorse|rose|holly/.test(t) ? 'thorned' : tree ? 'woody' : /samphire|stonecrop|houseleek/.test(t) ? 'succulent' : /reed|grass|rush/.test(t) ? 'ringed' : 'smooth',
    leaf: /pine|fir|yew|juniper|gorse/.test(t) ? 'needle' : /fern|bracken/.test(t) ? 'frond' : /oak|maple|sycamore/.test(t) ? 'lobed' : /willow|reed|grass/.test(t) ? 'lance' : pickOf(FLORA_SLOTS.leaf, r),
    arrangement: pickOf(FLORA_SLOTS.arrangement, r),
    bloom: tree && r() < 0.5 ? 'none' : /bell|foxglove|harebell/.test(t) ? 'bell' : /cow parsley|hemlock|elder|yarrow/.test(t) ? 'umbel' : /loosestrife|mullein|orchis/.test(t) ? 'spike' : pickOf(FLORA_SLOTS.bloom, r),
    fruit: /oak|hazel|beech|chestnut|walnut/.test(t) ? 'nut' : /pine|fir|alder/.test(t) ? 'cone' : /pea|vetch|broom|gorse/.test(t) ? 'pod' : /berry|bramble|elder|holly|rowan|thorn|buckthorn/.test(t) ? 'berry' : 'capsule',
    seed: /dandelion|willow|thistle|sycamore|ash|birch/.test(t) ? 'wind' : /alder|iris|sedge|reed/.test(t) ? 'water' : /gorse|broom|balsam/.test(t) ? 'burst' : 'animal',
  };
}

const LATIN_ROOT: Record<string, string> = { round: 'globo', long: 'longi', segmented: 'articulo', serpentine: 'serpi', shelled: 'testudo', tree: 'arbori', shrub: 'frutico', herb: 'herbi', vine: 'scando', rosette: 'roseo' };
const LATIN_TRAIT: Record<string, string> = { fur: 'villosus', feather: 'pennatus', scale: 'squamosus', plate: 'loricatus', bare: 'nudus', needle: 'acicularis', lance: 'lanceolatus', round: 'orbicularis', lobed: 'lobatus', frond: 'filicinus' };
const PLACE_LATIN = (place: string) => `${place.toLowerCase().replace(/[^a-z]/g, '').slice(0, 6) || 'loc'}ensis`;
function binomial(l: Pick<Lineage, 'genes' | 'kind'>, place: string) {
  const g = l.genes as Record<string, string>;
  const root = LATIN_ROOT[g['body'] ?? g['habit'] ?? ''] ?? 'varia';
  const trait = LATIN_TRAIT[g['covering'] ?? g['leaf'] ?? ''] ?? 'mutabilis';
  return `${root[0]!.toUpperCase()}${root.slice(1)}${l.kind === 'flora' ? 'phyllum' : 'therium'} ${place ? PLACE_LATIN(place) : trait}`;
}

/** Morphological distance between two lineages: discrete slot mismatches plus stretch drift. */
export function distance(a: Pick<Lineage, 'genes' | 'morph'>, b: Pick<Lineage, 'genes' | 'morph'>) {
  const ga = a.genes as Record<string, unknown>, gb = b.genes as Record<string, unknown>;
  let d = 0;
  for (const k of Object.keys(ga)) if (ga[k] !== gb[k]) d += 1;
  for (const k of Object.keys(a.morph) as (keyof Morph)[]) d += Math.abs(a.morph[k] - b.morph[k]) * 2;
  return d;
}

export interface Site extends Ground { name: string; terrain?: string | undefined }
interface Env { cold: number; salt: number; drought: number; height: number; wet: number }
function envAt(site: Site, sites: Site[], seed: number, temp: number): Env {
  const height = elevation(site, sites, seed), wet = humidity(site, sites, seed);
  return { height, wet, cold: clamp1(height * 1.4 - temp), salt: site.terrain === 'coast' || site.terrain === 'marsh' ? 0.8 : -0.4, drought: clamp1(0.5 - wet * 1.2) };
}
const fit = (l: Lineage, e: Env) => -(Math.abs(l.tolerance.cold - e.cold) + Math.abs(l.tolerance.salt - e.salt) + Math.abs(l.tolerance.drought - e.drought));

/** Founders: two plants, one tree and one or two animals per charted terrain, cited to the field guide. */
function founders(sites: Site[], seed: number): Lineage[] {
  const out: Lineage[] = [];
  sites.slice(0, 6).forEach((site, i) => {
    const guide = FIELD_GUIDE[site.terrain ?? 'plain'] ?? FIELD_GUIDE['plain']!;
    const r = rng(hash(`${seed}:founders:${site.name}`));
    const tree = guide.trees[Math.floor(r() * guide.trees.length)];
    const plant = guide.plants[Math.floor(r() * guide.plants.length)];
    const beast = guide.animals[Math.floor(r() * guide.animals.length)];
    const e = envAt(site, sites, seed, 0.5);
    const make = (sp: { name: string; note: string; cite: string }, kind: 'flora' | 'fauna', isTree = false): Lineage => {
      const rr = rng(hash(`${seed}:${sp.name}`));
      const genes = kind === 'fauna' ? faunaFounder(sp.name, sp.note, rr) : floraFounder(sp.name, sp.note, isTree, rr);
      const l: Lineage = { id: `${kind}-${i}-${sp.name}`, kind, name: sp.name, binomial: '', genes, morph: seedMorph(rr), tolerance: { cold: e.cold, salt: e.salt, drought: e.drought }, siteIndex: i, habitat: site.terrain ?? 'plain', parents: [], origin: site.name, generation: 0, analogue: sp.name, sizeCm: kind === 'flora' ? (isTree ? 900 : 55) : /goat|deer|seal|badger|otter/.test(sp.name) ? 120 : /hare|trout|pike/.test(sp.name) ? 50 : 30, fangCm: 0, value: kind === 'flora' ? (isTree ? 'timber' : 'food') : 'food', cite: sp.cite, note: sp.note };
      l.name = localName(l, site, 0);
      l.binomial = binomial(l, '');
      return l;
    };
    if (tree && !out.some(o => o.analogue === tree.name)) out.push(make(tree, 'flora', true));
    if (plant && !out.some(o => o.analogue === plant.name)) out.push(make(plant, 'flora'));
    if (beast && !out.some(o => o.analogue === beast.name)) out.push(make(beast, 'fauna'));
  });
  return out;
}

/** Names are given by the local naming dialect, never arbitrary syllable stamps. */
function localName(l: Lineage, site: Site, generation: number) {
  const cue = `${l.analogue ?? l.name} ${Object.values(l.genes).join(' ')} ${l.value ?? 'food'} ${site.terrain ?? 'land'}`;
  return personName(cue, generation % 7, l.kind === 'flora', l.siteIndex).name;
}

/** Cross two lineages slot by slot (dominance by seeded coin), averaging stretches. */
export function cross(a: Lineage, b: Lineage, r: () => number): Pick<Lineage, 'genes' | 'morph' | 'tolerance'> {
  const ga = a.genes as Record<string, unknown>, gb = b.genes as Record<string, unknown>;
  const genes: Record<string, unknown> = {};
  for (const k of Object.keys(ga)) genes[k] = r() < 0.5 ? ga[k] : gb[k];
  const morph = {} as Morph;
  for (const k of Object.keys(a.morph) as (keyof Morph)[]) morph[k] = clampM((a.morph[k] + b.morph[k]) / 2 + (r() - 0.5) * 0.15);
  return { genes: genes as Lineage['genes'], morph, tolerance: { cold: (a.tolerance.cold + b.tolerance.cold) / 2, salt: (a.tolerance.salt + b.tolerance.salt) / 2, drought: (a.tolerance.drought + b.tolerance.drought) / 2 } };
}

/** Selection: stretches and slots shift towards what the local ground rewards (Bergmann, xerophytes, wind-flattening). */
function adapt(l: Lineage, e: Env, r: () => number, wind: number): Lineage {
  const m = { ...l.morph }, g = { ...l.genes } as Record<string, string | number>;
  const t = { ...l.tolerance };
  t.cold += (e.cold - t.cold) * 0.08; t.salt += (e.salt - t.salt) * 0.08; t.drought += (e.drought - t.drought) * 0.08;
  const jit = () => (r() - 0.5) * 0.06;
  if (l.kind === 'fauna') {
    m.girth = clampM(m.girth + e.cold * 0.02 + jit());
    m.limb = clampM(m.limb - e.cold * 0.015 + jit());
    m.length = clampM(m.length + jit());
    if (e.cold > 0.4 && g['covering'] === 'bare' && r() < 0.2) g['covering'] = 'fur';
    if (e.drought > 0.3 && g['covering'] === 'fur' && r() < 0.08) g['covering'] = 'scale';
    if (r() < MUTATION_CHANCE) { const k = pickOf(['ornament', 'tail', 'eyes', 'head', 'legs', 'covering', 'mouth'] as const, r); g[k] = pickOf(FAUNA_SLOTS[k], r); }
  } else {
    m.height = clampM(m.height - e.cold * 0.02 - wind * 0.01 + jit());
    m.leaf = clampM(m.leaf - e.drought * 0.025 + e.wet * 0.01 + jit());
    m.bloom = clampM(m.bloom + jit());
    if (e.drought > 0.35 && g['stem'] !== 'succulent' && r() < 0.06) g['stem'] = 'succulent';
    if (e.cold > 0.45 && g['leaf'] !== 'needle' && r() < 0.05) g['leaf'] = 'needle';
    if (e.wet > 0.6 && r() < 0.05) g['seed'] = 'water';
    if (r() < MUTATION_CHANCE) { const k = pickOf(['bloom', 'fruit', 'arrangement', 'root', 'stem', 'leaf'] as const, r); g[k] = pickOf(FLORA_SLOTS[k], r); }
  }
  let value: Lineage['value'] = 'food';
  if (l.kind === 'fauna') {
    if (g['covering'] === 'fur' && g['legs'] === 'four' && /hare|goat|deer|seal|badger|otter|vole|squirrel/.test(l.analogue ?? '') && e.wet > 0.35) value = 'milk';
    else if (g['legs'] === 'four' && m.limb > 1.1) value = 'racing';
    else if (g['covering'] === 'fur' || g['covering'] === 'feather') value = 'fibre';
  } else {
    if (g['bloom'] === 'bell' && g['fruit'] === 'capsule' && e.wet > 0.35) value = 'narcotic';
    else if (g['stem'] === 'woody' && (l.sizeCm ?? 0) >= 150) value = 'timber';
    else if (g['root'] === 'rhizome' || g['stem'] === 'ringed') value = 'fibre';
    else if (g['fruit'] === 'berry' && e.salt > 0) value = 'pigment';
  }
  const sizeCm = Math.max(5, Math.min(l.kind === 'flora' ? 2400 : 400, (l.sizeCm ?? 50) * (1 + (r() - 0.46) * 0.06)));
  const fangCm = l.kind === 'fauna' && g['mouth'] === 'teeth' ? Math.max(0.5, Math.min(13, (l.fangCm ?? 0) + (r() - 0.35))) : 0;
  return { ...l, sizeCm, fangCm, value, morph: m, genes: g as Lineage['genes'], tolerance: t };
}

/** Pick where offspring land: seeds ride the wind or the stream, beasts wander to the nearest ground. */
function disperse(l: Lineage, sites: Site[], seed: number, wx: { x: number; y: number }, r: () => number): number {
  const here = sites[l.siteIndex]!;
  const g = l.genes as Record<string, string>;
  if (l.kind === 'flora' && g['seed'] === 'water') { const d = downstream(here, sites, seed); return d ? sites.indexOf(d) : l.siteIndex; }
  const scored = sites.map((s, i) => {
    if (i === l.siteIndex) return { i, score: -Infinity };
    const dx = s.x - here.x, dy = s.y - here.y, dist = Math.hypot(dx, dy) || 1;
    const along = (dx * wx.x + dy * wx.y) / dist;
    const windBias = l.kind === 'flora' && g['seed'] === 'wind' ? along * 30 : 0;
    return { i, score: -dist + windBias + r() * 8 };
  }).sort((a, b) => b.score - a.score);
  return scored[0]?.i ?? l.siteIndex;
}

const cache = new Map<string, NaturalHistory>();
/**
 * Replays natural history up to the current generation. `tended` lists site indexes under a
 * settlement's hand, where herders and growers select domestic varieties.
 */
export function naturalHistory(sites: Site[], ticks: number, seed = 0, tended: number[] = []): NaturalHistory {
  const generation = PREHISTORY_GENERATIONS + Math.min(MAX_GENERATIONS, Math.floor(Math.max(0, ticks) / GENERATION_TICKS));
  const key = `${seed}|${generation}|${sites.map(s => `${s.name}:${s.terrain}:${Math.round(s.x)},${Math.round(s.y)}`).join(';')}|${tended.join(',')}`;
  const hit = cache.get(key); if (hit) return hit;
  if (!sites.length) return { lineages: [], events: [], generation, years: generation * YEARS_PER_GENERATION };
  let living = founders(sites, seed);
  const dead: Lineage[] = [], events: SpeciationEvent[] = [];
  // Ancestors remain for drift comparison so distance accumulates rather than resets.
  const ancestor = new Map(living.map(l => [l.id, l]));
  const archive = new Map(living.map(l => [l.id, { ...l }]));
  let serial = 0;
  // One shared weather draw per generation (a region's weather, not a site's), so its wetness is the
  // landscape's average humidity rather than a hardcoded mid-value — a marsh-pocked region now runs
  // wetter generations than a dry upland one, same as envAt already varies temperature per site.
  const regionWetness = sites.length ? sites.reduce((sum, p) => sum + humidity(p, sites, seed), 0) / sites.length : 0.5;
  for (let gen = 1; gen <= generation; gen++) {
    const w = weatherAt(gen * GENERATION_TICKS, seed, regionWetness), wx = windVector(w);
    const r = rng(hash(`${seed}:gen:${gen}`));
    living = living.map(l => adapt(l, envAt(sites[l.siteIndex]!, sites, seed, w.temperature), r, w.strength));
    const born: Lineage[] = [];
    for (const l of living) {
      // Drift speciation: a population far from its founder form becomes its own species.
      const anc = ancestor.get(l.id) ?? l;
      if (distance(l, anc) > 2.8 && r() < 0.5 && born.length < 4) {
        const site = sites[l.siteIndex]!;
        const child: Lineage = { ...l, id: `line-${seed}-${++serial}`, name: localName(l, site, gen), parents: [l.id], origin: site.name, generation: gen, note: `drifted from the ${l.name} in the ${w.season} of generation ${gen}` };
        child.binomial = binomial(child, site.name);
        archive.set(child.id, child);
        born.push(child); ancestor.set(l.id, l); ancestor.set(child.id, child);
        events.push({ generation: gen, kind: 'drift', lineageId: child.id, text: `At ${site.name.split(',')[0]}, the ${l.name} drifted far enough to become the ${child.name} (${child.binomial}).` });
      }
      // Spread: an offshoot founds a population on new ground.
      if (r() < 0.06 && born.length < 6) {
        const to = disperse(l, sites, seed, wx, r);
        if (to !== l.siteIndex && !living.concat(born).some(o => o.name === l.name && o.siteIndex === to)) {
          const site = sites[to]!, how = l.kind === 'fauna' ? 'wandered' : (l.genes as FloraGenes).seed === 'water' ? 'was carried downstream' : (l.genes as FloraGenes).seed === 'wind' ? `blew ${w.windName}` : 'was carried';
          const off: Lineage = { ...l, id: `line-${seed}-${++serial}`, parents: [l.id], origin: site.name, siteIndex: to, habitat: site.terrain ?? 'plain', generation: gen };
          archive.set(off.id, off); born.push(off); ancestor.set(off.id, l);
          events.push({ generation: gen, kind: 'spread', lineageId: off.id, text: `The ${l.name} ${how} to ${site.name.split(',')[0]}.` });
        }
      }
    }
    // Crossing: compatible neighbours at the same ground interbreed or cross-pollinate.
    for (let i = 0; i < living.length; i++) for (let j = i + 1; j < living.length; j++) {
      const a = living[i]!, b = living[j]!;
      if (a.kind !== b.kind || a.siteIndex !== b.siteIndex || a.name === b.name) continue;
      const ga = a.genes as Record<string, string>, gb = b.genes as Record<string, string>;
      const compatible = a.kind === 'fauna' ? ga['body'] === gb['body'] || ga['covering'] === gb['covering'] : ga['habit'] === gb['habit'] || ga['bloom'] === gb['bloom'];
      if (!compatible || r() > 0.06 || born.length >= 8) continue;
      const mix = cross(a, b, r), site = sites[a.siteIndex]!;
      const child: Lineage = { ...a, ...mix, id: `line-${seed}-${++serial}`, name: localName({ ...a, ...mix }, site, gen), parents: [a.id, b.id], origin: site.name, generation: gen, note: `${a.kind === 'flora' ? 'cross-pollinated' : 'bred'} from the ${a.name} and the ${b.name}`, cite: [...new Set([...a.cite.split('; '), ...b.cite.split('; ')])].join('; ') };
      child.binomial = binomial(child, site.name);
      archive.set(child.id, child); born.push(child); ancestor.set(child.id, child);
      events.push({ generation: gen, kind: 'hybrid', lineageId: child.id, text: `At ${site.name.split(',')[0]}, the ${a.name} and the ${b.name} ${a.kind === 'flora' ? 'cross-pollinated' : 'interbred'}, giving the ${child.name}.` });
    }
    // Domestic breeding: tended ground selects for fruit, bloom and girth.
    for (const l of living) if (gen > PREHISTORY_GENERATIONS && tended.includes(l.siteIndex) && !l.domestic && r() < 0.05 && born.length < 10) {
      const m = { ...l.morph };
      if (l.kind === 'flora') { m.bloom = clampM(m.bloom + 0.25); m.leaf = clampM(m.leaf + 0.15); } else { m.girth = clampM(m.girth + 0.25); m.limb = clampM(m.limb - 0.1); }
      const site = sites[l.siteIndex]!;
      const child: Lineage = { ...l, morph: m, id: `line-${seed}-${++serial}`, name: `${l.kind === 'flora' ? 'garden' : 'penned'} ${l.name}`, parents: [l.id], origin: site.name, generation: gen, domestic: true, note: `selected by the growers and herders of ${site.name.split(',')[0]}` };
      child.binomial = `${binomial(child, site.name)} var. domestica`;
      archive.set(child.id, child); born.push(child); ancestor.set(child.id, child);
      events.push({ generation: gen, kind: 'breed', lineageId: child.id, text: `Settlers at ${site.name.split(',')[0]} bred a ${child.name}.` });
    }
    living = living.concat(born);
    // Extinction: the worst-fitted give way when the ground is crowded or hostile.
    living.sort((a, b) => fit(b, envAt(sites[b.siteIndex]!, sites, seed, w.temperature)) - fit(a, envAt(sites[a.siteIndex]!, sites, seed, w.temperature)));
    while (living.length > MAX_LIVING) {
      // Crowding cannot erase an entire regional food web: keep plants and animals on each ground.
      let index = -1;
      for (let i = living.length - 1; i >= 0; i--) {
        const l = living[i];
        if (l && living.filter(o => o.kind === l.kind && o.siteIndex === l.siteIndex).length > 2) { index = i; break; }
      }
      if (index < 0) break;
      const gone = living[index];
      if (!gone) break;
      living.splice(index, 1);
      dead.push({ ...gone, extinct: gen }); archive.set(gone.id, { ...(archive.get(gone.id) ?? gone), extinct: gen });
      events.push({ generation: gen, kind: 'extinct', lineageId: gone.id, text: `The ${gone.name} at ${sites[gone.siteIndex]!.name.split(',')[0]} died out.` });
    }
  }
  for (const l of living) archive.set(l.id, l);
  const current = new Set(living.map(l => l.id));
  const out = { lineages: [...living, ...[...archive.values()].filter(l => !current.has(l.id)).map(l => l.extinct ? l : { ...l, extinct: generation })], events, generation, years: generation * YEARS_PER_GENERATION };
  if (cache.size > 8) cache.clear();
  cache.set(key, out);
  return out;
}

/** Plain-language description of a specimen's form, for the encyclopedia. */
export function describe(l: Lineage): string {
  if (l.kind === 'fauna') {
    const g = l.genes as FaunaGenes;
    const eyes = { pair: 'two eyes', four: 'four eyes', six: 'six eyes', single: 'one eye', stalked: 'eyes on stalks' }[g.eyes];
    const mouth = { teeth: 'toothed jaws', mandible: 'pincer-like jaws', beak: 'a beak', proboscis: 'a long feeding tube', filter: 'a filtering mouth' }[g.mouth];
    const covering = { fur: 'furred', feather: 'feathered', scale: 'scaled', plate: 'armoured', bare: 'bare-skinned' }[g.covering];
    return `A descendant of the ${l.analogue ?? 'ancestral animal'}, about ${Math.round(l.sizeCm ?? 50)} cm long${(l.fangCm ?? 0) > 2 ? ` with ${Math.round(l.fangCm ?? 0)} cm protruding fangs` : ''}. Valued for ${useOf(l)}. A ${l.morph.girth > 1.1 ? 'heavy' : l.morph.girth < 0.85 ? 'slender' : ''} ${g.body} ${covering} creature with a ${g.head} head, ${eyes} and ${mouth}${g.ornament !== 'none' ? `, bearing ${g.ornament === 'frill' ? 'a frill' : g.ornament}` : ''}; ${g.legs === 'none' ? 'legless' : `${g.legs} legs`}${g.wings !== 'none' ? `, ${g.wings} wings` : ''}${g.tail !== 'none' ? `, and a ${g.tail} tail` : ''}.`.replace(/\s+/g, ' ');
  }
  const g = l.genes as FloraGenes;
  const fruit = g.fruit === 'berry' ? 'berries' : `${g.fruit}s`;
  return `A descendant of ${l.analogue ?? 'ancestral plants'}, about ${Math.round(l.sizeCm ?? 55)} cm tall. Valued for ${useOf(l)}. A ${g.habit} with ${g.root} roots, a ${g.stem} stem and ${g.arrangement} ${g.leaf} leaves${g.bloom !== 'none' ? `, ${g.bloom}-shaped blooms` : ''}, bearing ${fruit}; seeds disperse ${g.seed === 'burst' ? 'from bursting pods' : `by ${g.seed === 'animal' ? 'animals' : g.seed}`}.`.replace(/\s+/g, ' ');
}

export function useOf(l: Lineage): string {
  return ({ milk: 'milk from managed herds', racing: 'its speed in coursing races', fibre: 'fibres for cordage and cloth', narcotic: 'a sleep-inducing sap, traded as dreamweed', timber: 'building timber and carving stock', food: 'food', pigment: 'dye for cloth and markings' })[l.value ?? 'food'];
}
/** Complete parent graph, root first; no forgotten or fabricated ancestor IDs. */
export function ancestryOf(h: NaturalHistory, id: string): Lineage[] {
  const byId = new Map(h.lineages.map(l => [l.id, l]));
  const seen = new Set<string>(), out: Lineage[] = [];
  const visit = (key: string) => { if (seen.has(key)) return; seen.add(key); const l = byId.get(key); if (!l) return; l.parents.forEach(visit); out.push(l); };
  visit(id); return out;
}
