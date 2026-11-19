// The sounds a body can make, from the body: which places it can articulate at, which manners, which vowels. The jaw-cycle frame (vocal-frame.ts) is the earliest layer of this; this is the whole space the later
// sounds are drawn from. What a mouth can do follows its parts (VocalApparatus): lips give the labial place, a tongue tip the coronal and the front vowels, a tongue body the dorsal place and the back and central
// vowels, a soft palate the nasals; a tip also gives trills and laterals; a jaw alone gives the glottal breath and one open vowel. Voicing pairs the obstruents. What the world lets carry, and which of these
// a people actually keep, is not decided here (signal-channels.ts, phoneme-lineage.ts, phoneme-basin.ts): this is only what is possible.
// Engine posits (stated): the letters, the vowel grid (three heights, three backnesses), the gating of each manner by part, voicing pairs for stops and fricatives only.
import type { VocalApparatus } from './vocal-frame';

export type APlace = 'labial' | 'coronal' | 'dorsal' | 'glottal';
export type AManner = 'plosive' | 'nasal' | 'fricative' | 'trill' | 'lateral';
export interface Cons { letter: string; place: APlace; manner: AManner; voicing: 'voiced' | 'voiceless' }
export interface Vow { letter: string; height: 'close' | 'mid' | 'open'; back: 'front' | 'central' | 'back' }
export interface Syl { spelled: string; c: Cons; v: Vow }

const C: (Cons & { needs: keyof VocalApparatus })[] = [
  { letter: 'p', place: 'labial', manner: 'plosive', voicing: 'voiceless', needs: 'lips' }, { letter: 'b', place: 'labial', manner: 'plosive', voicing: 'voiced', needs: 'lips' },
  { letter: 'm', place: 'labial', manner: 'nasal', voicing: 'voiced', needs: 'lips' }, { letter: 'f', place: 'labial', manner: 'fricative', voicing: 'voiceless', needs: 'lips' }, { letter: 'v', place: 'labial', manner: 'fricative', voicing: 'voiced', needs: 'lips' },
  { letter: 't', place: 'coronal', manner: 'plosive', voicing: 'voiceless', needs: 'tongueTip' }, { letter: 'd', place: 'coronal', manner: 'plosive', voicing: 'voiced', needs: 'tongueTip' },
  { letter: 'n', place: 'coronal', manner: 'nasal', voicing: 'voiced', needs: 'tongueTip' }, { letter: 's', place: 'coronal', manner: 'fricative', voicing: 'voiceless', needs: 'tongueTip' }, { letter: 'z', place: 'coronal', manner: 'fricative', voicing: 'voiced', needs: 'tongueTip' },
  { letter: 'r', place: 'coronal', manner: 'trill', voicing: 'voiced', needs: 'tongueTip' }, { letter: 'l', place: 'coronal', manner: 'lateral', voicing: 'voiced', needs: 'tongueTip' },
  { letter: 'k', place: 'dorsal', manner: 'plosive', voicing: 'voiceless', needs: 'tongueBody' }, { letter: 'g', place: 'dorsal', manner: 'plosive', voicing: 'voiced', needs: 'tongueBody' },
  { letter: 'x', place: 'dorsal', manner: 'fricative', voicing: 'voiceless', needs: 'tongueBody' }, { letter: 'q', place: 'dorsal', manner: 'fricative', voicing: 'voiced', needs: 'tongueBody' },
  { letter: 'h', place: 'glottal', manner: 'fricative', voicing: 'voiceless', needs: 'jaw' },
];
const V: (Vow & { needs: 'tip' | 'body' | 'jaw' })[] = [
  { letter: 'i', height: 'close', back: 'front', needs: 'tip' }, { letter: 'e', height: 'mid', back: 'front', needs: 'tip' }, { letter: 'ä', height: 'open', back: 'front', needs: 'tip' },
  { letter: 'y', height: 'close', back: 'central', needs: 'body' }, { letter: 'ë', height: 'mid', back: 'central', needs: 'body' }, { letter: 'a', height: 'open', back: 'central', needs: 'jaw' },
  { letter: 'u', height: 'close', back: 'back', needs: 'body' }, { letter: 'o', height: 'mid', back: 'back', needs: 'body' }, { letter: 'å', height: 'open', back: 'back', needs: 'body' },
];
const memo = new WeakMap<object, { c: Cons[]; v: Vow[]; syl: Syl[] }>();
function build(a: VocalApparatus) {
  const hit = memo.get(a); if (hit) return hit;
  if (!a.jaw) { const e = { c: [], v: [], syl: [] }; memo.set(a, e); return e; }
  const c: Cons[] = C.filter(x => a[x.needs] && (x.manner !== 'nasal' || a.softPalate)).map(({ needs: _n, ...r }) => r);
  const v: Vow[] = V.filter(x => x.needs === 'jaw' || (x.needs === 'tip' ? a.tongueTip : a.tongueBody)).map(({ needs: _n, ...r }) => r);
  const syl: Syl[] = c.flatMap(cc => v.map(vv => ({ spelled: cc.letter + vv.letter, c: cc, v: vv })));
  const e = { c, v, syl }; memo.set(a, e); return e;
}
export const consonantsOf = (a: VocalApparatus): Cons[] => build(a).c;
export const vowelsOf = (a: VocalApparatus): Vow[] => build(a).v;
/** Every consonant-vowel syllable this body can make. */
export const syllablesOf = (a: VocalApparatus): Syl[] => build(a).syl;
/** The segments (consonants and vowels) a set of syllables is made of. */
export function segmentsOf(a: VocalApparatus, units: string[]): { c: string[]; v: string[] } {
  const by = new Map(build(a).syl.map(s => [s.spelled, s] as const)), c = new Set<string>(), v = new Set<string>();
  for (const u of units) { const s = by.get(u); if (s) { c.add(s.c.letter); v.add(s.v.letter); } }
  return { c: [...c].sort(), v: [...v].sort() };
}
