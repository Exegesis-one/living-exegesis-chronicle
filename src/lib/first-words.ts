// The second rule of prelinguistic sound-building: how the body's first syllables (vocal-frame.ts)
// take on function. Jakobson, "Why 'Mama' and 'Papa'?" (1960), reading Murdock's 1959 survey of
// parental kin terms: across unrelated languages the word for the mother leans heavily on nasal
// consonants and the word for the father on oral stops. Jakobson's account is bodily -- a nursing
// infant's mouth is occupied, so the only sound it can make is a murmur through the nose; that
// murmur comes to anticipate feeding, and so attaches to whoever feeds. The oral, mouth-open forms
// attach to the next nearest carer. A working theory, never asserted as in-world fact.
//
// Here that rule binds a resident's two earliest words to their REAL kin, from recorded parent
// edges and recorded deaths only:
//  - the nurse-word (the reduplicated lip nasal, "mama") binds to whoever was there to feed them
//    through their first year: the mother if she lived, else the father, else no one;
//  - the carer-word (a reduplicated oral frame) binds to the other parent if they lived through it.
// A founder with no recorded parents still has both word-shapes -- the body makes them regardless --
// but they are bound to no one, an honest unknown rather than an invented family.
//
// Which oral frame serves as the carer-word (lip, tongue-tip or tongue-body) is convention, not
// biology, so it is drawn once per lineage and handed down it: a household says it one way, the
// next household another, and a daughter hearth takes its founders' way with it.
//
// Every other frame syllable is left unassigned on purpose. This is the earliest layer of function
// only; the rest stays open until something in a resident's history causes it.
//
// Pure, read-time, nothing saved. Deliberately NOT wired into speech, kinship or belief-web.ts.
import type { AmnesiacState, CharacterCard } from './amnesiac';
import { hash } from './library';
import { kinOf } from './kinship';
import { communityPhonemes } from './phoneme-emergence';
import { HUMANOID, frameSyllables, type FrameSyllable, type VocalApparatus } from './vocal-frame';

export type FirstSense = 'nurse' | 'carer';
export type BoundTo = 'mother' | 'father' | 'unbound';
export interface FirstWord {
  form: string; sense: FirstSense; bound: BoundTo;
  /** The real resident this word was first said to; absent when unbound. */
  referentId?: string;
  /** Why it is bound as it is -- always a recorded fact about this resident's kin, or its absence. */
  why: string;
}

/** A parent was there through the first year if they had not died before it ended. The chronicle's
 *  year y begins at tick (y - 1) * 12, so the first year of someone born in year y ends at y * 12.
 *  With no recorded birth year the timing cannot be checked and the recorded parent is taken as present. */
function presentThroughInfancy(parent: CharacterCard, bornYear: number | undefined): boolean {
  return parent.diedAt === undefined || bornYear === undefined || parent.diedAt >= bornYear * 12;
}

/** A resident's two earliest words and who they were first said to. */
export function firstWords(s: AmnesiacState, c: CharacterCard, body: VocalApparatus = HUMANOID): FirstWord[] {
  const inv = c.communityId ? communityPhonemes(s, c.communityId) : undefined;
  const syllables = frameSyllables(body, inv?.consonants[0]?.voicing ?? 'voiced');
  const nasal = syllables.find(x => x.consonant.manner === 'nasal');
  const orals = syllables.filter(x => x.consonant.manner === 'plosive');
  const kin = kinOf(c);
  const parents = (kin.parents ?? []).map(id => s.characters.find(p => p.id === id)).filter((p): p is CharacterCard => !!p);
  const mother = parents.find(p => kinOf(p).sex === 'f'), father = parents.find(p => kinOf(p).sex === 'm');
  const motherThere = !!mother && presentThroughInfancy(mother, kin.bornYear), fatherThere = !!father && presentThroughInfancy(father, kin.bornYear);
  // The carer-word's frame is the lineage's convention: one draw per lineage, shared by all its children.
  const oral: FrameSyllable | undefined = orals.length ? orals[(hash(`${kin.lineage}:carer-frame`) >>> 0) % orals.length] : undefined;
  const double = (x: FrameSyllable) => x.spelled + x.spelled;
  const out: FirstWord[] = [];
  if (nasal) {
    const form = double(nasal);
    if (motherThere) out.push({ form, sense: 'nurse', bound: 'mother', referentId: mother!.id, why: 'their recorded mother lived through their first year' });
    else if (fatherThere) out.push({ form, sense: 'nurse', bound: 'father', referentId: father!.id, why: mother ? 'their recorded mother died before their first year ended; their father was the one there to feed them' : 'only a father is recorded' });
    else out.push({ form, sense: 'nurse', bound: 'unbound', why: parents.length ? 'neither recorded parent lived through their first year' : 'no parent is recorded' });
  }
  if (oral) {
    const form = double(oral);
    // The carer-word goes to the parent the nurse-word did not take.
    const other = motherThere && fatherThere ? father! : undefined;
    if (other) out.push({ form, sense: 'carer', bound: 'father', referentId: other.id, why: 'their recorded father lived through their first year alongside their mother' });
    else out.push({ form, sense: 'carer', bound: 'unbound', why: parents.length ? 'no second parent lived through their first year' : 'no parent is recorded' });
  }
  return out;
}
