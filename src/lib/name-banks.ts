// Offline functional vocabulary and English phonetic approximations, shared by all discoveries.
import { hash } from './library';

export const GEOGRAPHICAL_FEATURES = {
  river: ['River', 'Stream', 'Creek', 'Brook', 'Rivulet', 'Tributary', 'River Bend', 'Rapids', 'Cascade', 'Waterfall', 'Gorge', 'River Archipelago', 'Riparian Forest'],
  mountain: ['Mountain', 'Ridge', 'Crag', 'Peak', 'Summit', 'Pass', 'Defile', 'Ravine', 'Mountain Spur', 'Ridge Line', 'Summit Plateau', 'Summit Cone', 'Rolling Hills', 'Sand Hills', 'Moraine Ridge', 'Glacier Valley'],
  forest: ['Wood', 'Grove', 'Forest', 'Holt', 'Boreal Forest', 'Temperate Forest', 'Cloud Forest', 'Montane Forest', 'Gallery Forest', 'Bamboo Forest', 'Thorn Scrub', 'Chaparral', 'Shrubland', 'Brushland', 'Heathland'],
  coast: ['Strand', 'Sound', 'Shore', 'Bay', 'Cove', 'Inlet', 'Headland', 'Cape', 'Beach', 'Estuary', 'Delta', 'Lagoon', 'Polar Coast', 'Arctic Shelf', 'Icefjord', 'Mangrove Forest'],
  lake: ['Lake', 'Mere', 'Pool', 'Basin', 'Kettle Basin', 'Lake Archipelago', 'Tarn', 'Reservoir'],
  marsh: ['Fen', 'Bog', 'Marsh', 'Mire', 'Wetland', 'Fenland', 'Mireland', 'Reed Bed'],
  plain: ['Plain', 'Field', 'Downs', 'Steppe', 'Prairie', 'Desert', 'Drift Plain', 'Tundra Plain', 'Inland Plateau', 'Heathland', 'Rolling Hills'],
  cave: ['Cave', 'Cavern', 'Grotto', 'Hollow', 'Chasm', 'Sinkhole', 'Delve'],
  island: ['Island', 'Isle', 'Holm', 'Atoll', 'Archipelago', 'Volcanic Island', 'Oceanic Island', 'Continental Island'],
  ruin: ['Ruin', 'Barrow', 'Enclosure', 'Fallen Hall', 'Broken Tower', 'Old Foundation'],
  tower: ['Tower', 'Keep', 'Watchhouse', 'Gatehouse', 'Fort', 'Courtyard'],
  shrine: ['Shrine', 'Sanctuary', 'Temple', 'Altar', 'Kirk', 'Cross'],
} as const;

export const CHARACTER_ROLES = ['Scholar', 'Keeper', 'Mason', 'Weaver', 'Hunter', 'Healer', 'Sailor', 'Merchant', 'Smith', 'Herald', 'Warden', 'Scribe', 'Gardener', 'Guide', 'Carpenter', 'Baker', 'Shepherd', 'Fisher', 'Potter', 'Courier'];
export const BUILDING_WORDS = {
  shelter: ['Shelter', 'Cottage', 'Bothy', 'Lodge', 'Cabin', 'Hut'],
  workshop: ['Workshop', 'Smithy', 'Weavery', 'Carpentry', 'Pottery', 'Net House', 'Scriptorium', 'Granary'],
  hall: ['Hall', 'Meeting House', 'Reading House', 'Guildhall', 'Refectory', 'Sanctuary'],
  any: ['Tower', 'Mill', 'Library', 'Storehouse', 'Workshop', 'Hall', 'Cottage', 'Watchhouse', 'Shrine', 'Gatehouse'],
} as const;
export const ITEM_WORDS = {
  weapon: ['Sword', 'Spear', 'Dagger', 'Bow', 'Axe', 'Staff', 'Club', 'Sling'],
  armor: ['Shield', 'Mail', 'Helm', 'Coat', 'Bracers', 'Cuirass'],
  tool: ['Lantern', 'Compass', 'Chisel', 'Hammer', 'Needle', 'Rope', 'Net', 'Quill', 'Spade', 'Key'],
  relic: ['Seal', 'Token', 'Amulet', 'Mirror', 'Bell', 'Book', 'Ring', 'Mask'],
  provision: ['Flask', 'Bread', 'Salt Pouch', 'Herb Bundle', 'Grain Sack', 'Tea Tin'],
} as const;
export type ItemKind = keyof typeof ITEM_WORDS;

/** Auditable approximations, not online translation or a claim to linguistic accuracy. */
const HEARD: Record<string, string> = { gliocas: 'galecast', gilocas: 'galecast', bron: 'brand' };
export function phoneticRoot(word: string) {
  const w = word.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return HEARD[w];
}
function soundKey(s: string) {
  return s.toLowerCase().replace(/ph/g, 'f').replace(/ck|qu/g, 'k').replace(/[cgq]/g, 'k').replace(/[sz]/g, 's').replace(/[dt]/g, 't').replace(/[bv]/g, 'b').replace(/[aeiouyhw\s-]/g, '');
}
function distance(a: string, b: string) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 0; i < a.length; i++) {
    const next = [i + 1];
    for (let j = 0; j < b.length; j++) next.push(Math.min((next[j] ?? 0) + 1, (row[j + 1] ?? 0) + 1, (row[j] ?? 0) + (a[i] === b[j] ? 0 : 1)));
    row = next;
  }
  return row[b.length] ?? a.length;
}
/** Select among close-sounding functional terms; variations rotate the shortlist. */
export function resonantTerm(sound: string, bank: readonly string[], variant = 0) {
  const key = soundKey(sound);
  const ranked = bank.map(term => ({ term, score: distance(key, soundKey(term)), tie: hash(`${sound}#${term}`) }))
    .sort((a, b) => a.score - b.score || a.tie - b.tie);
  const best = ranked[0]?.score ?? 0;
  const close = ranked.filter(r => r.score <= best + 1).slice(0, 4);
  return close[((variant % close.length) + close.length) % close.length]?.term ?? bank[0] ?? '';
}

export function itemKindOf(text: string): ItemKind {
  if (/sword|blade|spear|war|battle|dagger|bow|axe/i.test(text)) return 'weapon';
  if (/armou?r|shield|helm|mail|guard/i.test(text)) return 'armor';
  if (/bread|food|grain|salt|eat|herb|drink/i.test(text)) return 'provision';
  if (/holy|spirit|memory|wisdom|woe|madness|god|ring|book|mirror/i.test(text)) return 'relic';
  return 'tool';
}