/**
 * Phoneme emergence: a disputable Scholar theory, not asserted in-world fact, holding that the
 * lost tongue's own sound system was shaped by real local substrate — the same materials, fauna,
 * flora, elevation, humidity and population ecology.ts/species.ts/living-natural-history.ts/
 * hydrology.ts/community-text.ts already generate. Four separately-cited, separately-contested
 * real hypotheses, kept apart rather than conflated into one derived value: Everett (2013) for
 * altitude → voicing; Everett et al. (2015) for humidity → tone; the acoustic-adaptation
 * hypothesis for canopy/terrain → vowel space; Atkinson (2011)'s serial-founder-effect model for
 * population/biodiversity → inventory richness (distinct from, and not to be confused with,
 * Trudgill's majority-wins leveling under real contact, which cultural-crystallization.ts already
 * owns). A phoneme enters a community's inventory only because something real and present there
 * licenses it — a fauna lineage's own mouth, a worked material's own mechanical regime, the
 * ground's own elevation/humidity/canopy, its own population — never an invented full inventory.
 * A long-isolated community (real age via `communityAge`, real absence of `tradeContact`, both
 * from community-text.ts — the same two signals that already damp its text drift) independently
 * drifts its voicing/vowel-backness away from the pure substrate default over time, the same
 * direction real dialects diverge without contact; frequent real contact damps this toward zero,
 * exactly mirroring `mutateCommunityText`'s own contact-damped rate. Pure, unsaved, read-time —
 * drift is a deterministic function of real age and the current ledger, never a wall-clock or
 * per-tick random reseed.
 */
import type { AmnesiacState, Community } from './amnesiac';
import { localLineages, sitesOf } from './living-natural-history';
import { mechanicalBehaviorOf, MANNER_FOR_BEHAVIOR, type ConsonantManner } from './materials-science';
import { elevation, humidity } from './hydrology';
import { hash } from './library';
import type { FaunaGenes, Lineage } from './species';
import { gatherFor } from './livelihood';
import { communityAge, tradeContact } from './community-text';
import type { IncidentArchetype } from './cultural-routing';

export type Place = 'labial' | 'coronal' | 'dorsal' | 'glottal';
export type Voicing = 'voiced' | 'voiceless';
export type VowelHeight = 'close' | 'open';
export type VowelBackness = 'front' | 'back';
export type Tone = 'level' | 'rising' | 'falling';

export interface Consonant { place: Place; manner: ConsonantManner; voicing: Voicing; licensedBy: string }
export interface Vowel { height: VowelHeight; backness: VowelBackness; licensedBy: string }
export interface PhonemeInventory { communityId: string; consonants: Consonant[]; vowels: Vowel[]; tones: Tone[] }

/** Scholar's theory: a mouth's own working shapes which place a people reach for first. */
const MOUTH_PLACE: Record<FaunaGenes['mouth'], Place> = {
  teeth: 'coronal', mandible: 'dorsal', beak: 'labial', proboscis: 'labial', filter: 'glottal',
};

const CLOSED_HABIT = new Set(['tree', 'shrub']);
const CLOSED_TERRAIN = /forest|mountain|hill|ruin/;
/** Deterministic in community id + real age only — never the current tick — so a loaded book
 *  can't make drift jitter; it only ever deepens as real age (communityAge) grows. */
const driftRoll = (key: string) => ((hash(key) >>> 0) % 1000) / 1000;
/** Grows slowly with real age, capped; real current tradeContact damps it toward near-zero, the
 *  same 0.35x/1x shape mutateCommunityText already uses for its own rate. */
const driftProbability = (age: number, contact: boolean) => Math.min(0.4, age / 3000) * (contact ? 0.2 : 1);

