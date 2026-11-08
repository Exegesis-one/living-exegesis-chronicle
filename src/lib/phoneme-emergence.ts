/**
 * Phoneme emergence: a disputable Scholar theory, not asserted in-world fact, holding that the
 * lost tongue's own sound system was shaped by real local substrate — the same materials, fauna,
 * flora, elevation and humidity ecology.ts/species.ts/living-natural-history.ts/hydrology.ts
 * already generate. Loosely after two real but genuinely contested hypotheses (Everett 2013's
 * altitude/ejective-consonant link; the acoustic-adaptation hypothesis for habitat-shaped signal
 * design), extended here as this world's own fiction, not a claim about real-world causation. A
 * phoneme enters a community's inventory only because something real and present there licenses
 * it — a fauna lineage's own mouth, a worked material's own mechanical regime, the ground's own
 * elevation/humidity and canopy — never an invented full inventory. Pure, unsaved, read-time.
 */
import type { AmnesiacState } from './amnesiac';
import { localLineages, sitesOf } from './living-natural-history';
import { mechanicalBehaviorOf, MANNER_FOR_BEHAVIOR, type ConsonantManner } from './materials-science';
import { elevation, humidity } from './hydrology';
import { hash } from './library';
import type { FaunaGenes, Lineage } from './species';
import { gatherFor } from './livelihood';

export type Place = 'labial' | 'coronal' | 'dorsal' | 'glottal';
export type Voicing = 'voiced' | 'voiceless';
export type VowelHeight = 'close' | 'open';
export type VowelBackness = 'front' | 'back';

export interface Consonant { place: Place; manner: ConsonantManner; voicing: Voicing; licensedBy: string }
export interface Vowel { height: VowelHeight; backness: VowelBackness; licensedBy: string }
export interface PhonemeInventory { communityId: string; consonants: Consonant[]; vowels: Vowel[] }

/** Scholar's theory: a mouth's own working shapes which place a people reach for first. */
const MOUTH_PLACE: Record<FaunaGenes['mouth'], Place> = {
  teeth: 'coronal', mandible: 'dorsal', beak: 'labial', proboscis: 'labial', filter: 'glottal',
};

/** Scholar's theory: thin, dry upland air favours a voiceless tongue; low wet ground a voiced one. */
function voicingAt(p: { x: number; y: number }, sites: { x: number; y: number; terrain?: string }[], seed: number): Voicing {
  return elevation(p, sites, seed) > humidity(p, sites, seed) ? 'voiceless' : 'voiced';
}

/** Scholar's theory: closed canopy (woody habits) favours a close call, open ground an open one;
 *  dense/upland terrain favours a front vowel, open low terrain a back one. Both axes can be
 *  jointly licensed by the same community when its real neighbourhood is mixed. */
const CLOSED_HABIT = new Set(['tree', 'shrub']);
const CLOSED_TERRAIN = /forest|mountain|hill|ruin/;

export function communityPhonemes(s: AmnesiacState, communityId: string): PhonemeInventory {
  const world = s.world;
  const g = world?.communities.find(c => c.id === communityId);
  const home = g ? world?.infill?.find(p => p.id === g.siteId) : undefined;
  if (!g || !home) return { communityId, consonants: [], vowels: [] };

  const lineages = localLineages(s, home);
  const sites = sitesOf(s).map(p => ({ x: p.x, y: p.y, ...(p.terrain !== undefined ? { terrain: p.terrain } : {}) }));
  const worldSeed = s.worldSeed ?? hash(s.places.map(p => p.id).join('|'));
  const voicing = voicingAt(home, sites, worldSeed);

  // Consonant place: only real local fauna lineages carry a mouth, so only fauna license place.
  const places = new Map<Place, string>();
  for (const l of lineages) if (l.kind === 'fauna') {
    const place = MOUTH_PLACE[(l.genes as FaunaGenes).mouth];
    if (!places.has(place)) places.set(place, l.cite);
  }
  // Consonant manner: any real local substrate licenses its own regime's manner. Fauna/flora
  // lineages can only ever yield brittle/fibrous/viscous (mechanicalBehaviorOf's Lineage branches
  // never return granular or plastic), so granular (fricative) and plastic (nasal) are only
  // reachable through real worked materials the ground itself affords — gatherFor's own
  // terrain-only logic (livelihood.ts), already used elsewhere for exactly this, not a table
  // invented here. Marsh/river/lake ground also affords clay independent of any trade.
  const manners = new Map<ConsonantManner, string>();
  const terrain = home.terrain ?? '';
  const groundMaterials = [...gatherFor('', terrain), ...(/marsh|river|lake/.test(terrain) ? ['clay' as const] : [])];
  for (const m of groundMaterials) {
    const regime = mechanicalBehaviorOf(m);
    if (regime) { const manner = MANNER_FOR_BEHAVIOR[regime]; if (!manners.has(manner)) manners.set(manner, `${m} of the ${terrain || 'home'} ground`); }
  }
  for (const l of lineages) {
    const manner = MANNER_FOR_BEHAVIOR[mechanicalBehaviorOf(l as Lineage) ?? 'fibrous'];
    if (!manners.has(manner)) manners.set(manner, l.cite);
  }
  const consonants: Consonant[] = [];
  for (const [place, placeCite] of places) for (const [manner, mannerCite] of manners)
    consonants.push({ place, manner, voicing, licensedBy: placeCite === mannerCite ? placeCite : `${placeCite}; ${mannerCite}` });

  // Vowels: height from real local flora/fauna habit mix, backness from real local terrain.
  const heights = new Set<VowelHeight>();
  for (const l of lineages) {
    const habit = l.kind === 'flora' ? (l.genes as { habit: string }).habit : undefined;
    heights.add(habit && CLOSED_HABIT.has(habit) ? 'close' : 'open');
  }
  if (!heights.size) heights.add('open');
  const backness: VowelBackness = CLOSED_TERRAIN.test(home.terrain ?? '') ? 'front' : 'back';
  const vowelCite = lineages[0]?.cite ?? `${home.terrain ?? 'plain'} ground`;
  const vowels: Vowel[] = [...heights].map(height => ({ height, backness, licensedBy: vowelCite }));

  return { communityId, consonants, vowels };
}

