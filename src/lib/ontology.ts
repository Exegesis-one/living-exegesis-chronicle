// Common Knowledge: a deterministic ontology of what exists, extracted from the six books and
// supplemented by occupation and geography corpora. No AI — a category lexicon is attested against
// the corpus at boot, so every concept the books mention carries a real citation.
import corpus from './corpus/books.json';
import { dictionaryConcepts } from './dictionary';

export type Category = 'clothing' | 'food' | 'weather' | 'animals' | 'trees' | 'buildings' | 'occupations' | 'tools' | 'family' | 'geography';
export type ConceptKind = 'thing' | 'action' | 'relation';
export interface Concept { word: string; category: Category | 'action' | 'relation'; kind: ConceptKind; source: 'literary' | 'occupation' | 'geography' | 'dictionary'; attested: number; cite?: string }

/** Seed lexicon: words the extractor looks for. Only words attested in the corpus become 'literary'. */
const LEXICON: Record<Category, string[]> = {
  clothing: ['shirt', 'cloak', 'coat', 'robe', 'tunic', 'hat', 'cap', 'boot', 'shoe', 'glove', 'belt', 'jacket', 'jerkin', 'shawl', 'apron', 'trousers', 'breeches', 'stocking', 'scarf', 'hood', 'dress', 'gown', 'mantle', 'vest', 'garment', 'cloth', 'sleeve', 'collar', 'button', 'wool', 'linen'],
  food: ['bread', 'fish', 'grain', 'salt', 'pork', 'meat', 'cheese', 'milk', 'butter', 'egg', 'apple', 'honey', 'wine', 'ale', 'beer', 'water', 'soup', 'porridge', 'meal', 'flour', 'corn', 'wheat', 'barley', 'oats', 'bean', 'pea', 'onion', 'garlic', 'herb', 'berry', 'nut', 'beef', 'mutton', 'ham', 'biscuit', 'oil', 'sugar', 'tea'],
  weather: ['rain', 'wind', 'storm', 'snow', 'frost', 'fog', 'mist', 'sun', 'cloud', 'thunder', 'lightning', 'hail', 'gale', 'calm', 'ice', 'heat', 'cold', 'drought', 'dew', 'season', 'winter', 'summer', 'spring', 'autumn', 'weather'],
  animals: ['whale', 'fish', 'horse', 'dog', 'cat', 'sheep', 'goat', 'cow', 'ox', 'pig', 'hen', 'bird', 'gull', 'crow', 'raven', 'albatross', 'wolf', 'fox', 'deer', 'hare', 'rabbit', 'rat', 'mouse', 'bee', 'serpent', 'snake', 'eagle', 'owl', 'shark', 'seal', 'lamb', 'bear', 'duck', 'goose', 'worm'],
  trees: ['oak', 'elm', 'willow', 'pine', 'ash', 'birch', 'yew', 'cedar', 'fir', 'beech', 'alder', 'hazel', 'thorn', 'palm', 'cypress', 'tree', 'wood', 'forest', 'grove'],
  buildings: ['house', 'church', 'chapel', 'barn', 'mill', 'tower', 'hall', 'cottage', 'hut', 'inn', 'tavern', 'temple', 'castle', 'bridge', 'wall', 'gate', 'door', 'roof', 'chimney', 'hearth', 'window', 'well', 'shed', 'stable', 'forge', 'granary', 'tomb', 'grave', 'cellar', 'garden', 'fence', 'road', 'street', 'market', 'shop', 'rectory', 'farm'],
  occupations: ['farmer', 'fisher', 'fisherman', 'smith', 'mason', 'weaver', 'baker', 'miller', 'priest', 'sailor', 'captain', 'shepherd', 'herder', 'carpenter', 'merchant', 'soldier', 'king', 'judge', 'clerk', 'scribe', 'doctor', 'healer', 'hunter', 'cook', 'servant', 'harpooneer', 'bailiff', 'potter', 'tanner', 'mayor', 'constable', 'reeve', 'alderman', 'burgess', 'magistrate', 'provost', 'sheriff', 'councillor', 'councilor', 'arbiter', 'beadle', 'warden', 'overseer', 'steward', 'elder', 'headman', 'governor'],
  tools: ['hammer', 'chisel', 'axe', 'saw', 'knife', 'needle', 'awl', 'net', 'rope', 'oar', 'spade', 'plough', 'plow', 'scythe', 'sickle', 'anvil', 'tongs', 'harpoon', 'lantern', 'lamp', 'candle', 'pot', 'kettle', 'bucket', 'basket', 'sack', 'ladder', 'loom', 'spindle', 'pen', 'ink', 'key', 'lock', 'nail', 'blade', 'staff'],
  family: ['mother', 'father', 'son', 'daughter', 'brother', 'sister', 'wife', 'husband', 'child', 'children', 'grandmother', 'grandfather', 'uncle', 'aunt', 'cousin', 'family', 'kin', 'parent', 'widow', 'orphan', 'baby', 'ancestor', 'neighbour', 'neighbor'],
  geography: ['river', 'sea', 'shore', 'coast', 'hill', 'mountain', 'valley', 'marsh', 'bog', 'lake', 'pond', 'island', 'field', 'meadow', 'plain', 'cliff', 'crag', 'rock', 'cave', 'harbour', 'harbor', 'bay', 'stream', 'brook', 'moor', 'heath', 'dune', 'peat', 'ford', 'spring', 'path', 'desert', 'ocean', 'beach'],
};
const ACTIONS = ['eat', 'build', 'trade', 'repair', 'mend', 'fish', 'travel', 'sail', 'hunt', 'plant', 'sow', 'reap', 'cook', 'weave', 'carry', 'sell', 'buy', 'pray', 'bury', 'dig', 'sleep', 'drink', 'sing', 'write', 'read'];
const RELATIONS = ['owns', 'inherits', 'owes', 'teaches', 'builds', 'remembers', 'marries', 'serves', 'rules', 'trusts'];

