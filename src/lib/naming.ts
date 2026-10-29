// Pure, non-AI naming device: a passage keyword is translated into Gaelic, Japanese, Hindi/Sanskrit or
// Spanish, and that foreign sound is morphed back into an English-sounding (Anglican) name or toponym.
import { hash } from './library';
import { BUILDING_WORDS, CHARACTER_ROLES, GEOGRAPHICAL_FEATURES, ITEM_WORDS, itemKindOf, phoneticRoot, resonantTerm, type ItemKind } from './name-banks';

export const TONGUES = ['Gaelic', 'Japanese', 'Hindi', 'Spanish'] as const;
export type Tongue = (typeof TONGUES)[number];
type Gloss = [RegExp, string, Record<Tongue, string>];

/** Concept → translations. Spellings are simplified romanisations used only as sound sources. */
export const LEXICON: Gloss[] = [
  [/^wisdom$|^wise$/i, 'wisdom', { Gaelic: 'gliocas', Japanese: 'chie', Hindi: 'prajna', Spanish: 'sabiduria' }],
  [/^woe$|^grief$|^sorrow$/i, 'woe', { Gaelic: 'bron', Japanese: 'kanashimi', Hindi: 'shok', Spanish: 'pena' }],
  [/^madness$|^lunacy$/i, 'madness', { Gaelic: 'gealtacht', Japanese: 'kyoki', Hindi: 'unmad', Spanish: 'locura' }],
  [/fire|flame|burn|smold|smould|blaze/i, 'fire', { Gaelic: 'teine', Japanese: 'hono', Hindi: 'agni', Spanish: 'fuego' }],
  [/coal|ash|soot|cinder|lignite|ember/i, 'coal', { Gaelic: 'gual', Japanese: 'sumi', Hindi: 'koyla', Spanish: 'carbon' }],
  [/water|wet|rain|drip|sink|flow|leak/i, 'water', { Gaelic: 'uisce', Japanese: 'mizu', Hindi: 'jala', Spanish: 'agua' }],
  [/sea|ocean|wave|tide|brine|salt/i, 'sea', { Gaelic: 'muir', Japanese: 'umi', Hindi: 'sagar', Spanish: 'mar' }],
  [/river|stream|brook|current/i, 'river', { Gaelic: 'abhainn', Japanese: 'kawa', Hindi: 'nadi', Spanish: 'rio' }],
  [/stone|rock|marble|statue|flint/i, 'stone', { Gaelic: 'cloch', Japanese: 'ishi', Hindi: 'shila', Spanish: 'piedra' }],
  [/mountain|hill|peak|summit|ridge|cliff/i, 'mountain', { Gaelic: 'sliabh', Japanese: 'yama', Hindi: 'parvat', Spanish: 'monte' }],
  [/tree|wood|forest|pine|fir|birch|oak/i, 'tree', { Gaelic: 'crann', Japanese: 'kiyo', Hindi: 'vriksha', Spanish: 'arbol' }],
  [/dark|black|night|shadow|gloom/i, 'dark', { Gaelic: 'dubh', Japanese: 'kuro', Hindi: 'kala', Spanish: 'negro' }],
  [/light|bright|white|pale|wan|lamp/i, 'light', { Gaelic: 'solas', Japanese: 'hikari', Hindi: 'prakash', Spanish: 'luz' }],
  [/sun|day|dawn|gold/i, 'sun', { Gaelic: 'grian', Japanese: 'taiyo', Hindi: 'surya', Spanish: 'sol' }],
  [/moon|silver/i, 'moon', { Gaelic: 'gealach', Japanese: 'tsuki', Hindi: 'chandra', Spanish: 'luna' }],
  [/star|heaven|sky/i, 'star', { Gaelic: 'realt', Japanese: 'hoshi', Hindi: 'tara', Spanish: 'estrella' }],
  [/wind|storm|breath|air/i, 'wind', { Gaelic: 'gaoth', Japanese: 'kaze', Hindi: 'vayu', Spanish: 'viento' }],
  [/death|dead|grave|tomb|corpse|bone/i, 'death', { Gaelic: 'bas', Japanese: 'shino', Hindi: 'mrityu', Spanish: 'muerte' }],
  [/blood|wound|red/i, 'blood', { Gaelic: 'fuil', Japanese: 'chiyo', Hindi: 'rakta', Spanish: 'sangre' }],
  [/sword|blade|spear|war|battle|fight/i, 'sword', { Gaelic: 'claidheamh', Japanese: 'katana', Hindi: 'talvar', Spanish: 'espada' }],
  [/king|queen|lord|crown|throne|royal/i, 'king', { Gaelic: 'ri', Japanese: 'okimi', Hindi: 'raja', Spanish: 'rey' }],
  [/captain|ship|sail|boat|admiral/i, 'ship', { Gaelic: 'long', Japanese: 'fune', Hindi: 'nauka', Spanish: 'barco' }],
  [/love|heart|sweet|dear/i, 'heart', { Gaelic: 'croi', Japanese: 'kokoro', Hindi: 'hriday', Spanish: 'corazon' }],
  [/fear|dread|terror|afraid/i, 'fear', { Gaelic: 'eagla', Japanese: 'kowa', Hindi: 'bhaya', Spanish: 'miedo' }],
  [/god|holy|spirit|soul|temple|pray/i, 'spirit', { Gaelic: 'anam', Japanese: 'kami', Hindi: 'atma', Spanish: 'alma' }],
  [/iron|steel|chain|metal/i, 'iron', { Gaelic: 'iarann', Japanese: 'tetsu', Hindi: 'loha', Spanish: 'hierro' }],
  [/bird|wing|feather|crow|raven/i, 'bird', { Gaelic: 'ean', Japanese: 'tori', Hindi: 'pakshi', Spanish: 'pajaro' }],
  [/dog|hound|wolf|beast/i, 'hound', { Gaelic: 'cu', Japanese: 'inu', Hindi: 'kutta', Spanish: 'perro' }],
  [/book|word|letter|write|read|scholar/i, 'word', { Gaelic: 'focal', Japanese: 'kotoba', Hindi: 'shabd', Spanish: 'palabra' }],
  [/old|ancient|elder|age|grey|gray/i, 'old', { Gaelic: 'sean', Japanese: 'furui', Hindi: 'purana', Spanish: 'viejo' }],
  [/earth|land|ground|field|soil/i, 'earth', { Gaelic: 'talamh', Japanese: 'tsuchi', Hindi: 'bhumi', Spanish: 'tierra' }],
  [/flower|garden|rose|bloom/i, 'flower', { Gaelic: 'blath', Japanese: 'hana', Hindi: 'phool', Spanish: 'flor' }],
  [/courtesy|manner|mask|disguise|imposture|lie/i, 'mask', { Gaelic: 'aghaidh', Japanese: 'kamen', Hindi: 'mukhauta', Spanish: 'mascara' }],
  [/mad|lunacy|dream|sleep/i, 'dream', { Gaelic: 'aisling', Japanese: 'yume', Hindi: 'sapna', Spanish: 'sueno' }],
  [/road|path|journey|travel|way/i, 'road', { Gaelic: 'bothar', Japanese: 'michi', Hindi: 'marg', Spanish: 'camino' }],
];
const FALLBACK: Gloss = [/./, 'silence', { Gaelic: 'ciuin', Japanese: 'shizuka', Hindi: 'maun', Spanish: 'silencio' }];

