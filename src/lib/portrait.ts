// Full-body figure builder — pure, non-AI. Every feature has ≥50 options (shapes × variants),
// chosen by matching words in the character's written description, then overridable by the player.
import { hash } from './library';
import type { AmnesiacState, CharacterCard } from './amnesiac';
import { founderGenome, inheritGenome, syndromicRace } from './human-genetics';

export const FIGURE_SLOTS = ['race', 'skin', 'body', 'face', 'hair', 'eyes', 'nose', 'mouth', 'beard', 'headwear', 'top', 'bottom', 'shoes', 'item'] as const;
export type FigureSlot = (typeof FIGURE_SLOTS)[number];
export const SLOT_LABEL: Record<FigureSlot, string> = {
  race: 'Race', skin: 'Skin colour', body: 'Body type', face: 'Face shape', hair: 'Hair', eyes: 'Eyes', nose: 'Nose', mouth: 'Mouth',
  beard: 'Facial hair', headwear: 'Headwear', top: 'Clothing', bottom: 'Legs & skirts', shoes: 'Footwear', item: 'Held item',
};
interface Part { name: string; cue: string }
export interface FigureOption { name: string; shape: number; mod: number; cue: string; modCue: string }
const P = (s: string): Part[] => s.split(';').map(x => { const [name = '', cue = ''] = x.split(':'); return { name: name.trim(), cue: cue.trim() }; });

const INKS = P('Black:black|dark|ink|coal|soot;Indigo:blue|indigo|sea|night;Vermilion:red|crimson|scarlet|blood|fire;Ash:grey|gray|ash|dust|stone;White:white|pale|snow|bone');
const HAIRC = P('Black:black|dark|raven;Indigo:blue|indigo;Red:red|ginger|fire|auburn;Grey:grey|gray|old|ash;White:white|snow|elder|ancient');

