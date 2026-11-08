/**
 * Paper dolls compose a figure from layered pieces that each emerge from a cause:
 * age and labour shape the body, local materials and work shape clothing, the ground marks it.
 * Every layer keeps its `why` so the doll is a trace of process, not dressing.
 */

export type Slot = 'body' | 'legs' | 'feet' | 'top' | 'over' | 'belt' | 'head' | 'prop' | 'mark';
export type Layer = { slot: Slot; kind: string; ink: string; why: string };
export type Doll = { id: string; skin: string; hair: string; hairInk: string; build: 'stooped' | 'broad' | 'slight' | 'child' | 'upright'; mood: string; layers: Layer[] };

export type Life = {
  id: string;
  age: number;
  labours: ('silt-hauling' | 'weaving' | 'reckoning' | 'errand' | 'travel' | 'play')[];
  ground: ('mud' | 'floor' | 'road')[];
  materials: ('peat-wool' | 'reed' | 'iron' | 'leather' | 'linen' | 'foreign-cloth')[];
  office?: 'reeve';
  mood: string;
};

function hash(s: string) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
const pick = <T,>(a: T[], h: number, salt: number) => a[(h >>> (salt * 3)) % a.length]!;

export function composeDoll(l: Life): Doll {
  const h = hash(l.id);
  const layers: Layer[] = [];
  const has = (m: Life['materials'][number]) => l.materials.includes(m);
  const build: Doll['build'] = l.age < 14 ? 'child'
    : l.age > 55 && l.labours.includes('silt-hauling') ? 'stooped'
    : l.labours.includes('silt-hauling') ? 'broad'
    : l.labours.includes('travel') ? 'upright' : 'slight';
  const wool = has('peat-wool');
  layers.push({ slot: 'legs', kind: 'breeches', ink: wool ? 'toca-wood-dark' : 'indigo', why: wool ? 'peat-dyed wool from local sheep' : 'cloth brought from elsewhere' });
  layers.push({ slot: 'feet', kind: l.ground.includes('mud') ? 'tall-boots' : l.ground.includes('road') ? 'shoes' : 'bare', ink: 'toca-line', why: l.ground.includes('mud') ? 'daily ground is ditch mud' : l.ground.includes('road') ? 'long walking on roads' : 'indoor floor only' });
  layers.push({ slot: 'top', kind: 'tunic', ink: has('foreign-cloth') ? 'indigo' : pick(['toca-teal', 'toca-plum', 'toca-mustard', 'toca-moss'], h, 1), why: has('foreign-cloth') ? 'travelling cloth, not woven here' : 'household loom' });
  if (l.labours.includes('weaving')) layers.push({ slot: 'over', kind: 'apron', ink: 'toca-white', why: 'linen apron against lint and lanolin' });
  if (l.labours.includes('silt-hauling')) layers.push({ slot: 'mark', kind: 'silt-hem', ink: 'toca-mud', why: 'grey silt dries on the hem after bank work' });
  if (l.labours.includes('silt-hauling') && has('leather')) layers.push({ slot: 'over', kind: 'shoulder-pad', ink: 'toca-wood', why: 'leather pad where the dorken shaft rests' });
  if (has('reed')) layers.push({ slot: 'belt', kind: 'reed-sash', ink: 'toca-mustard', why: 'plaited fen reed' });
  else layers.push({ slot: 'belt', kind: 'belt', ink: 'toca-wood-dark', why: 'leather strap' });
  if (l.age > 55) layers.push({ slot: 'head', kind: 'shawl', ink: wool ? 'indigo' : 'toca-plum', why: 'old age feels the fen wind' });
  else if (l.office === 'reeve') layers.push({ slot: 'head', kind: 'brim', ink: 'toca-line', why: 'office of the bank: seen from far along the levee' });
  else if (l.labours.includes('travel')) layers.push({ slot: 'head', kind: 'hood', ink: 'toca-moss', why: 'rain on the road' });
  if (l.office === 'reeve') layers.push({ slot: 'prop', kind: 'rod', ink: 'toca-wood', why: 'sounding rod for checking dug depth' });
  if (l.labours.includes('reckoning')) layers.push({ slot: 'prop', kind: 'tablet', ink: 'toca-iron', why: 'tally slate' });
  if (l.labours.includes('errand') && has('iron')) layers.push({ slot: 'prop', kind: 'pin', ink: 'toca-iron', why: 'carrying the spare iron pin' });
  if (l.labours.includes('travel')) layers.push({ slot: 'prop', kind: 'satchel', ink: 'toca-wood', why: 'everything the Scholar owns' });
  const hair = l.age > 55 ? 'bun' : pick(['crop', 'curls', 'braids', 'tuft', 'bun'], h, 2);
  return {
    id: l.id, build, mood: l.mood, layers, hair,
    hairInk: l.age > 55 ? 'toca-white' : pick(['toca-wood-dark', 'toca-line', 'toca-fire', 'toca-mustard'], h, 3),
    skin: l.office === 'reeve' || l.labours.includes('silt-hauling') ? 'toca-skin-3' : pick(['toca-skin-1', 'toca-skin-2', 'toca-skin-3'], h, 4),
  };
}

/** Wearing a found garment replaces the layer in its slot, carrying the garment's own reason. */
export function dress(d: Doll, g: Layer): Doll {
  return { ...d, layers: [...d.layers.filter(x => x.slot !== g.slot), g] };
}

export const LIVES: Record<string, Life> = {
  elder: { id: 'elder', age: 68, labours: ['silt-hauling'], ground: ['mud', 'floor'], materials: ['peat-wool', 'reed', 'leather'], mood: 'worried' },
  daughter: { id: 'daughter', age: 34, labours: ['weaving', 'silt-hauling'], ground: ['mud', 'floor'], materials: ['peat-wool', 'linen', 'leather'], mood: 'strained' },
  child: { id: 'child', age: 7, labours: ['play'], ground: ['floor'], materials: ['peat-wool', 'reed'], mood: 'cheeky' },
  reeve: { id: 'reeve', age: 45, labours: ['reckoning'], ground: ['mud'], materials: ['leather', 'iron'], office: 'reeve', mood: 'stern' },
  boy: { id: 'boy', age: 12, labours: ['errand'], ground: ['mud'], materials: ['peat-wool', 'iron'], mood: 'puffed' },
  scholar: { id: 'scholar', age: 30, labours: ['travel'], ground: ['road'], materials: ['foreign-cloth', 'leather'], mood: 'curious' },
};

/** Garments that physically hang in the cottage and could be borrowed. */
export const COTTAGE_GARMENTS: Layer[] = [
  { slot: 'feet', kind: 'tall-boots', ink: 'toca-line', why: 'spare boots by the door, caked with yard mud' },
  { slot: 'head', kind: 'shawl', ink: 'indigo', why: 'peat-wool shawl from the lintel peg' },
  { slot: 'belt', kind: 'reed-sash', ink: 'toca-mustard', why: 'reed sash plaited from the ditch edge' },
  { slot: 'over', kind: 'apron', ink: 'toca-white', why: 'linen apron from the loom corner' },
];
