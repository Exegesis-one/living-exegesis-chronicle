// The first rule of prelinguistic sound-building: the syllable begins as the jaw's own open-close
// cycle, before the lips and tongue move independently of it. This is MacNeilage's frame/content
// theory (1998), with the babbling evidence of Davis & MacNeilage (1995): while the jaw carries the
// cycle, the tongue stays where it rests, so closure and opening come paired --
//   lips closed        -> the jaw simply opens            (labial + open central vowel)
//   tongue tip forward -> it stays forward as the jaw opens (coronal + front vowel)
//   tongue body back   -> it stays back as the jaw opens    (dorsal + back vowel)
// and the soft palate being open or shut gives the first contrast of all, mouth against nose
// (Jakobson 1941; contested in its details, used here as a working theory, not in-world fact).
// Oller (1980): these syllables are first said repeated ("baba"), and only later varied.
//
// What this gives the engine is a FLOOR that belongs to the speakers' body rather than to the ground
// they stand on: any speaking humanoid has these frames, so no settlement's sounds can be thinner
// than this, and a daughter hearth carries them with it. Everything phoneme-emergence.ts licenses
// from surroundings then reads as later contrasts added on top of the floor, never as the whole
// inventory. Nothing here is meant to be the finished language: it is the earliest layer only, and
// later contrasts stay open until something in a settlement's history causes them.
//
// Pure, read-time, nothing saved. Deliberately NOT wired into phoneme-emergence.ts or naming:
// formalized and verified in isolation first, same discipline as planetary-affordance.ts.
import type { ConsonantManner } from './materials-science';
import type { Consonant, PhonemeInventory, Place, Voicing, Vowel } from './phoneme-emergence';
import { spellConsonant, spellVowel } from './phoneme-emergence';

/** The articulators a frame needs. The humanoid frame has all of them; a world whose bodies lack one
 *  loses exactly the frames that need it (the hook for a later, IAS-limited body -- not drawn here). */
export interface VocalApparatus { jaw: boolean; lips: boolean; tongueTip: boolean; tongueBody: boolean; softPalate: boolean }
export const HUMANOID: VocalApparatus = { jaw: true, lips: true, tongueTip: true, tongueBody: true, softPalate: true };

const FRAME_CITE = 'the jaw cycle of the speaking body';
/** The three pure frames. Vowels are placed in this engine's four-cell grid (close/open x
 *  front/back), which has no central cell: the open central vowel of the lip frame sits at open/back
 *  ("a"), the dorsal frame's back vowel at close/back ("u") so the two stay apart. */
const FRAMES: { place: Place; needs: keyof VocalApparatus; vowel: Pick<Vowel, 'height' | 'backness'>; nasal: boolean }[] = [
  { place: 'labial', needs: 'lips', vowel: { height: 'open', backness: 'back' }, nasal: true },
  { place: 'coronal', needs: 'tongueTip', vowel: { height: 'open', backness: 'front' }, nasal: true },
  // No nasal on the dorsal frame: a back-of-tongue nasal is a late sound, not a babbled one.
  { place: 'dorsal', needs: 'tongueBody', vowel: { height: 'close', backness: 'back' }, nasal: false },
];

export interface FrameSyllable { consonant: Consonant; vowel: Vowel; spelled: string }
/** Every syllable the body's own jaw cycle yields, each consonant bound to the one vowel its frame
 *  carries. Empty without a jaw: no cycle, no syllable. */
export function frameSyllables(body: VocalApparatus = HUMANOID, voicing: Voicing = 'voiced'): FrameSyllable[] {
  if (!body.jaw) return [];
  const out: FrameSyllable[] = [];
  for (const f of FRAMES) {
    if (!body[f.needs]) continue;
    const vowel: Vowel = { ...f.vowel, licensedBy: FRAME_CITE };
    const manners: ConsonantManner[] = f.nasal && body.softPalate ? ['plosive', 'nasal'] : ['plosive'];
    for (const manner of manners) {
      const consonant: Consonant = { place: f.place, manner, voicing, licensedBy: FRAME_CITE };
      out.push({ consonant, vowel, spelled: spellConsonant(consonant) + spellVowel(vowel) });
    }
  }
  return out;
}

/** The sounds of the floor, as an inventory fragment. */
export function frameBase(body: VocalApparatus = HUMANOID, voicing: Voicing = 'voiced'): Pick<PhonemeInventory, 'consonants' | 'vowels'> {
  const syllables = frameSyllables(body, voicing);
  const vowels: Vowel[] = [];
  for (const s of syllables) if (!vowels.some(v => v.height === s.vowel.height && v.backness === s.vowel.backness)) vowels.push(s.vowel);
  return { consonants: syllables.map(s => s.consonant), vowels };
}

/** A community's inventory with the body's floor under it. Whatever the community's own history
 *  licensed is kept exactly as it was (same sound, same licence); the floor only adds what was
 *  missing. The floor takes the community's own voicing so the two layers agree. */
export function withFrameBase(inv: PhonemeInventory, body: VocalApparatus = HUMANOID): PhonemeInventory {
  const floor = frameBase(body, inv.consonants[0]?.voicing ?? 'voiced');
  const consonants = [...inv.consonants, ...floor.consonants.filter(f => !inv.consonants.some(c => c.place === f.place && c.manner === f.manner))];
  const vowels = [...inv.vowels, ...floor.vowels.filter(f => !inv.vowels.some(v => v.height === f.height && v.backness === f.backness))];
  return { ...inv, consonants, vowels, tones: inv.tones.length ? inv.tones : ['level'] };
}

/** The oldest word-shapes a body can make: each frame syllable said twice (Oller's reduplicated
 *  babbling). Shapes only -- no meaning is attached here. */
export function reduplicatedForms(body: VocalApparatus = HUMANOID, voicing: Voicing = 'voiced'): string[] {
  return frameSyllables(body, voicing).map(s => s.spelled + s.spelled);
}
