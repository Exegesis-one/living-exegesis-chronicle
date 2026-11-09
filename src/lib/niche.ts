// Human capacities and ecological niches. Each person has passage-derived capacities (body, hands,
// wits, conscience, willingness to change); each settlement offers resources read from its own ground,
// neighbouring ground and animals. People weigh what the land offers, what they can do and how crowded
// a trade already is, so a tenth fisher becomes the first fowler instead. Illicit trades open only to
// those whose disposition and circumstances allow. Pure and deterministic; nothing new is saved.
import { hash } from './library';
import type { AmnesiacState, CharacterCard, Community } from './amnesiac';
import type { Material } from './livelihood';
import { resourcesAt } from './living-natural-history';
import { activeApparatusEffects } from './functional-niches';
import { LANDSCAPE_TRADES, apparatusWorks, landscapeTradeStatus } from './landscape-trades';
import { composeTrades, parseComposedTrade, type ComposedTrade } from './composed-trades';
import { DEFAULT_FOOD, type MechanicalRegime } from './materials-science';
import type { HumanGenome } from './human-genetics';

export type Capacity = 'brawn' | 'dexterity' | 'cunning' | 'scruple' | 'plasticity';
export type Capacities = Record<Capacity, number>;
const CUES: [Capacity, RegExp, RegExp][] = [
  ['brawn', /strong|broad|mighty|heavy|giant|stout|labour|iron|oak|bull/i, /weak|frail|thin|sick|faint|pale|old/i],
  ['dexterity', /fine|quick|nimble|deft|needle|thread|delicate|swift|light/i, /clumsy|slow|heavy|blind|lame/i],
  ['cunning', /think|reckon|wise|clever|count|scheme|subtle|secret|learn|know/i, /simple|fool|dull|plain|innocent/i],
  ['scruple', /god|holy|faith|honest|true|law|pray|duty|just|righteous/i, /steal|lie|thief|cheat|sin|wicked|greed|gold|vice|devil/i],
  ['plasticity', /wander|change|new|strange|young|far|voyage|seek|curious/i, /old|ancient|always|custom|stone|fixed|father/i],
];
const clamp = (n: number) => Math.max(-2, Math.min(2, n));
/** Capacities from the person's own formative reading plus a seeded constitution (-2..2 each). */
export function capacitiesOf(c: CharacterCard): Capacities {
  const text = c.reading ? [...c.reading.finalOutput.characterTraits, ...c.reading.finalOutput.keywords, ...c.reading.finalOutput.principles].join(' ') : `${c.memory?.citation.text ?? ''} ${c.entries.find(e => e.field === 'Name')?.citation.text ?? ''}`;
  const out = {} as Capacities;
  for (const [k, plus, minus] of CUES) {
    const saved = c.capacities?.[k];
    if (saved !== undefined) { out[k] = clamp(saved); continue; }
    const roll = (hash(`${c.id}#cap#${k}`) >>> 0) % 5 - 2;
    out[k] = clamp(roll + (plus.test(text) ? 1 : 0) - (minus.test(text) ? 1 : 0));
  }
  return out;
}
/** A child's capacities: the parents' mean, a small seeded mutation, then the childhood they had
 *  (a hungry house thins the frame; a poor one sharpens the wits and loosens the law). */
export function inheritCapacities(id: string, mother: CharacterCard, father: CharacterCard, childhood: { hungry: boolean; poor: boolean }): Capacities {
  const m = capacitiesOf(mother), f = capacitiesOf(father), out = {} as Capacities;
  for (const [k] of CUES) {
    const drift = ((hash(`${id}#inherit#${k}`) >>> 0) % 3) - 1;
    let v = Math.round((m[k] + f[k]) / 2 + drift);
    if (childhood.hungry && k === 'brawn') v -= 1;
    if (childhood.poor && k === 'cunning') v += 1;
    if (childhood.poor && k === 'scruple') v -= 1;
    out[k] = clamp(v) || 0; // never -0, so saves round-trip exactly
  }
  return out;
}
export const CAPACITY_WORDS: Record<Capacity, [string, string]> = {
  brawn: ['strong in the back', 'slight of frame'], dexterity: ['quick with the hands', 'heavy-handed'],
  cunning: ['sharp at reckoning', 'plain in thought'], scruple: ['careful of the law', 'loose with right and wrong'],
  plasticity: ['quick to try new work', 'set in the old ways'],
};
export function describeCapacities(c: CharacterCard): string {
  const k = capacitiesOf(c);
  const marked = (Object.keys(k) as Capacity[]).filter(x => Math.abs(k[x]) >= 2).map(x => CAPACITY_WORDS[x][k[x] > 0 ? 0 : 1]);
  return marked.length ? marked.join(', ') : 'ordinary in body and temper';
}

