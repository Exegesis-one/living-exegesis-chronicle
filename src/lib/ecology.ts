// Common Knowledge of the living ground: a public-domain field guide, ecological succession,
// and a deterministic cell survey. No AI — every species carries a real field-guide citation,
// and what grows at any point is a pure function of its coordinates and the world's history.
import { hash } from './library';
import type { Terrain } from './naming';
import { withinSurvey, type AtlasSite, type InfillSite } from './atlas';

export interface Species { name: string; note: string; cite: string }
const HERBALL = "Gerard's Herball (1597)";
const SELBORNE = "White's Natural History of Selborne (1789)";
const BEWICK = "Bewick's History of British Birds (1797)";
const CULPEPER = "Culpeper's Complete Herbal (1653)";

/** Field guide: what each terrain grows and harbours, attested to public-domain natural histories. */
export const FIELD_GUIDE: Record<string, { trees: Species[]; plants: Species[]; animals: Species[] }> = {
  coast: {
    trees: [
      { name: 'sea-buckthorn', note: 'a grey willow-like shrub leaning from the wind', cite: HERBALL },
      { name: 'stunted sycamore', note: 'salt-burned on the seaward side', cite: SELBORNE },
    ],
    plants: [
      { name: 'samphire', note: 'a fleshy herb of the rocks, gathered for pickles', cite: HERBALL },
      { name: 'sea holly', note: 'a spiky blue-grey plant of the shingle', cite: CULPEPER },
      { name: 'marram grass', note: 'binding the dunes with matted roots', cite: SELBORNE },
      { name: 'thrift', note: 'pink cushions flowering on the cliff edge', cite: HERBALL },
    ],
    animals: [
      { name: 'oystercatcher', note: 'piping along the tideline', cite: BEWICK },
      { name: 'common seal', note: 'hauled out on the low rocks', cite: SELBORNE },
      { name: 'cormorant', note: 'drying its wings on a post', cite: BEWICK },
    ],
  },
  marsh: {
    trees: [
      { name: 'alder', note: 'loving the water, its wood enduring best where wet', cite: HERBALL },
      { name: 'osier willow', note: 'pollarded for basket rods', cite: CULPEPER },
    ],
    plants: [
      { name: 'bogbean', note: 'white-fringed flowers standing in the pools', cite: HERBALL },
      { name: 'yellow flag', note: 'sword-leaved iris at the water margin', cite: CULPEPER },
      { name: 'sphagnum moss', note: 'spongy moss that holds the brown water', cite: SELBORNE },
      { name: 'reedmace', note: 'the tall brown poker of the fen', cite: HERBALL },
    ],
    animals: [
      { name: 'bittern', note: 'booming like a distant drum in the reeds', cite: BEWICK },
      { name: 'snipe', note: 'rising zigzag from the sedge', cite: BEWICK },
      { name: 'otter', note: 'sliding down the muddy bank', cite: SELBORNE },
    ],
  },
  river: {
    trees: [
      { name: 'crack willow', note: 'leaning over the stream, twigs snapping in the hand', cite: HERBALL },
      { name: 'alder', note: 'standing knee-deep at the bend', cite: SELBORNE },
    ],
    plants: [
      { name: 'watercress', note: 'creeping in the clear shallows', cite: CULPEPER },
      { name: 'meadowsweet', note: 'creamy flowers scenting the bank', cite: HERBALL },
      { name: 'purple loosestrife', note: 'tall spikes where the current slows', cite: CULPEPER },
    ],
    animals: [
      { name: 'kingfisher', note: 'a spark of blue on a low branch', cite: BEWICK },
      { name: 'brown trout', note: 'lying in the shaded runs', cite: SELBORNE },
      { name: 'water vole', note: 'gnawing roots among the sedges', cite: SELBORNE },
    ],
  },
  lake: {
    trees: [
      { name: 'white willow', note: 'silver leaves turning in the breeze over still water', cite: HERBALL },
      { name: 'birch', note: 'pale trunks at the pebbled margin', cite: SELBORNE },
    ],
    plants: [
      { name: 'white water-lily', note: 'broad leaves sheltering the pike', cite: HERBALL },
      { name: 'bulrush', note: 'standing in ranks at the shallow end', cite: CULPEPER },
      { name: 'mare\'s-tail', note: 'green bottle-brushes rising from the shallows', cite: HERBALL },
    ],
    animals: [
      { name: 'moorhen', note: 'nodding along the lily margin', cite: BEWICK },
      { name: 'great crested grebe', note: 'diving in the open water', cite: BEWICK },
      { name: 'pike', note: 'motionless under the lilies', cite: SELBORNE },
    ],
  },
  forest: {
    trees: [
      { name: 'oak', note: 'the patriarch of the wood, a kingdom in itself', cite: HERBALL },
      { name: 'beech', note: 'smooth grey pillars under a dense shade', cite: SELBORNE },
      { name: 'hazel', note: 'coppiced stools sending up straight poles', cite: CULPEPER },
      { name: 'holly', note: 'evergreen below the bare canopy', cite: HERBALL },
    ],
    plants: [
      { name: 'bluebell', note: 'a blue haze under the spring beeches', cite: HERBALL },
      { name: 'wood anemone', note: 'white stars before the leaves close over', cite: CULPEPER },
      { name: 'hart\'s-tongue fern', note: 'glossy straps in the damp hollows', cite: HERBALL },
      { name: 'bramble', note: 'arming every clearing with briars', cite: CULPEPER },
    ],
    animals: [
      { name: 'roe deer', note: 'browsing the understory at dawn', cite: SELBORNE },
      { name: 'tawny owl', note: 'calling through the dusk', cite: BEWICK },
      { name: 'badger', note: 'a sett of many doors among the roots', cite: SELBORNE },
      { name: 'red squirrel', note: 'scolding from the canopy', cite: SELBORNE },
    ],
  },
  plain: {
    trees: [
      { name: 'hawthorn', note: 'an old thorn standing alone in the pasture', cite: HERBALL },
      { name: 'crab apple', note: 'sour fruit for the hedgerow', cite: CULPEPER },
    ],
    plants: [
      { name: 'yarrow', note: 'white umbels the mowers know well', cite: CULPEPER },
      { name: 'oxeye daisy', note: 'moon-daisies in the long grass', cite: HERBALL },
      { name: 'gorse', note: 'yellow flower and black spine on the stony ground', cite: SELBORNE },
      { name: 'wild thyme', note: 'a scented mat where the sheep graze close', cite: CULPEPER },
    ],
    animals: [
      { name: 'hare', note: 'crouched in its form in the long grass', cite: SELBORNE },
      { name: 'skylark', note: 'singing invisible high above', cite: BEWICK },
      { name: 'kestrel', note: 'hanging on the wind over the stubble', cite: BEWICK },
    ],
  },
  mountain: {
    trees: [
      { name: 'rowan', note: 'red berries against the crag', cite: HERBALL },
      { name: 'Scots pine', note: 'ruddy trunks on the high ridge', cite: SELBORNE },
    ],
    plants: [
      { name: 'heather', note: 'purple miles of ling on the moor-edge', cite: CULPEPER },
      { name: 'bilberry', note: 'dark berries among the stones', cite: HERBALL },
      { name: 'clubmoss', note: 'creeping over the high turf', cite: CULPEPER },
    ],
    animals: [
      { name: 'raven', note: 'tumbling over the crags', cite: BEWICK },
      { name: 'wild goat', note: 'sure-footed on the ledges', cite: SELBORNE },
      { name: 'golden eagle', note: 'quartering the high corrie', cite: BEWICK },
    ],
  },
  hill: {
    trees: [
      { name: 'ash', note: 'black buds and a tall grey bole on the slope', cite: HERBALL },
      { name: 'wych elm', note: 'broad leaves in the sheltered combe', cite: SELBORNE },
    ],
    plants: [
      { name: 'heather', note: 'purple miles of ling on the moor-edge', cite: CULPEPER },
      { name: 'gorse', note: 'yellow flower and black spine on the stony ground', cite: SELBORNE },
      { name: 'sheep\'s sorrel', note: 'reddening the thin upland soil', cite: CULPEPER },
    ],
    animals: [
      { name: 'buzzard', note: 'mewing as it circles the slope', cite: BEWICK },
      { name: 'adder', note: 'basking on the warm stone', cite: SELBORNE },
      { name: 'wheatear', note: 'bobbing white-rumped on the wall', cite: BEWICK },
    ],
  },
  ruin: {
    trees: [{ name: 'elder', note: 'growing from the old masonry where the jackdaws nest', cite: HERBALL }],
    plants: [
      { name: 'wallflower', note: 'yellow blooms rooted in the mortar', cite: CULPEPER },
      { name: 'ivy', note: 'binding the broken stones together', cite: HERBALL },
      { name: 'nettles', note: 'a rank bed where the hearth once stood', cite: CULPEPER },
    ],
    animals: [
      { name: 'jackdaw', note: 'chacking in the chimney', cite: BEWICK },
      { name: 'barn owl', note: 'hunting from the gable at dusk', cite: BEWICK },
    ],
  },
};
const GUIDE_FOR = (terrain: string) => FIELD_GUIDE[terrain] ?? FIELD_GUIDE['plain']!;