export function communityPhonemes(s: AmnesiacState, communityId: string): PhonemeInventory {
  const world = s.world;
  const g = world?.communities.find(c => c.id === communityId);
  const home = g ? world?.infill?.find(p => p.id === g.siteId) : undefined;
  if (!g || !home) return { communityId, consonants: [], vowels: [], tones: [] };

  const lineages = localLineages(s, home);
  const sites = sitesOf(s).map(p => ({ x: p.x, y: p.y, ...(p.terrain !== undefined ? { terrain: p.terrain } : {}) }));
  const worldSeed = s.worldSeed ?? hash(s.places.map(p => p.id).join('|'));

  // Voicing (Everett 2013, altitude alone) and tone (Everett et al. 2015, humidity alone) are
  // kept as two separately-licensed axes rather than one conflated derived value.
  const baseVoicing: Voicing = elevation(home, sites, worldSeed) > 0.5 ? 'voiceless' : 'voiced';
  const tones: Tone[] = humidity(home, sites, worldSeed) > 0.5 ? ['level', 'rising', 'falling'] : ['level'];

  // Isolation drift: real age (communityAge) without real current contact (tradeContact) — the
  // same two signals mutateCommunityText already reads — independently flips voicing/backness
  // away from the pure substrate default, deterministically (never per-tick), damped toward zero
  // by real contact.
  const tick = world?.ticks ?? 0;
  const age = communityAge(g, tick), contact = tradeContact(s, communityId);
  const p = driftProbability(age, contact);
  const voicing: Voicing = driftRoll(`${communityId}:voicing-drift`) < p
    ? (baseVoicing === 'voiced' ? 'voiceless' : 'voiced') : baseVoicing;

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

  // Atkinson (2011) serial-founder-effect correlate: a small, biodiversity-poor founder population
  // keeps only the first-licensed place/manner it met rather than the full set a richer, larger
  // one would have accumulated — real population (g.residents.length) and real local species
  // count (lineages.length), not an invented smallness dial. The natural substrate licensing
  // above already shrinks a biodiversity-poor site's inventory on its own (fewer fauna mouths,
  // fewer worked materials); this gate adds the population half of the correlate on top of that,
  // so a small *and* sparse founding — not biodiversity alone — is what forces the extra squeeze.
  const founderEffect = g.residents.length < 6 && lineages.length < 6;
  const placeEntries = founderEffect ? [...places].slice(0, 1) : [...places];
  const mannerEntries = founderEffect ? [...manners].slice(0, 1) : [...manners];

  const consonants: Consonant[] = [];
  for (const [place, placeCite] of placeEntries) for (const [manner, mannerCite] of mannerEntries)
    consonants.push({ place, manner, voicing, licensedBy: placeCite === mannerCite ? placeCite : `${placeCite}; ${mannerCite}` });

  // Vowels: height from real local flora/fauna habit mix, backness from real local terrain, then
  // isolation drift (same age/contact signal as voicing, its own salt) can flip backness too.
  const heights = new Set<VowelHeight>();
  for (const l of lineages) {
    const habit = l.kind === 'flora' ? (l.genes as { habit: string }).habit : undefined;
    heights.add(habit && CLOSED_HABIT.has(habit) ? 'close' : 'open');
  }
  if (!heights.size) heights.add('open');
  const baseBackness: VowelBackness = CLOSED_TERRAIN.test(terrain) ? 'front' : 'back';
  const backness: VowelBackness = driftRoll(`${communityId}:backness-drift`) < p
    ? (baseBackness === 'front' ? 'back' : 'front') : baseBackness;
  const vowelCite = lineages[0]?.cite ?? `${terrain || 'plain'} ground`;
  const vowels: Vowel[] = [...heights].map(height => ({ height, backness, licensedBy: vowelCite }));

  return { communityId, consonants, vowels, tones };
}

/** Fixed romanisation, same status as the rest of this module: the Scholar's own convention for
 *  writing down a sound, not a claim that this is how it was truly pronounced. Total over every
 *  place x manner pair so no combination is silently dropped; voicing flips a handful of plosives
 *  and fricatives where English spelling offers a natural voiced counterpart, and leaves the rest
 *  (affricate/nasal/liquid, and glottal generally) unchanged, since this orthography has no voiced
 *  letter for them to reach for. Tone is marked by a trailing accent on the vowel, never a letter
 *  swap, so a toneless community's spelling is untouched. */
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
const TONE_MARK: Record<Tone, string> = { level: '', rising: '́', falling: '̀' };
export function spellVowel(v: Vowel, tone: Tone = 'level'): string { return VOWEL_LETTER[v.height][v.backness] + TONE_MARK[tone]; }

/** Scholar's theory of function-marking: a word's own shape leans toward the manner that suits
 *  what it names, not a uniform draw across the whole inventory — SpecialistWatcher reaches for
 *  crisp plosive/affricate articulation, ApotropaicRite for breathy fricative/nasal, VigilantHabit
 *  for flowing liquid. A manner absent from the archetype's affinity list keeps the uniform weight
 *  of 1, so this only ever biases a real local sound, never adds one. */
const ARCHETYPE_MANNER_AFFINITY: Record<IncidentArchetype, Partial<Record<ConsonantManner, number>>> = {
  SpecialistWatcher: { plosive: 3, affricate: 2 },
  ApotropaicRite: { fricative: 3, nasal: 2 },
  VigilantHabit: { liquid: 3 },
  DissolvedNothing: {},
};
function weightedIndex(weights: readonly number[], h: number): number {
  const total = weights.reduce((a, b) => a + b, 0);
  let r = ((h >>> 0) % 1000) / 1000 * total;
  for (let i = 0; i < weights.length; i++) { r -= weights[i]!; if (r <= 0) return i; }
  return weights.length - 1;
}