/** A way of living: what ground it needs, who suits it, what it gathers, carries and builds. */
export interface Niche {
  trade: string; ground: RegExp; fit: Partial<Capacities>; gathers: Material[]; kit: string; building: string; detail: string;
  resource?: string; illicit?: boolean; /** Social conditions: coins in circulation, inequality, existing trades. */
  needs?: (ctx: NicheContext) => boolean; tier?: number; /** Built from a lineage in reach × an operation its matter affords. */ composed?: boolean;
  /** Work that answers disorder; crime/resentment magnitude pulls labour toward it (structural, not name-matched). */ restoresOrder?: boolean;
}
export interface NicheContext { ground: string; counts: Record<string, number>; coins: number; population: number; resentment: number; uses: string[]; resources?: { id: string; name: string; value: string; kind: string; regime?: MechanicalRegime | undefined }[]; crimes?: number; generations?: number; techs?: number; myths?: number; landscapeTrades?: { working: string[]; fossil: string[] }; /** Child trades budded from held technique lineages in this settlement. */ speciated?: string[]; /** Residents whose food is exhausted (same default as `lifeOf`: food 3 when unrecorded). */ hunger?: number; culture?: Partial<Record<'order' | 'piety' | 'openness' | 'martial' | 'thrift' | 'revelry', number>> }