const RACES = 'Human:man|woman|human|person|captain|sailor;Elf:elf|elven;High Elf:high elf|noble;Wood Elf:wood|forest;Dark Elf:dark elf|shadow;Dwarf:dwarf|miner|mountain;Hill Dwarf:hill;Halfling:halfling|little;Gnome:gnome|tinker;Orc:orc|brute;Half-Orc:half;Goblin:goblin;Hobgoblin:hobgoblin;Troll:troll|bridge;Ogre:ogre;Giant:giant|huge;Titan:titan;Tiefling:tiefling|infernal;Demon:demon|devil|hell;Satyr:satyr;Faun:faun;Minotaur:minotaur|bull;Merfolk:mer|fish|tide;Triton:triton;Naga:naga|serpent;Kappa:kappa|river;Tengu:tengu|crow;Kitsune:kitsune|fox;Oni:oni;Yokai:yokai|spirit;Dryad:dryad|tree;Nymph:nymph|spring;Sylph:sylph|wind;Pixie:pixie;Fae:fae|fairy;Djinn:djinn|genie;Golem:golem|clay;Revenant:revenant|returned;Ghost:ghost|wan|pale|dead;Vampire:vampire|blood;Werewolf:wolf|moon;Automaton:automaton|machine;Statue-born:statue|stone;Ashborn:ash|smoulder|smolder|burn;Tidekin:tidekin|shore;Lantern-folk:lantern;Moth-folk:moth;Ink-born:ink|letter;Wanderer:wander|stranger|traveller;Nephilim:angel|heaven;Changeling:changeling|disguise';
const DEF: Record<FigureSlot, [Part[], Part[]]> = {
  race: [P(RACES), P(':')],
  skin: [P('Porcelain:porcelain|pale;Fair:fair;Light:light;Sand:sand;Honey:honey|golden;Olive:olive;Bronze:bronze|sun;Umber:umber|brown;Deep:deep|dark;Ebony:ebony|black'), P('Rosy:rosy|flush;Warm:warm;Golden:gold;Olive:olive;Cool:cool|wan')],
  body: [P('Slender:slender|slim|thin;Lean:lean;Average:;Athletic:strong|athletic;Stocky:stocky;Broad:broad|wide;Heavy:heavy|large;Rotund:rotund|fat|round;Wiry:wiry|quick;Hunched:hunched|bent|old'), P('Very short:tiny|very short;Short:short|small|little;Medium:;Tall:tall;Very tall:giant|towering|very tall')],
  face: [P('Oval:;Round:round|moon;Square:square|jaw;Long:long face|horse;Heart:heart;Diamond:diamond;Triangular:sharp;Gaunt:gaunt|wan|thin;Broad:broad;Pear:jowl'), P('Small:small;Narrow:narrow;Medium:;Wide:wide;Large:large')],
  hair: [P('Bald:bald;Cropped:cropped|short hair;Side-parted:neat|part;Long:long hair|flowing;Braided:braid;Topknot:topknot|samurai;Wild:wild|singed|unkempt;Curly:curl;Ponytail:ponytail|tied;Bun:bun|coil'), HAIRC],
  eyes: [P('Round:round eye;Almond:almond;Narrow:narrow|cunning|suspicious;Wide:wide|fear|wonder;Hooded:hooded|heavy;Closed:closed|blind|asleep|dead;Tired:tired|weary;Spectacles:spectacles|glasses|scholar;Monocle:monocle;Eyepatch:eyepatch|patch|one eye'), P('Black:black|dark;Blue:blue;Amber:amber|gold;Grey:grey|gray;Green:green')],
  nose: [P('Straight:;Long:long nose|nose;Hooked:hook|beak;Button:button;Broad:broad nose;Pointed:pointed;Crooked:crooked|broken;Flat:flat;Bulbous:bulb|drink;Upturned:upturned'), P('Small:small;Modest:;Large:large|big;Very long:very long|long nose;Dripping:ran|runny|drip|sink|sniff|wet')],
  mouth: [P('Smile:smile|kind|courtesy;Frown:frown|sorrow|grief;Straight:;Open:open|shout;Smirk:smirk|sly;Pout:pout;Grin:grin|laugh|jest;Tight:tight|stern;Grimace:grimace|pain;Whistling:whistle'), P('Thin:thin;Narrow:narrow;Full:full;Wide:wide;Broad:broad')],
  beard: [P('None:;Stubble:stubble;Mustache:mustache|moustache;Long mustache:long mustache|spanish;Goatee:goatee;Short beard:beard;Full beard:full beard;Long beard:long beard|old|elder|prophet;Sideburns:sideburn;Forked beard:forked|viking'), HAIRC],
  headwear: [P('None:;Captain’s hat:captain|admiral;Tricorne:tricorne|pirate;Hood:hood|cowl|cloak;Crown:crown|king|queen;Straw kasa:straw|kasa|fisher;Turban:turban;Cap:cap;Helmet:helmet|soldier|knight;Veil:veil|widow|bride'), INKS],
  top: [P('Officer’s coat:captain|officer|coat|uniform;Cloak:cloak|travel;Robe:robe|priest|monk;Armour:armour|armor|war|knight;Gown:gown|dress|lady;Rags:rags|ragged|poor|beggar;Tunic:tunic;Kimono:kimono|silk;Vest:vest|waistcoat;Apron:apron|cook|smith'), INKS],
  bottom: [P('Trousers:trousers;Breeches:breeches|captain;Long skirt:skirt|gown|lady;Short skirt:short skirt;Hakama:hakama;Kilt:kilt;Leggings:leggings;Torn trousers:torn|rags;Robe hem:robe|priest;Shorts:shorts'), INKS],
  shoes: [P('Boots:boots;Tall boots:tall boots|rider|captain;Sandals:sandal;Barefoot:barefoot|bare;Slippers:slipper;Geta:geta|clog;Shoes:shoes;Wrapped feet:wrapped;Sabatons:sabaton|knight;Buckled shoes:buckle|gentleman'), INKS],
  item: [P('None:;Sword:sword|blade;Lantern:lantern|lamp|light;Book:book|scroll|read;Spyglass:spyglass|ship|sea;Staff:staff|old|wander;Flower:flower|garden;Fishing rod:fish|rod;Umbrella:umbrella|rain;Mask:mask|disguise'), INKS],
};
export const FIGURE_OPTIONS: Record<FigureSlot, FigureOption[]> = Object.fromEntries(FIGURE_SLOTS.map(slot => {
  const [shapes, mods] = DEF[slot];
  return [slot, shapes.flatMap((sh, i) => mods.map((m, j) => ({ name: m.name ? `${sh.name} · ${m.name}` : sh.name, shape: i, mod: j, cue: sh.cue, modCue: m.cue })))];
})) as Record<FigureSlot, FigureOption[]>;

const count = (text: string, cue: string) => cue ? cue.split('|').reduce((n, w) => n + (text.match(new RegExp(`\\b${w}`, 'g'))?.length ?? 0), 0) : 0;
const FEMININE = /\b(she|her|woman|lady|girl|maid|queen|daughter|mother|wife|sister|widow)\b/;