/** Finds glossable concepts in passage order, most specific first. */
export function glosses(text: string): Gloss[] {
  const words = text.toLowerCase().match(/[a-z’'-]{3,}/g) ?? [];
  const found: Gloss[] = [];
  for (const w of words) for (const g of LEXICON) if (g[0].test(w) && !found.includes(g)) found.push(g);
  if (found.length) return found;
  // Unknown words retain their own sound instead of all collapsing into silence.
  const distinct = [...new Set(words)].filter(w => !/^(there|which|their|these|those|would|could|should|about|other|being|every|where|after|before|while|shall|that|this|with|from|have|were|they|them|than|then|but|and|the)$/.test(w)).sort((a,b) => b.length-a.length).slice(0,3);
  return distinct.length ? distinct.map(w => [/./, w, { Gaelic: w, Japanese: w, Hindi: w, Spanish: w }] as Gloss) : [FALLBACK];
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** Respell foreign phonetics as English sounds (e.g. kuro → cor, uisce → wisk, bhaya → bay). */
export function anglicize(word: string) {
  const heard = phoneticRoot(word); if (heard) return heard;
  let w = word.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const rules: [RegExp, string][] = [
    [/bh/g, 'b'], [/dh/g, 'd'], [/mh|bh/g, 'v'], [/aoi|ao/g, 'ee'], [/ui/g, 'wi'], [/^u/, 'w'], [/sc/g, 'sk'],
    [/ts/g, 's'], [/ch/g, 'ch'], [/^k/, 'c'], [/k(?=[aou])/g, 'c'], [/q/g, 'k'], [/ñ/g, 'ny'], [/j/g, 'j'],
    [/ou/g, 'ow'], [/uro$/, 'or'], [/ri$/, 'rey'], [/([aeiou])\1/g, '$1'], [/[aeiou]+$/, ''], [/h$/, ''],
  ];
  for (const [re, to] of rules) w = w.replace(re, to);
  return w.length < 2 ? word.toLowerCase().slice(0, 3) : w.slice(0, 6);
}
const SURNAME = ['ley', 'by', 'ford', 'well', 'wood', 'more', 'ham', 'thorne', 'croft', 'worth', 'combe', 'ridge'];
// English word onsets: one general sonority principle instead of per-case regexes.
const DIGRAPH = /^(th|sh|ch|ph|wh)/;
const LEGAL_ONSET = /^(?:[bcdfghjklmnpqrstvwxyz]|[bcdfgkpt][lr]|s[cklmnpqtw]|sc[lr]|sp[lr]|st[r]|dw|tw|thr|shr|squ|qu|gn)?[aeiouy]/;
/** Break an illegal English word-onset with an epenthetic vowel (Mritold → Maritold, Vreth → Vereth); digraphs stay atomic. */
export function repairOnset(word: string): string {
  const w = word.toLowerCase();
  if (!w || /^[aeiouy]/.test(w)) return word;
  const d = w.match(DIGRAPH)?.[0];
  if (d) { const rest = w.slice(d.length); return /^[aeiouyrl]/.test(rest) ? word : cap(d + 'a' + rest); }
  if (LEGAL_ONSET.test(w)) return word;
  return cap(w[0] + (w[0] === 'v' || w[0] === 'h' && w[1] !== 'r' ? 'e' : w[1] === 'r' && w[0] === 'v' ? 'e' : /[hv]/.test(w[0]!) ? (w[0] === 'v' ? 'e' : 'a') : 'a') + w.slice(1));
}
const join = (stem: string, end: string) => repairOnset(cap(stem.replace(/[aeiouy]$/, '') + end).replace(/(.)\1\1/g, '$1$1'));

const VIVID = /\b(wan|pale|smoldering|smouldering|singular|broken|swift|silent|lame|blind|weeping|grim|wild|black|red|grey|gray|old|brave|cunning|mad|lunatic|wicked|innocent|drowned|burned|holy|crooked|gaunt|tall|little|spanish|foreign|lonely|hollow)\b/i;
const ROLE = /\b(captain|king|queen|priest|monk|knight|soldier|sailor|stranger|widow|hunter|fisherman|merchant|scholar|prophet|giant|ghost|beggar|maid|witch|poet|doctor|thief|warrior|traveller|traveler|master|servant|lord|lady)\b/i;

export interface GeneratedName { name: string; nickname: string | null; full: string; origin: string; tongue: Tongue; root: string; foreign: string; role: string }

/** A name ending grown from the root's own phonemes, so names stop sharing one stamped rhythm. */
function phoneticEnding(stem: string, feminine: boolean, seed: number): string {
  const u = Math.abs(seed);
  const tail = stem.length > 3 ? stem.slice(-2) : stem.slice(-1);
  const soft = feminine ? ['a', 'e', 'is', 'eth', 'ow'] : ['en', 'on', 'an', 'o', 'er'];
  return u % 3 === 0 ? tail : soft[u % soft.length]!;
}

/**
 * Anglican-sounding personal name derived from a passage keyword; adds a nickname when the passage supports one.
 * When `dialectIndex` is given, the tongues follow the map's dialect continuum (same evolution as place names),
 * so a settlement's people sound like its ground, and the sounds shift as the survey grows.
 */
export function personName(text: string, variant = 0, feminine = false, dialectIndex?: number): GeneratedName {
  const gs = glosses(text), h = hash(`${text}#name#${variant}`);
  const g = gs[variant % gs.length] ?? FALLBACK, g2 = gs[(variant + 1) % gs.length] ?? g;
  let foreign: string, foreign2: string, tongue: Tongue, tongue2: Tongue;
  if (dialectIndex !== undefined) {
    const stage = PLACE_DIALECTS.indexOf(placeDialect(dialectIndex));
    const pair = DIALECT_PAIRS[stage] ?? ['Gaelic', 'Gaelic'];
    foreign = placeRoot(g, pair[0]); foreign2 = placeRoot(g2, pair[1]);
    tongue = (pair[0] === 'French' || pair[0] === 'German' || pair[0] === 'Russian' ? 'Gaelic' : pair[0]) as Tongue;
    tongue2 = (pair[1] === 'French' || pair[1] === 'German' || pair[1] === 'Russian' ? 'Spanish' : pair[1]) as Tongue;
  } else {
    tongue = TONGUES[(h + variant) % 4] ?? 'Gaelic'; tongue2 = TONGUES[(h + variant + 1 + (h >>> 4) % 3) % 4] ?? 'Spanish';
    foreign = g[2][tongue]; foreign2 = g2[2][tongue2];
  }
  const stem = anglicize(foreign), stem2 = anglicize(foreign2);
  const given = dialectIndex !== undefined
    ? cap(stem.replace(/[aeiouy]$/, '') + phoneticEnding(stem, feminine, h >>> 3)).replace(/(.)\1\1/g, '$1$1')
    : join(stem, (feminine ? GIVEN_F : GIVEN_M)[(h >>> 3) % 8] ?? 'ric');
  const surname = join(stem2, SURNAME[(h >>> 6) % SURNAME.length] ?? 'ley');
  const vivid = text.match(VIVID)?.[1], role = text.match(ROLE)?.[1];
  const rich = (text.match(/[a-z]{5,}/gi) ?? []).length >= 6;
  const nickname = vivid && role ? `The ${cap(vivid.toLowerCase())} ${cap(role.toLowerCase())}` : vivid && rich ? `${cap(vivid.toLowerCase())}` : role && rich ? `The ${cap(role.toLowerCase())}` : null;
  const name = `${given} ${surname}`;
  const full = nickname ? `${given} "${nickname}" ${surname}` : name;
  const origin = `"${g[1]}" in ${tongue} is "${foreign}", heard as ${given}; "${g2[1]}" in ${tongue2} is "${foreign2}", worn down to ${surname}.`;
  const occupation = roleFor(text, variant);
  return { name, nickname, full, origin, tongue, root: g[1], foreign, role: occupation };
}

export function roleFor(text: string, variant = 0) {
  const explicit = text.match(ROLE)?.[1];
  if (explicit) return cap(explicit.toLowerCase());
  const bank = /wisdom|book|word|read|learn/i.test(text) ? ['Scholar', 'Scribe', 'Keeper'] : /sea|ship|fish|sail/i.test(text) ? ['Sailor', 'Fisher', 'Guide'] : /stone|fire|iron|coal/i.test(text) ? ['Mason', 'Smith', 'Carpenter'] : CHARACTER_ROLES;
  const g = glosses(text)[0] ?? FALLBACK;
  return resonantTerm(anglicize(g[2].Gaelic), bank, variant);
}

// ——— Geography ———
export const TERRAINS = ['mountain', 'forest', 'coast', 'lake', 'marsh', 'river', 'plain', 'cave', 'island', 'ruin', 'tower', 'shrine'] as const;
export type Terrain = (typeof TERRAINS)[number];
const TERRAIN_CUES: [Terrain, RegExp][] = [
  ['tower', /tower|castle|fort|wall|keep|gate/i], ['shrine', /temple|shrine|church|god|holy|altar|statue/i], ['ruin', /ruin|tomb|grave|ash|wrack|broken/i],
  ['cave', /cave|abyss|deep|hollow|cavern|pit|under/i], ['island', /island|isle/i], ['coast', /coast|shore|sea|harbou?r|port|beach|tide|surturbrand/i],
  ['lake', /lake|pool|well|mere/i], ['river', /river|stream|brook|ford/i], ['marsh', /marsh|bog|fen|swamp|mire|peat/i],
  ['mountain', /mountain|hill|cliff|peak|ridge|crag|stone|rock/i], ['forest', /forest|wood|tree|pine|fir|birch|oak|grove/i], ['plain', /./],
];
export function terrainOf(text: string): Terrain { return (TERRAIN_CUES.find(([, re]) => re.test(text)) ?? ['plain'])[0]; }
const SUFFIX: Record<Terrain, string[]> = {
  mountain: ['fell', 'tor', 'crag', 'scar'], forest: ['wood', 'holt', 'hurst', 'shaw'], coast: ['ness', 'haven', 'strand', 'mouth'],
  lake: ['mere', 'water', 'pool'], marsh: ['moor', 'fen', 'carr'], river: ['ford', 'burn', 'brook'], plain: ['field', 'ley', 'wold'],
  cave: ['hole', 'delve', 'pit'], island: ['ey', 'holm', 'isle'], ruin: ['chester', 'barrow', 'stead'], tower: ['burgh', 'wick', 'keep'], shrine: ['kirk', 'minster', 'cross'],
};
const EPITHET: Record<Terrain, string[]> = {
  mountain: ['The Silent Shelf', 'The Broken Stair'], forest: ['The Stone Pines', 'The Listening Wood'], coast: ['The Coal Shore', 'The Salted Shallows'],
  lake: ['The Unlit Mirror', 'The Still Eye'], marsh: ['The Drowned Road', 'The Peat Hollows'], river: ['The Black Thread', 'The Slow Crossing'],
  plain: ['The Open Page', 'The Grey Reach'], cave: ['The Under-Throat', 'The Deep Room'], island: ['The Lonely Stone', 'The Last Isle'],
  ruin: ['The Burned Ledger', 'The Fallen Hall'], tower: ['The Watching Post', 'The Shut Gate'], shrine: ['The Forgotten Altar', 'The Speaking Stone'],
};
export interface GeneratedPlace { name: string; epithet: string | null; full: string; terrain: Terrain; origin: string }
export const PLACE_DIALECTS = ['Gaelic', 'French–Gaelic', 'French–Spanish', 'Spanish–German', 'German–Russian', 'Russian–Japanese', 'Japanese–Hindi'] as const;
/** Three discoveries per dialect, walking the same continuum backwards after its far end. */
export function placeDialect(discoveryIndex: number) {
  const step = Math.floor(Math.max(0, discoveryIndex) / 3) % 12;
  return PLACE_DIALECTS[step <= 6 ? step : 12 - step] ?? 'Gaelic';
}
const EUROPEAN_ROOTS: Record<string, [string, string, string]> = {
  wisdom: ['sagesse', 'weisheit', 'mudrost'], woe: ['chagrin', 'leid', 'gore'], madness: ['folie', 'wahnsinn', 'bezumie'],
  fire: ['feu', 'feuer', 'ogon'], coal: ['charbon', 'kohle', 'ugol'], water: ['eau', 'wasser', 'voda'],
  sea: ['mer', 'meer', 'more'], river: ['riviere', 'fluss', 'reka'], stone: ['pierre', 'stein', 'kamen'],
  mountain: ['mont', 'berg', 'gora'], tree: ['arbre', 'baum', 'derevo'], dark: ['sombre', 'dunkel', 'temny'],
  light: ['lumiere', 'licht', 'svet'], sun: ['soleil', 'sonne', 'solntse'], moon: ['lune', 'mond', 'luna'],
  star: ['etoile', 'stern', 'zvezda'], wind: ['vent', 'wind', 'veter'], death: ['mort', 'tod', 'smert'],
  blood: ['sang', 'blut', 'krov'], sword: ['epee', 'schwert', 'mech'], king: ['roi', 'konig', 'tsar'],
  ship: ['navire', 'schiff', 'korabl'], heart: ['coeur', 'herz', 'serdtse'], fear: ['peur', 'angst', 'strakh'],
  spirit: ['esprit', 'geist', 'dukh'], iron: ['fer', 'eisen', 'zhelezo'], bird: ['oiseau', 'vogel', 'ptitsa'],
  hound: ['chien', 'hund', 'sobaka'], word: ['mot', 'wort', 'slovo'], old: ['ancien', 'alt', 'stary'],
  earth: ['terre', 'erde', 'zemlya'], flower: ['fleur', 'blume', 'tsvetok'], mask: ['masque', 'maske', 'maska'],
  dream: ['reve', 'traum', 'son'], road: ['chemin', 'weg', 'doroga'], silence: ['silence', 'stille', 'tishina'],
};
type PlaceTongue = Tongue | 'French' | 'German' | 'Russian';
const DIALECT_PAIRS: [PlaceTongue, PlaceTongue][] = [['Gaelic', 'Gaelic'], ['French', 'Gaelic'], ['French', 'Spanish'], ['Spanish', 'German'], ['German', 'Russian'], ['Russian', 'Japanese'], ['Japanese', 'Hindi']];
function placeRoot(g: Gloss, language: PlaceTongue) {
  if (language === 'French' || language === 'German' || language === 'Russian') {
    return EUROPEAN_ROOTS[g[1]]?.[language === 'French' ? 0 : language === 'German' ? 1 : 2] ?? g[1];
  }
  return g[2][language];
}
export function placeName(text: string, variant = 0, discoveryIndex?: number): GeneratedPlace {
  const gs = glosses(text), h = hash(`${text}#place#${variant}`);
  const g = gs[variant % gs.length] ?? FALLBACK, tongue = TONGUES[(h + variant) % 4] ?? 'Gaelic', foreign = g[2][tongue];
  const terrain = terrainOf(text), suffix = SUFFIX[terrain][(h >>> 2) % SUFFIX[terrain].length] ?? 'field';
  if (discoveryIndex !== undefined) {
    const dialect = placeDialect(discoveryIndex), stage = PLACE_DIALECTS.indexOf(dialect);
    const pair = DIALECT_PAIRS[stage] ?? ['Gaelic', 'Gaelic'];
    const second = gs[(variant + 1) % gs.length] ?? g;
    const firstSound = anglicize(placeRoot(g, pair[0]));
    const secondSound = anglicize(placeRoot(second, pair[1]));
    const feature = resonantTerm(`${firstSound}${secondSound}`, GEOGRAPHICAL_FEATURES[terrain], variant);
    const name = `${cap(firstSound)}${secondSound === firstSound ? '' : cap(secondSound)} ${feature}`;
    return { name, epithet: null, full: name, terrain, origin: '' };
  }
  const name = join(anglicize(foreign), suffix);
  const rich = (text.match(/[a-z]{5,}/gi) ?? []).length >= 6;
  const epithet = rich ? EPITHET[terrain][(h >>> 5) % 2] ?? null : null;
  return { name, epithet, full: epithet ? `${name}, ${epithet}` : name, terrain, origin: `"${g[1]}" in ${tongue} is "${foreign}"; with the old ${terrain} ending "-${suffix}" it became ${name}.` };
}

/** One phonetic pipeline, with separate functional vocabularies for built and carried things. */
export function functionalName(text: string, domain: 'building' | 'item', variant = 0, opts: { buildingKind?: keyof typeof BUILDING_WORDS; itemKind?: ItemKind; discoveryIndex?: number } = {}) {
  const gs = glosses(text), first = gs[variant % gs.length] ?? FALLBACK, second = gs[(variant+1)%gs.length] ?? first;
  const dialect = placeDialect(opts.discoveryIndex ?? 0);
  const pair = DIALECT_PAIRS[PLACE_DIALECTS.indexOf(dialect)] ?? ['Gaelic', 'Gaelic'];
  const a = anglicize(placeRoot(first,pair[0])), b = anglicize(placeRoot(second,pair[1]));
  const kind = opts.itemKind ?? itemKindOf(text);
  const bank = domain === 'building' ? BUILDING_WORDS[opts.buildingKind ?? 'any'] : ITEM_WORDS[kind];
  const term = resonantTerm(`${a}${b}`,bank,variant);
  return { name: `${cap(a)}${a === b ? '' : cap(b)} ${term}`, term, kind };
}

// ——— Skills earned through exegesis ———
const SKILL_FORMS = ['{X}-Reading', '{X} Lore', 'Tracking by {X}', 'Speaking with {X}', '{X}-Craft', 'Enduring {X}', 'Hiding in {X}', 'Bargaining over {X}'];
export function skillName(text: string, variant = 0) {
  const words = (text.toLowerCase().match(/[a-z]{5,}/g) ?? []).filter(w => !/which|their|there|these|those|would|could|should|about|other|being|every|where|after|before|while|shall/.test(w));
  const root = words[(hash(text) + variant) % Math.max(1, words.length)] ?? 'silence';
  return (SKILL_FORMS[(hash(text + variant) >>> 2) % SKILL_FORMS.length] ?? '{X} Lore').replace('{X}', cap(root));
}

/** The gamble: the player stakes a strength 1–5; the Coin of Fate decides its sign. */
export const MAX_STAKE = 5;
export function wager(stake: number, face: 'Heads' | 'Tails') {
  const k = Math.max(1, Math.min(MAX_STAKE, Math.round(stake) || 1));
  return face === 'Heads' ? k : -k;
}