/** Occupation corpus: what a working life acquaints a person with. Matched by substring on the trade. */
const OCCUPATION_CORPUS: [RegExp, string[]][] = [
  [/net|fish|boat|harbour|weir/, ['net', 'boat', 'fish', 'rope', 'oar', 'tide', 'needle', 'gull', 'seal']],
  [/smith|forge|iron/, ['hammer', 'anvil', 'tongs', 'nail', 'blade', 'charcoal', 'horse']],
  [/mason|stone/, ['chisel', 'hammer', 'wall', 'rock', 'lime', 'quarry']],
  [/wood|carp|join|timber/, ['axe', 'saw', 'chisel', 'oak', 'ash', 'elm', 'pine', 'beam']],
  [/weav|spin|loom/, ['loom', 'spindle', 'wool', 'linen', 'cloak', 'shirt', 'tunic', 'sheep']],
  [/tann/, ['knife', 'pelt', 'jerkin', 'boot', 'belt', 'ox']],
  [/bak|mill|provision|granar/, ['bread', 'flour', 'grain', 'barley', 'oats', 'sack', 'mill', 'granary', 'rat']],
  [/herd|shep/, ['sheep', 'dog', 'lamb', 'wolf', 'pasture', 'fence', 'staff', 'fleece']],
  [/bailiff|reeve|toll|warden/, ['tax', 'boundary', 'deed', 'fine', 'storehouse', 'key', 'lock', 'gate']],
  [/copy|scrib|chronic|clerk/, ['pen', 'ink', 'parchment', 'book', 'candle', 'lamp']],
  [/heal|herb/, ['herb', 'knife', 'needle', 'honey', 'fever']],
  [/forag|hunt/, ['berry', 'nut', 'hare', 'deer', 'basket', 'knife', 'fox']],
  [/pott|clay/, ['pot', 'kiln', 'clay', 'jar', 'water']],
  [/chandl/, ['candle', 'lamp', 'tallow', 'wick']],
  [/well|dig/, ['spade', 'bucket', 'well', 'rope', 'spring']],
];
/** Geological corpus: what each terrain puts in front of a person every day. */
const GEOGRAPHY_CORPUS: Record<string, string[]> = {
  coast: ['sea', 'shore', 'tide', 'dune', 'gull', 'seal', 'boat', 'salt', 'storm', 'fish'],
  marsh: ['marsh', 'peat', 'reed', 'heron', 'fog', 'eel', 'bog'],
  river: ['river', 'ford', 'mill', 'willow', 'alder', 'trout', 'bridge', 'stream'],
  lake: ['lake', 'reed', 'duck', 'mist', 'willow'],
  forest: ['forest', 'oak', 'beech', 'deer', 'fox', 'owl', 'path', 'axe'],
  hill: ['hill', 'crag', 'sheep', 'heath', 'wind', 'rock', 'gorse'],
  mountain: ['mountain', 'crag', 'snow', 'eagle', 'cave', 'pine', 'cliff'],
  plain: ['field', 'meadow', 'barley', 'wheat', 'hare', 'plough', 'road'],
  ruins: ['wall', 'tomb', 'grave', 'stone', 'ancestor'],
};
/** Ordinary concepts every adult knows regardless of trade or region. */
export const EVERYDAY = ['shirt', 'coat', 'cloak', 'boot', 'bread', 'water', 'salt', 'rain', 'wind', 'sun', 'frost', 'house', 'door', 'hearth', 'roof', 'dog', 'hen', 'knife', 'pot', 'mother', 'father', 'child', 'family', 'neighbour', 'road', 'field', 'winter', 'summer'];