/** Fixed romanisation, same status as the rest of this module: the Scholar's own convention for
 *  writing down a sound, not a claim that this is how it was truly pronounced. Total over every
 *  place x manner pair so no combination is silently dropped; voicing flips a handful of plosives
 *  and fricatives where English spelling offers a natural voiced counterpart, and leaves the rest
 *  (affricate/nasal/liquid, and glottal generally) unchanged, since this orthography has no voiced
 *  letter for them to reach for. */
const BASE: Record<ConsonantManner, Record<Place, string>> = {
  plosive: { labial: 'p', coronal: 't', dorsal: 'k', glottal: 'q' },
  fricative: { labial: 'f', coronal: 's', dorsal: 'x', glottal: 'h' },
  affricate: { labial: 'pf', coronal: 'ch', dorsal: 'kx', glottal: 'ch' },
  nasal: { labial: 'm', coronal: 'n', dorsal: 'ng', glottal: 'n' },
  liquid: { labial: 'w', coronal: 'l', dorsal: 'y', glottal: 'r' },
};
const VOICED: Partial<Record<string, string>> = { p: 'b', t: 'd', k: 'g', q: 'g', f: 'v', s: 'z', x: 'gh' };
export function spellConsonant(c: Consonant): string {
  const base = BASE[c.manner][c.place];
  return c.voicing === 'voiced' ? VOICED[base] ?? base : base;
}
const VOWEL_LETTER: Record<VowelHeight, Record<VowelBackness, string>> = {
  close: { front: 'i', back: 'u' }, open: { front: 'e', back: 'a' },
};
export function spellVowel(v: Vowel): string { return VOWEL_LETTER[v.height][v.backness]; }

/** One syllable: onset consonant + vowel nucleus, with a coda consonant on roughly half of draws
 *  (never the same consonant class twice in a row inside one word, so a generated word doesn't
 *  degenerate into a single repeated sound). Honest failure (undefined) when the inventory can't
 *  support even one syllable — never falls back to an invented default phoneme. */
function syllable(inv: PhonemeInventory, salt: string, withCoda: boolean): string | undefined {
  if (!inv.consonants.length || !inv.vowels.length) return undefined;
  const onset = inv.consonants[(hash(`${salt}:onset`) >>> 0) % inv.consonants.length]!;
  const nucleus = inv.vowels[(hash(`${salt}:nucleus`) >>> 0) % inv.vowels.length]!;
  const coda = withCoda && inv.consonants.length > 1
    ? inv.consonants.filter(c => c.manner !== onset.manner)[(hash(`${salt}:coda`) >>> 0) % Math.max(1, inv.consonants.length - 1)]
    : undefined;
  return `${spellConsonant(onset)}${spellVowel(nucleus)}${coda ? spellConsonant(coda) : ''}`;
}

/** A generated word of `syllables` syllables (1-3) from this community's own derived inventory,
 *  deterministic in `seed`. Undefined when the inventory is empty (no real local substrate yet
 *  licenses any sound here) — an honest gap, not a fabricated placeholder word. */
export function wordFromInventory(inv: PhonemeInventory, seed: string, syllables: 1 | 2 | 3 = 2): string | undefined {
  const parts: string[] = [];
  for (let i = 0; i < syllables; i++) {
    const s = syllable(inv, `${seed}:${i}`, (hash(`${seed}:coda?:${i}`) >>> 0) % 2 === 0);
    if (!s) return undefined;
    parts.push(s);
  }
  const joined = parts.join('');
  return joined.charAt(0).toUpperCase() + joined.slice(1);
}

/** `n` distinct candidate words for one naming slot (a role's medium, an office's site, â€¦), the
 *  same shape as the old hand-typed arrays they replace: callers still pick one deterministically
 *  from a short list rather than always taking the first draw. Shorter than `n` only when the
 *  inventory is too sparse to keep producing distinct forms (honest, not padded). */
export function wordBank(inv: PhonemeInventory, seed: string, n: number, syllables: 1 | 2 | 3 = 2): string[] {
  const out: string[] = []; const seen = new Set<string>();
  for (let i = 0; out.length < n && i < n * 4; i++) {
    const w = wordFromInventory(inv, `${seed}:${i}`, syllables);
    if (w && !seen.has(w)) { seen.add(w); out.push(w); }
  }
  return out;
}