/** One syllable: onset consonant + vowel nucleus, with a coda consonant on roughly half of draws
 *  (never the same consonant class twice in a row inside one word, so a generated word doesn't
 *  degenerate into a single repeated sound). `affinity` biases which manner the onset/coda lean
 *  toward (see ARCHETYPE_MANNER_AFFINITY) without ever adding a phoneme the inventory lacks.
 *  Honest failure (undefined) when the inventory can't support even one syllable — never falls
 *  back to an invented default phoneme. */
function syllable(inv: PhonemeInventory, salt: string, withCoda: boolean, affinity: Partial<Record<ConsonantManner, number>>): string | undefined {
  if (!inv.consonants.length || !inv.vowels.length) return undefined;
  const weightOf = (c: Consonant) => affinity[c.manner] ?? 1;
  const onset = inv.consonants[weightedIndex(inv.consonants.map(weightOf), hash(`${salt}:onset`))]!;
  const nucleus = inv.vowels[(hash(`${salt}:nucleus`) >>> 0) % inv.vowels.length]!;
  const tone = inv.tones[(hash(`${salt}:tone`) >>> 0) % inv.tones.length]!;
  const codaPool = inv.consonants.filter(c => c.manner !== onset.manner);
  const coda = withCoda && codaPool.length ? codaPool[weightedIndex(codaPool.map(weightOf), hash(`${salt}:coda`))] : undefined;
  return `${spellConsonant(onset)}${spellVowel(nucleus, tone)}${coda ? spellConsonant(coda) : ''}`;
}

/** A generated word of `syllables` syllables (1-3) from this community's own derived inventory,
 *  deterministic in `seed`. `affinity` (see ARCHETYPE_MANNER_AFFINITY) biases toward the manner
 *  that suits what the word is naming; omit it for a uniform draw. Undefined when the inventory is
 *  empty (no real local substrate yet licenses any sound here) — an honest gap, never a fabricated
 *  placeholder word. */
export function wordFromInventory(inv: PhonemeInventory, seed: string, syllables: 1 | 2 | 3 = 2, affinity: Partial<Record<ConsonantManner, number>> = {}): string | undefined {
  const parts: string[] = [];
  for (let i = 0; i < syllables; i++) {
    const s = syllable(inv, `${seed}:${i}`, (hash(`${seed}:coda?:${i}`) >>> 0) % 2 === 0, affinity);
    if (!s) return undefined;
    parts.push(s);
  }
  const joined = parts.join('');
  return joined.charAt(0).toUpperCase() + joined.slice(1);
}

/** `n` distinct candidate words for one naming slot (a role's medium, an office's site, …), the
 *  same shape as the old hand-typed arrays they replace: callers still pick one deterministically
 *  from a short list rather than always taking the first draw. Shorter than `n` only when the
 *  inventory is too sparse to keep producing distinct forms (honest, not padded). */
export function wordBank(inv: PhonemeInventory, seed: string, n: number, syllables: 1 | 2 | 3 = 2, affinity: Partial<Record<ConsonantManner, number>> = {}): string[] {
  const out: string[] = []; const seen = new Set<string>();
  for (let i = 0; out.length < n && i < n * 4; i++) {
    const w = wordFromInventory(inv, `${seed}:${i}`, syllables, affinity);
    if (w && !seen.has(w)) { seen.add(w); out.push(w); }
  }
  return out;
}

/** The function's own bias table, exported so callers (cultural-morphology.ts) salt their word
 *  banks the same way this module's own tests verify, rather than re-declaring the table. */
export function affinityOf(archetype: IncidentArchetype): Partial<Record<ConsonantManner, number>> { return ARCHETYPE_MANNER_AFFINITY[archetype]; }

/** A stable morphological marker for one (community, archetype) pair — every word this community
 *  ever produces for this archetype carries the same affix, because it is salted only by community
 *  and archetype, never by the individual seed/failure kind. That stability (not the concatenation
 *  itself) is what makes it a bound functional marker rather than another root pick: a real
 *  recurring form tied to a real recurring function, the same test real affixes meet. One syllable,
 *  drawn with this archetype's own affinity so the marker itself sounds like what it marks.
 *  Undefined when the community's inventory can't support it (honest gap, as elsewhere). */
export function stableAffix(inv: PhonemeInventory, communityId: string, archetype: IncidentArchetype): string | undefined {
  const w = wordFromInventory(inv, `${communityId}:affix:${archetype}`, 1, affinityOf(archetype));
  return w?.toLowerCase();
}