/** Deterministic default from the description; player choices in `c.figure` win. */
export function figureFor(c: CharacterCard): Record<FigureSlot, number> {
  const text = c.entries.map(e => `${e.value} ${e.citation.note}`).join(' ').toLowerCase();
  const out = {} as Record<FigureSlot, number>;
  for (const slot of FIGURE_SLOTS) {
    const opts = FIGURE_OPTIONS[slot];
    const chosen = c.figure?.[slot];
    if (chosen !== undefined && chosen < opts.length) { out[slot] = chosen; continue; }
    const scores = opts.map(o => count(text, o.cue) * 3 + count(text, o.modCue));
    const best = Math.max(...scores);
    const seeded = hash(c.id + slot + text.slice(0, 60)) % opts.length;
    out[slot] = best > 0 ? scores.indexOf(best) : slot === 'beard' && FEMININE.test(text) ? 0 : seeded;
  }
  return out;
}
export const setFigure = (s: AmnesiacState, id: string, slot: FigureSlot, index: number): AmnesiacState => ({
  ...s, characters: s.characters.map(c => c.id !== id ? c : { ...c, figure: { ...figureFor(c), [slot]: ((index % FIGURE_OPTIONS[slot].length) + FIGURE_OPTIONS[slot].length) % FIGURE_OPTIONS[slot].length } }),
});

/** Bodily slots pass down; dress and carried things are the child's own. */
const HERITABLE: FigureSlot[] = ['race', 'skin', 'body', 'face', 'hair', 'eyes', 'nose', 'mouth'];
export type FeatureSource = 'mother' | 'father' | 'own';
/** ~35% mother, ~35% father, ~30% new for each heritable feature; deterministic by the child's id.
 *  Race is never rolled anew: it follows a parent, unless the child's genome carries a real
 *  single-gene condition (FGFR3/AIP/WBS/UROS), which sets the matching body label. */
export function inheritFigure(id: string, mother: CharacterCard, father: CharacterCard, worldSeed: number | string = 0) {
  const m = figureFor(mother), f = figureFor(father);
  const genome = inheritGenome(id, mother.genome ?? founderGenome(mother.id, worldSeed), father.genome ?? founderGenome(father.id, worldSeed));
  const figure: Partial<Record<FigureSlot, number>> = {}, features: Partial<Record<FigureSlot, FeatureSource>> = {};
  for (const slot of HERITABLE) {
    const r = (hash(`${id}#gene#${slot}`) >>> 0) % 20;
    const from: FeatureSource = slot === 'race' ? (r % 2 ? 'mother' : 'father') : r < 7 ? 'mother' : r < 14 ? 'father' : 'own';
    features[slot] = from;
    figure[slot] = from === 'mother' ? m[slot] : from === 'father' ? f[slot] : (hash(`${id}#novo#${slot}`) >>> 0) % FIGURE_OPTIONS[slot].length;
  }
  const syn = syndromicRace(genome);
  const synIdx = syn ? FIGURE_OPTIONS.race.findIndex(o => o.name === syn) : -1;
  if (synIdx >= 0) { figure.race = synIdx; features.race = 'own'; }
  return { figure, features, genome };
}
const FEATURE_WORD: Partial<Record<FigureSlot, string>> = { race: 'blood', skin: 'colouring', body: 'build', face: 'face', hair: 'hair', eyes: 'eyes', nose: 'nose', mouth: 'mouth' };
/** Plain words for the family resemblance, read from what was inherited at birth. */
export function resemblance(c: CharacterCard, motherName: string, fatherName: string, lineage: string): string | null {
  const f = c.kin?.features; if (!f) return null;
  const by = (src: FeatureSource) => HERITABLE.filter(k => f[k] === src && k !== 'race').map(k => {
    const opt = FIGURE_OPTIONS[k][figureFor(c)[k]]; return `${(opt?.name.split(' · ')[0] ?? '').toLowerCase()} ${FEATURE_WORD[k]}`.trim();
  });
  const mo = by('mother'), fa = by('father'), own = by('own');
  const parts = [mo.length ? `${motherName}'s ${mo.slice(0, 3).join(', ')}` : '', fa.length ? `the ${lineage} ${fa.slice(0, 3).join(', ')} of ${fatherName}` : ''].filter(Boolean);
  return `Has ${parts.join(', and ') || 'no plain likeness to either parent'}${own.length ? `; the ${own.map(x => x.split(' ').pop()).join(' and ')} ${own.length > 1 ? 'are' : 'is'} their own` : ''}.`;
}
