// A synthetic proto-language for the native layer under English (english-arrival.ts): the words a
// community had for things before it had English to tell them in.
//
// Two steps, kept separate because they answer to different causes:
//  - `protoRoot`: one meaning-bearing root per concept per world, drawn from naming.ts's existing
//    glossed bank of real-language roots (Gaelic, Japanese, Hindi/Sanskrit, Spanish). Which tongue
//    supplies which concept is seeded by the world, so each world's proto-language is its own mixture
//    and never English. The roots are sound sources only, the same status naming.ts gives them.
//  - `nativize`: that root passed through one community's own phoneme inventory
//    (phoneme-emergence.ts). Every sound the community cannot make is replaced by the nearest one it
//    can, so the same root comes out differently in different settlements -- cognates, a shared
//    phonetic gene carried through different mouths. This is ordinary loanword nativization.
//
// Replaces nothing yet. It exists so that names for work and things need not be English words pulled
// from the six source books (composed-trades.ts's agent nouns, which yield forms like "jesuser").
// Pure, read-time, nothing saved, and deliberately NOT wired into naming, trades or speech:
// formalized and verified in isolation first, same discipline as planetary-affordance.ts.
import type { AmnesiacState } from './amnesiac';
import { worldSeedOf } from './community-text';
import { hash, rng } from './library';
import type { ConsonantManner } from './materials-science';
import { LEXICON, TONGUES, type Tongue } from './naming';
import { communityPhonemes, spellConsonant, spellVowel, type Consonant, type PhonemeInventory, type Place, type Vowel, type VowelBackness, type VowelHeight } from './phoneme-emergence';

/** Every concept the bank can name, by its English gloss (the gloss is an index, never spoken). */
export const CONCEPTS: readonly string[] = LEXICON.map(g => g[1]);

export interface ProtoRoot { concept: string; tongue: Tongue; root: string }
/** The world's own root for a concept. Same world, same concept, always the same root. */
export function protoRoot(worldSeed: string | number, concept: string): ProtoRoot | undefined {
  const g = LEXICON.find(x => x[1] === concept);
  if (!g) return undefined;
  const tongue = TONGUES[Math.floor(rng(hash(`${worldSeed}:proto-root:${concept}`))() * TONGUES.length)] ?? TONGUES[0];
  return { concept, tongue, root: g[2][tongue] };
}

// Romanised letters read as rough articulations. Auditable approximations, not a claim to phonetic
// accuracy -- the same status name-banks.ts gives its own sound keys.
const CONSONANT_FEATURES: Record<string, [Place, ConsonantManner]> = {
  p: ['labial', 'plosive'], b: ['labial', 'plosive'], bh: ['labial', 'plosive'], m: ['labial', 'nasal'], f: ['labial', 'fricative'], v: ['labial', 'fricative'], ph: ['labial', 'fricative'], w: ['labial', 'liquid'],
  t: ['coronal', 'plosive'], d: ['coronal', 'plosive'], dh: ['coronal', 'plosive'], n: ['coronal', 'nasal'], s: ['coronal', 'fricative'], z: ['coronal', 'fricative'], sh: ['coronal', 'fricative'], th: ['coronal', 'fricative'],
  ch: ['coronal', 'affricate'], j: ['coronal', 'affricate'], ts: ['coronal', 'affricate'], l: ['coronal', 'liquid'], r: ['coronal', 'liquid'],
  k: ['dorsal', 'plosive'], g: ['dorsal', 'plosive'], c: ['dorsal', 'plosive'], q: ['dorsal', 'plosive'], ng: ['dorsal', 'nasal'], x: ['dorsal', 'fricative'], kh: ['dorsal', 'fricative'], gh: ['dorsal', 'fricative'], y: ['dorsal', 'liquid'],
  h: ['glottal', 'fricative'],
};
const VOWEL_FEATURES: Record<string, [VowelHeight, VowelBackness]> = { i: ['close', 'front'], u: ['close', 'back'], e: ['open', 'front'], o: ['open', 'back'], a: ['open', 'back'] };
const DIGRAPHS = ['bh', 'ph', 'dh', 'sh', 'th', 'ch', 'ts', 'ng', 'kh', 'gh'];
const PLACE_ORDER: Place[] = ['labial', 'coronal', 'dorsal', 'glottal'];
const OBSTRUENT = new Set<ConsonantManner>(['plosive', 'fricative', 'affricate']);

/** Manner outranks place: manner is the feature this engine already ties to what a sound is FOR
 *  (a regime's acoustic signature, an archetype's affinity), so it is the one worth keeping when a
 *  mouth cannot keep both. Ties fall to the inventory's own order (first licensed wins). */
function nearestConsonant(place: Place, manner: ConsonantManner, inv: Consonant[]): Consonant | undefined {
  let best: Consonant | undefined, bestScore = Infinity;
  for (const c of inv) {
    const mannerGap = c.manner === manner ? 0 : OBSTRUENT.has(c.manner) === OBSTRUENT.has(manner) ? 1 : 2;
    const score = mannerGap * 10 + Math.abs(PLACE_ORDER.indexOf(c.place) - PLACE_ORDER.indexOf(place));
    if (score < bestScore) { best = c; bestScore = score; }
  }
  return best;
}
function nearestVowel(height: VowelHeight, backness: VowelBackness, inv: Vowel[]): Vowel | undefined {
  let best: Vowel | undefined, bestScore = Infinity;
  for (const v of inv) { const score = (v.height === height ? 0 : 1) + (v.backness === backness ? 0 : 1); if (score < bestScore) { best = v; bestScore = score; } }
  return best;
}

/** A root as one community's mouths would say it: only sounds in its inventory, in the root's own
 *  order. Returns null for an inventory with no consonants or no vowels (an honest absence, never a
 *  repaired placeholder) or a root with nothing readable in it. */
export function nativize(root: string, inv: PhonemeInventory): string | null {
  if (!inv.consonants.length || !inv.vowels.length) return null;
  const w = root.toLowerCase().normalize('NFD').replace(/[^a-z]/g, '');
  const out: string[] = [];
  for (let i = 0; i < w.length;) {
    const two = w.slice(i, i + 2), key = DIGRAPHS.includes(two) ? two : w[i]!;
    i += key.length;
    const cf = CONSONANT_FEATURES[key], vf = VOWEL_FEATURES[key];
    const c = cf ? nearestConsonant(cf[0], cf[1], inv.consonants) : undefined;
    const v = vf ? nearestVowel(vf[0], vf[1], inv.vowels) : undefined;
    const piece = c ? spellConsonant(c) : v ? spellVowel(v) : undefined;
    // A sound repeated back to back after replacement is said once.
    if (piece && out[out.length - 1] !== piece) out.push(piece);
  }
  return out.length ? out.join('') : null;
}

export interface NativeWord extends ProtoRoot { communityId: string; word: string }
/** One community's own word for a concept: the world's root for it, through that community's sounds. */
export function nativeWord(s: AmnesiacState, communityId: string, concept: string): NativeWord | null {
  const proto = protoRoot(worldSeedOf(s), concept);
  if (!proto) return null;
  const word = nativize(proto.root, communityPhonemes(s, communityId));
  return word ? { ...proto, communityId, word } : null;
}