export const NICHES: Niche[] = [
  { trade: 'Fisher', ground: /coast|river|lake|trout|pike|shallow|inlet|creek/i, fit: { brawn: 1 }, gathers: ['fish'], kit: 'hemp fishing net and bone netting needle', building: 'fish weir with drying frames', detail: 'with wattle fences across the run' },
  { trade: 'Wildfowler', ground: /marsh|reed|snipe|bittern|duck|moorhen|heron|fen|sedge/i, fit: { dexterity: 1, plasticity: 1 }, gathers: ['meat', 'fleece'], kit: 'horsehair bird-snare and willow decoy pipe', building: 'fowling hide', detail: 'with a reed screen over the pool' },
  { trade: 'Eel trapper', ground: /eel|silt|oxbow|willow|creek|brook|dark water|carr/i, fit: { dexterity: 1 }, gathers: ['fish'], kit: 'wicker eel hive and tarred line', building: 'eel stage', detail: 'with hives hung to drain beneath a plank walk' },
  { trade: 'Reed cutter', ground: /reed|rush|sedge|fen|marsh/i, fit: { brawn: 1 }, gathers: ['timber'], kit: 'curved reed hook and hemp binder', building: 'reed stack yard', detail: 'with bundled reed stood to dry in ranks' },
  { trade: 'Peat cutter', ground: /peat|bog|moss|mire|turf/i, fit: { brawn: 2, plasticity: -1 }, gathers: ['timber'], kit: 'ash-handled turf slane and drying barrow', building: 'turf stack', detail: 'with cut peats stacked in open lattices' },
  { trade: 'Small-game trapper', ground: /hare|rabbit|partridge|grass|stubble|bramble|squirrel/i, fit: { dexterity: 1, cunning: 1 }, gathers: ['meat', 'pelt'], kit: 'wire snares and horn-handled skinning knife', building: 'skinning shed', detail: 'with pelts stretched on frames along the wall' },
  { trade: 'Hunter', ground: /deer|boar|goat|forest|wood|ridge/i, fit: { brawn: 1, dexterity: 1 }, gathers: ['meat', 'pelt'], kit: 'yew bow and quiver of fletched arrows', building: 'hunting lodge', detail: 'with antlers over the door and a hanging larder' },
  { trade: 'Honey seeker', ground: /bee|hollow trunk|heath|gorse|flower|lime|clover/i, fit: { dexterity: 1, scruple: 0 }, gathers: ['herbs'], kit: 'smudge pot and birchbark creel', building: 'bee bole wall', detail: 'with straw skeps set into niches of the wall' },
  { trade: 'Coppice worker', ground: /hazel|coppice|willow|pollard|poles/i, fit: { brawn: 1, plasticity: 0 }, gathers: ['timber'], kit: 'billhook and froe', building: 'hurdle yard', detail: 'with woven hurdles leaning in stacks' },
  { trade: 'Basketmaker', ground: /willow|osier|rush|withy|reed/i, fit: { dexterity: 2 }, gathers: ['timber'], kit: 'bodkin and rapping iron', building: 'withy shed', detail: 'with soaking troughs for the rods' },
  { trade: 'Bark peeler', ground: /oak|alder|birch|forest|copse/i, fit: { brawn: 1 }, gathers: ['timber'], kit: 'barking iron and spud', building: 'bark rick', detail: 'with tan-bark drying under a thatch' },
  { trade: 'Slate quarrier', ground: /slate|ledge|crag|outcrop|scree/i, fit: { brawn: 2 }, gathers: ['stone'], kit: 'splitting chisel and slate hammer', building: 'slate dressing floor', detail: 'with split slates sorted by size' },
  { trade: 'Lime burner', ground: /chalk|lime|limestone|cairn|gravel|scree/i, fit: { brawn: 1, cunning: 1 }, gathers: ['stone'], kit: 'lime rake and iron draw-hook', building: 'lime kiln', detail: 'with a draw-arch at the base and a ramp to the top' },
  { trade: 'Goatherd', ground: /goat|ledge|crag|mountain|slope/i, fit: { plasticity: -1 }, gathers: ['fleece', 'meat'], kit: 'crook and goat bell', building: 'goat fold', detail: 'with dry-stone pens against the slope' },
  { trade: 'Herder', ground: /pasture|meadow|grass|pony|plain|downs/i, fit: { plasticity: -1 }, gathers: ['fleece'], kit: 'wooden spindle and wool shears', building: 'sheepfold', detail: 'with hurdle pens and a lambing corner' },
  { trade: 'Horse breaker', ground: /pony|ponies|steppe|prairie|plain|downs/i, fit: { brawn: 1, plasticity: 1 }, gathers: ['pelt'], kit: 'rawhide halter and lunging rope', building: 'breaking corral', detail: 'with a round railed ring and a tack hut' },
  { trade: 'Salt boiler', ground: /salt|tide|brine|strand|shingle|sea/i, fit: { cunning: 1 }, gathers: ['goods'], kit: 'iron brine pan and wooden rake', building: 'saltern', detail: 'with shallow pans over a peat fire' },
  { trade: 'Beachcomber', ground: /shore|strand|shingle|drift|wreck|tideline/i, fit: { plasticity: 2, scruple: -1 }, gathers: ['timber', 'goods'], kit: 'iron drift-hook and oiled sea-canvas bag', building: 'wreck store', detail: 'with salvaged spars racked by the door' },
  { trade: 'Shellfish gatherer', ground: /oyster|cockle|mussel|tidal|pool|shallow/i, fit: { dexterity: 1 }, gathers: ['fish'], kit: 'cockle rake and riddle sieve', building: 'shell midden shed', detail: 'with purging tanks of sea water' },
  { trade: 'Bog-iron digger', ground: /bog|fen|mire|rust|peat|iron/i, fit: { brawn: 1, cunning: 1 }, gathers: ['stone'], kit: 'probing rod and ore basket', building: 'bloomery', detail: 'with a clay shaft furnace and bellows pit' },
  { trade: 'Bone carver', ground: /bone|antler|deer|goat|whale|seal/i, fit: { dexterity: 2, cunning: 1 }, gathers: ['goods'], kit: 'bow drill and carver\u2019s rasp', building: 'carving bench', detail: 'with offcuts of antler in a bin' },
  { trade: 'Herbalist', ground: /herb|flower|meadow|heath|spring|moss/i, fit: { cunning: 1, dexterity: 1 }, gathers: ['herbs'], kit: 'herb gathering basket and mortar', building: 'stillroom', detail: 'with simples hung from every beam' },
  { trade: 'Forager', ground: /./, fit: {}, gathers: ['herbs', 'grain'], kit: 'herb gathering basket and mortar', building: 'drying-rack shed', detail: 'with racks of drying roots and berries' },
  { trade: 'Woodcutter', ground: /wood|forest|grove|copse|tree|thorn/i, fit: { brawn: 1 }, gathers: ['timber'], kit: 'iron axe and wood carving tools', building: 'timber shed', detail: 'with logs stacked to season' },
  { trade: 'Charcoal burner', ground: /wood|forest|coppice|hazel|oak/i, fit: { brawn: 1, plasticity: -1 }, gathers: ['timber'], kit: 'charcoal rake and turf shovel', building: 'charcoal kiln', detail: 'with a turfed clamp smoking in the clearing' },
  { trade: 'Clay gatherer', ground: /clay|silt|bank|hollow|pit/i, fit: { brawn: 1 }, gathers: ['clay'], kit: 'clay spade and wooden pail', building: 'clay-pit shelter', detail: 'with clay weathering in heaps' },
  // Second tier: household and village crafts.
  { trade: 'Brewer', ground: /grain|barley|meadow|field|spring|stubble/i, fit: { cunning: 1, scruple: 0 }, gathers: ['grain'], kit: 'mash paddle and coopered tub', building: 'brewhouse', detail: 'with a copper over the fire and casks in the cool', tier: 1, needs: x => x.population >= 6 },
  { trade: 'Carter', ground: /plain|road|downs|pony|meadow/i, fit: { brawn: 1, plasticity: 1 }, gathers: ['goods'], kit: 'ox goad and wheelwright\u2019s spokeshave', building: 'cart shed', detail: 'with a wagon under the open bay', tier: 1, needs: x => x.population >= 8 },
  { trade: 'Pedlar', ground: /./, fit: { cunning: 1, plasticity: 2 }, gathers: ['goods'], kit: 'pack frame and set of brass weights', building: 'pedlar\u2019s lean-to', detail: 'with a shuttered counter onto the path', tier: 1, needs: x => x.coins >= 10 },
  { trade: 'Moneylender', ground: /./, fit: { cunning: 2, scruple: -1 }, gathers: ['goods'], kit: 'notched tally sticks and an iron coffer', building: 'counting house', detail: 'with a barred window and a ledger desk', tier: 1, needs: x => x.coins >= 20 && x.resentment >= 2 },
  { trade: 'Innkeeper', ground: /./, fit: { cunning: 1, scruple: 0 }, gathers: ['grain'], kit: 'pewter tankards and a tapping mallet', building: 'saloon', detail: 'with a long bar, a hearth and a gallery of rooms', tier: 1, needs: x => x.population >= 10 && (x.counts['brewer'] ?? 0) > 0 },
  { trade: 'Constable', ground: /./, fit: { brawn: 1, scruple: 2 }, gathers: ['grain'], kit: 'iron manacles and an ash cudgel', building: 'jail', detail: 'with a barred cell, a straw pallet and a watch room', tier: 1, restoresOrder: true, needs: x => (x.crimes ?? 0) >= 2 || x.uses.some(u => /hazard|casino|narcotics|still|den|fence/.test(u)) || x.resentment >= 4 },
  { trade: 'Race starter', ground: /plain|downs|steppe|prairie|meadow|pony/i, fit: { cunning: 1, plasticity: 1 }, gathers: ['goods'], kit: 'starting flag and a bettor\u2019s slate', building: 'race track', detail: 'with a turf oval, a rail and a judge\u2019s stand', tier: 1, needs: x => (x.counts['horse breaker'] ?? 0) > 0 && x.coins >= 12 },
  // Biological opportunities branch into work; social institutions require a second cause.
  { trade: 'Beast milker', ground: /./, resource: 'milk', fit: { dexterity: 1, brawn: 1 }, gathers: ['grain'], kit: 'milking pail and padded beast halter', building: 'beast dairy', detail: 'with wide stalls and a cool milk room', needs: x => x.resources?.some(r => r.value === 'milk') ?? false },
  { trade: 'Fibre dresser', ground: /./, resource: 'fibre', fit: { dexterity: 2 }, gathers: ['fleece'], kit: 'fibre comb and twisting spindle', building: 'fibre dressing house', detail: 'with washing troughs and stretched drying lines', needs: x => x.resources?.some(r => r.value === 'fibre') ?? false },
  { trade: 'Dog breeder', ground: /./, resource: 'racing', fit: { dexterity: 1, plasticity: 1 }, gathers: ['goods'], kit: 'coursing leash and breeding register', building: 'coursing kennels', detail: 'with separated breeding pens and a training run', needs: x => x.resources?.some(r => r.kind === 'fauna' && r.value === 'racing') ?? false },
  { trade: 'Dog race keeper', ground: /./, resource: 'racing', fit: { cunning: 1, plasticity: 1 }, gathers: ['goods'], kit: 'starting flag and race-entry slate', building: 'dog racing track', detail: 'with a fenced oval and a lure carriage', needs: x => (x.counts['dog breeder'] ?? 0) > 0 && x.uses.includes('coursing kennels') && x.coins >= 12 },
  { trade: 'Casino keeper', ground: /./, fit: { cunning: 2, scruple: -2 }, gathers: ['goods'], kit: 'bone counters and marked gaming ledger', building: 'casino', detail: 'with gaming tables and a guarded cash room', illicit: true, needs: x => x.coins >= 20 && x.population >= 10 && x.uses.some(u => /track|hazard|market/.test(u)) },
  { trade: 'Narcotics seller', ground: /./, resource: 'narcotic', fit: { cunning: 1, scruple: -2 }, gathers: ['herbs'], kit: 'sealed sap pots and weighing spoon', building: 'narcotics den', detail: 'with shuttered rooms and a watched rear door', illicit: true, needs: x => (x.resources?.some(r => r.value === 'narcotic') ?? false) && (x.counts['dreamweed grower'] ?? 0) > 0 && x.resentment >= 2 },
  { trade: 'Watch investigator', ground: /./, fit: { cunning: 2, scruple: 2 }, gathers: ['goods'], kit: 'witness notebook and sealed evidence box', building: 'watch inquiry house', detail: 'with witness benches and locked evidence shelves', restoresOrder: true, needs: x => (x.crimes ?? 0) >= 2 && (x.counts['constable'] ?? 0) > 0 },
  { trade: 'Archaeologist', ground: /ruin|broken|masonry|grave|old stone/i, fit: { cunning: 2, plasticity: 1 }, gathers: ['stone'], kit: 'excavation trowel and layer notebook', building: 'antiquities room', detail: 'with finds arranged by the depth at which they lay', needs: x => x.population >= 6 },
  { trade: 'Proto scientist', ground: /./, fit: { cunning: 2, plasticity: 2 }, gathers: ['goods'], kit: 'measuring calipers and specimen notebook', building: 'experimental workshop', detail: 'with comparison beds and measured specimen shelves', needs: x => (x.techs ?? 0) >= 1 && (x.resources?.length ?? 0) >= 3 },
  { trade: 'Philosopher', ground: /./, fit: { cunning: 2, scruple: 1 }, gathers: ['goods'], kit: 'argument tablets and reed pen', building: 'disputation school', detail: 'with opposing benches around a speaking table', needs: x => x.population >= 8 && x.uses.some(u => /hall|school|moot/.test(u)) },
  { trade: 'Genealogist', ground: /./, fit: { cunning: 2 }, gathers: ['goods'], kit: 'family roll and seal case', building: 'lineage archive', detail: 'with family rolls indexed to marriages and births', needs: x => (x.generations ?? 0) >= 2 && x.population >= 6 },
  { trade: 'Mystic', ground: /./, fit: { plasticity: 1 }, gathers: ['herbs'], kit: 'ritual bowl and memory cord', building: 'vision shrine', detail: 'with a quiet alcove and remembered family tokens', needs: x => (x.myths ?? 0) >= 1 && (x.culture?.piety ?? 0) >= 1 },
  { trade: 'Cult leader', ground: /./, fit: { cunning: 2, plasticity: 1, scruple: -1 }, gathers: ['goods'], kit: 'initiation cord and pledge register', building: 'cult meeting house', detail: 'with an assembly floor and an initiation chamber', needs: x => (x.myths ?? 0) >= 2 && x.resentment >= 3 && (x.counts['mystic'] ?? 0) > 0 },
  // Illicit trades open only to the unscrupulous, and only when circumstances reward them.
  { trade: 'Hazard keeper', ground: /./, fit: { cunning: 2, scruple: -2, dexterity: 1 }, gathers: ['goods'], kit: 'carved bone dice and a lead-weighted cup', building: 'hazard den', detail: 'behind a curtain, with a baize board and a lookout slot', illicit: true, needs: x => x.coins >= 12 && x.population >= 6 },
  { trade: 'Poacher', ground: /deer|hare|trout|pike|grouse|partridge|boar/i, fit: { dexterity: 1, scruple: -2 }, gathers: ['meat', 'pelt'], kit: 'brass snare-wire and a short cudgel', building: 'hidden larder', detail: 'dug into a bank under brambles', illicit: true, needs: x => x.resentment >= 1 || (x.counts['hunter'] ?? 0) + (x.counts['small-game trapper'] ?? 0) >= 2 },
  { trade: 'Moonshiner', ground: /marsh|bog|hollow|wood|fen|carr/i, fit: { cunning: 1, scruple: -2, dexterity: 1 }, gathers: ['grain'], kit: 'coiled copper worm and an earthen jug', building: 'still house', detail: 'hidden in the reeds, with a smoke baffle', illicit: true, needs: x => x.population >= 5 },
  { trade: 'Dreamweed grower', ground: /marsh|heath|moss|hollow|meadow|poppy|herb/i, fit: { cunning: 1, scruple: -2 }, gathers: ['herbs'], kit: 'curing pipe and sealed seed tin', building: 'drying loft', detail: 'with shuttered vents and sweet smoke', illicit: true, resource: 'narcotic', needs: x => (x.resources?.some(r => r.value === 'narcotic') ?? false) && (x.resentment >= 2 || (x.counts['herbalist'] ?? 0) > 0) },
  { trade: 'Fence', ground: /./, fit: { cunning: 2, scruple: -2 }, gathers: ['goods'], kit: 'false-bottomed chest and a set of filed seals', building: 'fence\u2019s cellar', detail: 'reached by a trapdoor under the woodpile', illicit: true, needs: x => x.resentment >= 4 || (x.counts['poacher'] ?? 0) + (x.counts['beachcomber'] ?? 0) >= 1 },
];
export const ILLICIT_TRADES = NICHES.filter(n => n.illicit).map(n => n.trade.toLowerCase());
/** Apparatus-bound trades open only while a matching installation in the settlement still runs. */
export const LANDSCAPE_NICHES: Niche[] = LANDSCAPE_TRADES.map(t => ({ trade: t.trade, ground: /./, fit: t.fit, gathers: t.gathers, kit: t.kit, building: t.building, detail: t.detail, tier: 1, needs: x => x.landscapeTrades?.working.includes(t.trade.toLowerCase()) ?? false }));
/** Trades that exist only once a held technique lineage has budded them (see cultural-speciation.ts). */
const sp = (trade: string, fit: Partial<Capacities>, gathers: Material[], kit: string, building: string, detail: string, illicit = false): Niche => ({ trade, ground: /./, fit, gathers, kit, building, detail, tier: 1, ...(illicit ? { illicit } : {}), needs: x => x.speciated?.includes(trade.toLowerCase()) ?? false });
export const SPECIATED_NICHES: Niche[] = [
  sp('Horseshoe smith', { brawn: 1, dexterity: 1 }, ['stone'], 'shoeing hammer and nail pritchel', 'shoeing forge', 'with a tethering rail and a cooling trough'),
  sp('Locksmith', { dexterity: 2, cunning: 1 }, ['stone'], 'warding files and a tumbler pick', 'lock shop', 'with keys hung by size behind a grille'),
  sp('Tool smith', { brawn: 1, dexterity: 1 }, ['stone'], 'swage block and edge stone', 'edge-tool forge', 'with blanks laid out by the anvil'),
  sp('Marsh-fowler', { dexterity: 1, plasticity: 1 }, ['meat', 'fleece'], 'punt gun rest and reed decoys', 'fowler\u2019s punt shed', 'with a flat punt drawn up on the reeds'),
  sp('Tanner', { brawn: 1, scruple: 0 }, ['pelt'], 'fleshing beam and bark liquor tubs', 'tan yard', 'with stinking pits and hides hung to cure'),
  sp('Chronicle keeper', { cunning: 2, scruple: 1 }, ['goods'], 'scraped pelt leaves and a reed pen', 'chronicle room', 'with dated leaves pressed between boards'),
  sp('Boundary witness', { cunning: 1, scruple: 2 }, ['goods'], 'marked staff and a bound-stone tally', 'boundary house', 'with the bounds recited on a painted board'),
  sp('Glossator', { cunning: 2, plasticity: 1 }, ['goods'], 'margin pen and a commentary quire', 'gloss room', 'with copies laid open side by side'),
  sp('Colour theorist', { cunning: 2, dexterity: 1 }, ['herbs'], 'graded dye swatches and a prism of clear stone', 'colour room', 'with dyed cloths ranked by hue along the wall'),
  sp('Interior fitter', { dexterity: 2, plasticity: 1 }, ['timber'], 'moulding planes and a pattern book', 'fitting shop', 'with panelled samples and hung cloth'),
  sp('Ornament carver', { dexterity: 2 }, ['stone'], 'point chisels and a drawn pattern', 'carving yard', 'with half-cut finials among the chips'),
  sp('Exorcist', { scruple: 1, plasticity: 1 }, ['herbs'], 'purifying smoke bundle and a sealing cord', 'cleansing house', 'with a swept threshold and bowls of ash'),
  sp('Confidence man', { cunning: 2, scruple: -2 }, ['goods'], 'false letters of credit and a borrowed coat', 'rented front room', 'with good chairs and an empty strongbox', true),
  sp('Food taster', { scruple: 1, brawn: 1 }, ['grain'], 'tasting spoon and a waiting bench', 'tasting pantry', 'with every dish set out before it is served'),
  sp('Cave delver', { brawn: 1, plasticity: 2 }, ['stone'], 'tallow lamp, knotted rope and saltpetre scraper', 'cave mouth store', 'with sacks of scraped earth stacked to dry'),
];
/** A composed trade as a niche: open only while its source lineage is still in reach. Fluid and
 *  viscous share one fit profile on purpose: materials-science.ts's own acoustic model treats them as
 *  the same manner ("not a distinct deformation mode"), and composed-trades.ts's word pool for both is
 *  therefore identical, so a saved trade's regime label can land as either on reload — giving them
 *  different fit weights would make that reload-time coin-flip change a resident's capacity fit. */