/** Deterministic flora and fauna for any ground point: the same coordinates always yield the same life. */
export function cellLife(x: number, y: number, terrain: Terrain | string) {
  const seed = (Math.imul(Math.round(x * 10), 73856093) ^ Math.imul(Math.round(y * 10), 19349663)) >>> 0;
  const guide = GUIDE_FOR(String(terrain));
  const pick = <T,>(list: T[], salt: number, count: number) => Array.from({ length: Math.min(count, list.length) }, (_, i) => list[((seed >>> (salt + i * 3)) + i) % list.length]!).filter((v, i, a) => a.indexOf(v) === i);
  return { trees: pick(guide.trees, 0, 2), plants: pick(guide.plants, 6, 3), animals: pick(guide.animals, 12, 2) };
}

/** Succession stages of untended ground, in the order the field guide's authors observed them. */
export const SUCCESSION = ['bare ground', 'grass and weeds', 'bramble and gorse scrub', 'a young copse', 'closed woodland'] as const;
export type SuccessionStage = number; // index into SUCCESSION

/** Untended ground climbs the succession ladder; tended ground (near buildings and homes) is kept cut back. */
export function nextStage(stage: SuccessionStage, tended: boolean): SuccessionStage {
  return tended ? Math.max(0, stage - 1) : Math.min(SUCCESSION.length - 1, stage + 1);
}