const CATEGORY_OF = new Map<string, Category>();
for (const [cat, words] of Object.entries(LEXICON) as [Category, string[]][]) for (const w of words) if (!CATEGORY_OF.has(w)) CATEGORY_OF.set(w, cat);
const EXTRA_CATEGORY: Record<string, Category> = {
  tide: 'geography', reed: 'trees', heron: 'animals', eel: 'animals', trout: 'animals', gorse: 'trees', pasture: 'geography', fleece: 'clothing', pelt: 'clothing',
  tax: 'buildings', boundary: 'geography', deed: 'tools', fine: 'tools', storehouse: 'buildings', charcoal: 'tools', lime: 'tools', quarry: 'geography', beam: 'tools',
  parchment: 'tools', book: 'tools', fever: 'weather', kiln: 'buildings', clay: 'geography', jar: 'tools', tallow: 'tools', wick: 'tools',
};
for (const [w, c] of Object.entries(EXTRA_CATEGORY)) if (!CATEGORY_OF.has(w)) CATEGORY_OF.set(w, c);
const DICTIONARY_CONCEPTS = dictionaryConcepts();
for (const entry of DICTIONARY_CONCEPTS) if (entry.category && !CATEGORY_OF.has(entry.word)) CATEGORY_OF.set(entry.word, entry.category);

const singular = (w: string) => w === 'children' ? 'child' : w === 'oxen' ? 'ox' : w === 'geese' ? 'goose' : w === 'mice' ? 'mouse' : w === 'sheep' || w === 'fish' ? w
  : /(ss|us)$/.test(w) ? w : /ies$/.test(w) && w.length > 4 ? w.slice(0, -3) + 'y' : /(ches|shes|xes|sses)$/.test(w) ? w.slice(0, -2) : /ves$/.test(w) && w.length > 4 ? w.slice(0, -3) + 'f' : /s$/.test(w) && w.length > 3 ? w.slice(0, -1) : w;
export const normalise = (w: string) => { const s = singular(w.toLowerCase()); return CATEGORY_OF.has(s) ? s : s.endsWith('f') && CATEGORY_OF.has(s.slice(0, -1) + 'fe') ? s.slice(0, -1) + 'fe' : s; };