const LIQUID_FIT: Partial<Capacities> = { dexterity: 1, cunning: 1 };
const COMPOSED_FIT: Record<MechanicalRegime, Partial<Capacities>> = { brittle: { brawn: 1, dexterity: 1 }, granular: { brawn: 1 }, fibrous: { dexterity: 2 }, plastic: { dexterity: 1, plasticity: 1 }, viscous: LIQUID_FIT, fluid: LIQUID_FIT };
const composedNiche = (t: Omit<ComposedTrade, 'sourceId'> & { sourceId?: string }): Niche => ({ trade: t.trade, ground: /./, fit: COMPOSED_FIT[t.regime], gathers: t.gathers, kit: t.kit, building: t.building, detail: t.detail, composed: true, ...(t.sourceId ? { needs: (x: NicheContext) => x.resources?.some(r => r.id === t.sourceId) ?? false } : {}) });
export const composedNiches = (ctx: NicheContext): Niche[] => composeTrades(ctx.resources).map(composedNiche);
export const nicheOf = (trade: string) => SPECIATED_NICHES.find(n => n.trade.toLowerCase() === trade.toLowerCase()) ?? NICHES.find(n => n.trade.toLowerCase() === trade.toLowerCase()) ?? LANDSCAPE_NICHES.find(n => n.trade.toLowerCase() === trade.toLowerCase()) ?? (() => { const t = parseComposedTrade(trade); return t ? composedNiche(t) : undefined; })();