/** A point is tended when it lies close to a building or a community's home site. */
export function isTended(point: { x: number; y: number }, buildings: { x: number; y: number }[], homes: { x: number; y: number }[]): boolean {
  return [...buildings, ...homes].some(b => Math.hypot(b.x - point.x, b.y - point.y) < 7);
}

export interface CellSurvey { name: string; terrain: Terrain; description: string; flora: string[]; fauna: string[]; stage: SuccessionStage }

/** What a fully zoomed-in click discovers on blank ground: deterministic from coordinates and nearby terrain. */
export function surveyCell(x: number, y: number, terrains: (AtlasSite & { terrain?: string })[], existing: { x: number; y: number }[]): CellSurvey | null {
  if (existing.some(p => Math.hypot(p.x - x, p.y - y) < 3)) return null;
  const near = [...terrains].sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
  const terrain = (near?.terrain ?? 'plain') as Terrain;
  const life = cellLife(x, y, terrain);
  const seed = (Math.imul(Math.round(x * 10), 73856093) ^ Math.imul(Math.round(y * 10), 19349663)) >>> 0;
  const stage = (seed >>> 16) % 3; // blank ground starts anywhere in the early ladder
  const lead = life.trees[0] ?? life.plants[0]!;
  const NAMES = ['Ground', 'Hollow', 'Rise', 'Corner', 'Plot', 'Acre'];
  const name = `${lead.name.replace(/^./, c => c.toUpperCase())} ${NAMES[(seed >>> 8) % NAMES.length]}`;
  const growth = SUCCESSION[stage]!;
  const description = `${growth.replace(/^./, c => c.toUpperCase())} lies here. ${life.plants.map(p => `${p.name} — ${p.note}`).join('; ')}.`;
  return {
    name, terrain, description, stage,
    flora: [...life.trees.map(t => `${t.name} (${t.cite})`), ...life.plants.map(p => `${p.name} (${p.cite})`)],
    fauna: life.animals.map(a => `${a.name} — ${a.note} (${a.cite})`),
  };
}

/** One succession step across the survey: untended infill ground grows over, tended ground is cut back. */
export function growSuccession<T extends InfillSite & { stage?: SuccessionStage; tended?: boolean }>(
  infill: T[], buildings: { x: number; y: number }[], homes: { x: number; y: number }[],
): T[] {
  return infill.map(site => {
    const tended = isTended(site, buildings, homes);
    const stage = nextStage(site.stage ?? 1, tended);
    return stage === (site.stage ?? 1) && tended === !!site.tended ? site : { ...site, stage, tended };
  });
}

export { withinSurvey };