let ONTOLOGY: Map<string, Concept> | null = null;
/** The boot-time extraction pass: tokenise every paragraph, count lexicon hits, keep the first citation. */
export function ontology(): Map<string, Concept> {
  if (ONTOLOGY) return ONTOLOGY;
  const map = new Map<string, Concept>();
  const books = corpus as { title: string; paragraphs: string[] }[];
  const actions = new Set(ACTIONS), relations = new Set(RELATIONS);
  for (const book of books) book.paragraphs.forEach((para, pi) => {
    for (const raw of para.toLowerCase().match(/[a-z]+/g) ?? []) {
      const w = normalise(raw);
      const cat = CATEGORY_OF.get(w);
      const kind: ConceptKind | null = cat ? 'thing' : actions.has(w) ? 'action' : relations.has(raw) ? 'relation' : null;
      if (!kind) continue;
      const key = kind === 'relation' ? raw : w;
      const prev = map.get(key);
      if (prev) prev.attested++;
      else map.set(key, { word: key, category: cat ?? (kind === 'action' ? 'action' : 'relation'), kind, source: 'literary', attested: 1, cite: `${book.title}, ¶${pi + 1}` });
    }
  });
  // Supplementary corpora: occupation and geography concepts exist even if no book names them.
  const supplement = (w: string, source: Concept['source']) => { if (!map.has(w)) map.set(w, { word: w, category: CATEGORY_OF.get(w) ?? 'tools', kind: 'thing', source, attested: 0 }); };
  for (const [, words] of OCCUPATION_CORPUS) words.forEach(w => supplement(w, 'occupation'));
  for (const words of Object.values(GEOGRAPHY_CORPUS)) words.forEach(w => supplement(w, 'geography'));
  for (const words of Object.values(LEXICON)) words.forEach(w => supplement(w, 'literary'));
  for (const entry of DICTIONARY_CONCEPTS) if (!map.has(entry.word) && entry.category) map.set(entry.word, { word: entry.word, category: entry.category, kind: 'thing', source: 'dictionary', attested: 0, cite: entry.cite });
  ONTOLOGY = map;
  return map;
}

/** All concepts in a category, most attested first — e.g. category('clothing') → shirt, cloak, robe... */
export const conceptsIn = (category: Concept['category']) => [...ontology().values()].filter(c => c.category === category).sort((a, b) => b.attested - a.attested).map(c => c.word);
export const categoryOf = (word: string): Concept['category'] | undefined => ontology().get(normalise(word))?.category;

/** What one person knows: everyday life + their trade + the ground they live on. Pure and stable. */
export function knownConcepts(occupation: string, terrain: string | undefined, settlementWords: string[] = []): string[] {
  const job = occupation.toLowerCase();
  const set = new Set(EVERYDAY);
  for (const [re, words] of OCCUPATION_CORPUS) if (re.test(job)) words.forEach(w => set.add(w));
  for (const w of GEOGRAPHY_CORPUS[terrain ?? 'plain'] ?? GEOGRAPHY_CORPUS['plain']!) set.add(w);
  for (const w of settlementWords) { const n = normalise(w); if (ontology().has(n)) set.add(n); }
  return [...set];
}

/** Concrete nouns mentioned in an utterance that the ontology recognises, in order of appearance. */
export function conceptsMentioned(text: string): { word: string; category: Category }[] {
  const out: { word: string; category: Category }[] = [];
  for (const raw of text.toLowerCase().match(/[a-z]+/g) ?? []) {
    if (raw.length < 3 || /^(the|and|you|your|have|any|for|with|what|who|how|are|was|did|does|like|about|that|this|there|here|can|will|would|some)$/.test(raw)) continue;
    const w = normalise(raw), c = ontology().get(w);
    if (c && c.kind === 'thing' && c.category !== 'action' && c.category !== 'relation' && !out.some(o => o.word === w)) out.push({ word: w, category: c.category as Category });
  }
  return out;
}