const tradeOf = (c: CharacterCard) => [...c.entries].reverse().find(e => e.field === 'Occupation')?.value.toLowerCase() ?? '';
/** What a settlement's ground holds: its own site, its animals, and the nearest neighbouring places. */
export function groundOf(s: AmnesiacState, community: Community): string {
  const world = s.world;
  if (!world) return '';
  const site = world.infill.find(p => p.id === community.siteId);
  if (!site) return '';
  const near = world.infill.filter(p => p.id !== site.id && Math.hypot(p.x - site.x, p.y - site.y) < 12).slice(0, 4);
  const anchors = s.places.filter(p => site.anchors.includes(p.id));
  return [site, ...near].map(p => `${p.terrain} ${p.name} ${p.description} ${p.fauna ?? ''}`).concat(anchors.map(p => `${p.terrain ?? ''} ${p.description}`)).join(' ');
}
/** Trades carried by a living resident's adopted technique that descends from a different parent trade. */
const speciatedCache = new WeakMap<object, WeakMap<object, Map<string, string[]>>>();
export function speciatedTrades(s: AmnesiacState, community: Community): string[] {
  const nodes = s.world?.knowledge?.nodes; if (!nodes?.length) return [];
  let inner = speciatedCache.get(s.characters); if (!inner) { inner = new WeakMap(); speciatedCache.set(s.characters, inner); }
  let byCommunity = inner.get(nodes); if (!byCommunity) { byCommunity = new Map(); inner.set(nodes, byCommunity); }
  const key = `${community.id}:${community.residents.join(',')}`; const hit = byCommunity.get(key); if (hit) return hit;
  const byId = new Map(nodes.map(n => [n.id, n])); const people = new Map(s.characters.map(c => [c.id, c]));
  const out = new Set<string>();
  for (const id of community.residents) {
    const c = people.get(id); if (!c || c.diedAt !== undefined) continue;
    for (const [nid, p] of Object.entries(c.cultural?.positions ?? {})) {
      if (p.adoption <= 0.1) continue;
      const n = byId.get(nid); if (n?.domain !== 'technique' || n.extinctAt !== undefined) continue;
      const parent = byId.get(n.parentIds[0] ?? '');
      if (parent?.domain === 'technique' && parent.payload.trade !== n.payload.trade) out.add(n.payload.trade);
    }
  }
  const result = [...out].sort(); byCommunity.set(key, result); return result;
}
export function nicheContext(s: AmnesiacState, community: Community): NicheContext {
  const people = community.residents.map(id => s.characters.find(c => c.id === id)).filter((c): c is CharacterCard => !!c);
  const counts: Record<string, number> = {};
  for (const c of people) counts[tradeOf(c)] = (counts[tradeOf(c)] ?? 0) + 1;
  return {
    ground: groundOf(s, community), counts, coins: people.reduce((n, c) => n + (c.life?.coins ?? 0), 0), population: people.length,
    resentment: community.resentment ?? 0, uses: (s.world?.buildings ?? []).filter(b => b.communityId === community.id && (b.state !== 'ruined' && b.state !== 'salvaged')).map(b => b.use ?? b.kind),
    resources: (() => {
      const home = s.world?.infill.find(p => p.id === community.siteId); if (!home) return [];
      const reach = activeApparatusEffects(s, community).surveyReach;
      const sites = [home, ...(reach > 0 ? s.world?.infill.filter(p => p.id !== home.id && Math.hypot(p.x - home.x, p.y - home.y) <= reach).slice(0, 3) ?? [] : [])];
      return [...new Map(sites.flatMap(p => resourcesAt(s, p)).map(r => [r.id, r])).values()];
    })(),
    crimes: s.world?.events?.filter(e => e.kind === 'crime' && e.settlementId === community.id).length ?? 0,
    generations: Math.max(0, ...people.map(c => c.kin?.generation ?? 0)), techs: community.techs?.length ?? 0, myths: community.myths?.length ?? 0,
    landscapeTrades: landscapeTradeStatus(apparatusWorks(s, community)),
    speciated: speciatedTrades(s, community),
    // Same default as lifeOf(), via the shared constant (livelihood.ts imports this module, so lifeOf can't be).
    hunger: people.filter(c => c.diedAt === undefined && (c.life?.food ?? DEFAULT_FOOD) <= 0).length,
    ...(community.culture ? { culture: community.culture } : {}),
  };
}

/** Score every open niche: ground, capacity fit, crowding, culture; the best (seeded tie) wins. */
/** Biology-side half of the LCT (lactase persistence) <-> dairying gene-culture coupling discussed
 *  for Lala: a resident who can actually digest milk as an adult finds the dairy's own work more
 *  attractive, not through the generic five-capacity system (lactase persistence has no honest fit
 *  among brawn/dexterity/cunning/scruple/plasticity), but as a direct, explicit bonus scoped to the
 *  one trade it's really about. The cultural-side half (dairying prevalence raising real LCT
 *  frequency over generations through differential survival) lives in mortality.ts's vitalityDelta,
 *  not here -- this file only ever reads genome, never writes or selects it. `genome` is optional so
 *  every existing caller (none of which supplied one) is unaffected; see AGENTS.md.
 */
export function rankNiches(cap: Capacities, ctx: NicheContext, seed: number, cue = '', genome?: HumanGenome): { niche: Niche; score: number }[] {
  const culture = ctx.culture ?? {};
  return [...NICHES, ...LANDSCAPE_NICHES, ...SPECIATED_NICHES, ...composedNiches(ctx)].filter(n => !n.resource || ctx.resources?.some(r => r.value === n.resource)).filter(n => !n.needs || n.needs(ctx)).filter(n => !n.illicit || cap.scruple <= -1).map(n => {
    const key = n.trade.toLowerCase();
    const crowd = ctx.counts[key] ?? 0;
    const bound = LANDSCAPE_NICHES.includes(n) || SPECIATED_NICHES.includes(n);
    // Composed work is grounded by a living lineage in reach; universal wildcards earn almost nothing.
    const groundHits = bound ? 3 : n.composed ? 2.5 : n.ground.source === '.' ? 0.25 : (ctx.ground.match(new RegExp(n.ground.source, 'gi'))?.length ?? 0);
    if (!groundHits) return { niche: n, score: -99 };
    const fit = (Object.keys(n.fit) as Capacity[]).reduce((t, k) => t + (n.fit[k] ?? 0) * cap[k], 0);
    // Crowding: the first practitioner is welcome, each further one shares a thinner living.
    const crowding = crowd === 0 ? 2 : -crowd * 1.6;
    const cued = cue && new RegExp(n.ground.source, 'i').test(cue) && n.ground.source !== '.' ? 1 : 0;
    const taste = n.illicit ? -(culture.order ?? 0) - (culture.piety ?? 0) * 0.5 + (culture.revelry ?? 0) * 0.5 : /saloon|race|brew/.test(n.building) ? (culture.revelry ?? 0) : n.trade === 'Constable' ? (culture.order ?? 0) : 0;
    const jitter = ((hash(`${seed}#${key}`) >>> 0) % 100) / 100;
    // Crisis magnitude pulls labour after the gate opens: the gate says a need exists, these say how badly.
    // Proportional, not capped: a hard cap re-saturates in already-troubled places, recreating the boolean gate.
    const disorderPull = n.restoresOrder ? Math.log1p(ctx.crimes ?? 0) * 0.6 + Math.log1p(ctx.resentment) * 0.6 : 0;
    const hungerShare = (ctx.hunger ?? 0) / Math.max(1, ctx.population);
    const subsistencePull = n.gathers.some(g => g === 'fish' || g === 'meat' || g === 'grain' || g === 'herbs') ? hungerShare * 2.5 : 0;
    const dairyingFit = key === 'beast milker' && genome && genome.alleles.LCT >= 1 ? 1.2 : 0;
    return { niche: n, score: Math.min(3, groundHits) * 0.8 + fit * 0.7 + crowding + cued + taste + disorderPull + subsistencePull + dairyingFit + jitter };
  }).filter(x => x.score > -50).sort((a, b) => b.score - a.score || a.niche.trade.localeCompare(b.niche.trade));
}
export function chooseNiche(cap: Capacities, ctx: NicheContext, seed: number, cue = '', genome?: HumanGenome): Niche {
  return rankNiches(cap, ctx, seed, cue, genome)[0]?.niche ?? NICHES.find(n => n.trade === 'Forager')!;
}
/** Whether a grown child keeps the family trade: the crowded and the restless strike out. */
export function keepsFamilyTrade(cap: Capacities, inherited: string, ctx: NicheContext): boolean {
  const crowd = ctx.counts[inherited.toLowerCase()] ?? 0;
  // Hereditary inertia: a title whose machine has gone cold is still handed down while few hold it.
  if (ctx.landscapeTrades?.fossil.includes(inherited.toLowerCase())) return crowd <= 3 && cap.plasticity < 2;
  return crowd <= 1 || cap.plasticity <= -2 || (crowd <= 2 && cap.plasticity < 0);
}
