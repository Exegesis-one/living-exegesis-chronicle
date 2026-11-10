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
// OTHER BODIES (sapient-body.ts) run the same rule through a different mouth and a different way
// of rearing, and it comes out differently. The rule itself, stated without the human body in it:
// the sound the young can make WHILE BEING FED attaches to whoever feeds them. That generalisation
// of Jakobson is this engine's own, not the literature's.
//  - suckled: the mouth is sealed, so only the nasal murmur is free -> a nasal nurse-word, to the
//    one who suckles (the case above).
//  - provisioned: food is brought and the young gape and call for it, as nestlings beg (Kilner &
//    Johnstone 1997) -> the widest-open syllable becomes the nurse-word, and because both parents
//    bring food it is said to BOTH: such a people has one word for either parent, and the
//    carer-word is left with no one to hold it.
//  - self-feeding: nobody feeds the young, so no nurse-word forms at all; the first word attaches
//    to the carer they follow (imprinting, Lorenz 1935).
// A mouth with no lips or no soft palate simply lacks those syllables, so its words are built
// from what is left.
//
// Every other frame syllable is left unassigned on purpose. This is the earliest layer of function
// only; the rest stays open until something in a resident's history causes it.
//
// Pure, read-time, nothing saved. Deliberately NOT wired into speech, kinship or belief-web.ts.
import type { AmnesiacState, CharacterCard } from './amnesiac';
import { hash } from './library';
import { kinOf } from './kinship';
import { communityPhonemes } from './phoneme-emergence';
import { HUMAN_BODY, type SapientBody } from './sapient-body';
import { frameSyllables, type FrameSyllable } from './vocal-frame';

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

/** A resident's earliest words and who they were first said to, for the body their world has. */
export function firstWords(s: AmnesiacState, c: CharacterCard, body: SapientBody = HUMAN_BODY): FirstWord[] {
  const inv = c.communityId ? communityPhonemes(s, c.communityId) : undefined;
  const syllables = frameSyllables(body.apparatus, inv?.consonants[0]?.voicing ?? 'voiced');
  const orals = syllables.filter(x => x.consonant.manner === 'plosive');
  // The syllable free during feeding: the nasal murmur at a sealed mouth, or the widest-open call
  // of a gaping one (the lip frame is the jaw opening and nothing else; failing that, the first
  // open-vowelled frame, failing that any). Self-feeding young have no feeding to attach a sound to.
  const feeding: FrameSyllable | undefined = body.rearing === 'suckled' ? syllables.find(x => x.consonant.manner === 'nasal')
    : body.rearing === 'provisioned' ? orals.find(x => x.consonant.place === 'labial') ?? orals.find(x => x.vowel.height === 'open') ?? orals[0]
    : undefined;
  const kin = kinOf(c);
  const parents = (kin.parents ?? []).map(id => s.characters.find(p => p.id === id)).filter((p): p is CharacterCard => !!p);
  const mother = parents.find(p => kinOf(p).sex === 'f'), father = parents.find(p => kinOf(p).sex === 'm');
  const motherThere = !!mother && presentThroughInfancy(mother, kin.bornYear), fatherThere = !!father && presentThroughInfancy(father, kin.bornYear);
  // The carer-word's frame is the lineage's convention among the oral frames the feeding sound
  // did not take: one draw per lineage, shared by all its children.
  const carerFrames = orals.filter(x => x !== feeding);
  const oral: FrameSyllable | undefined = carerFrames.length ? carerFrames[(hash(`${kin.lineage}:carer-frame`) >>> 0) % carerFrames.length] : undefined;
  const double = (x: FrameSyllable) => x.spelled + x.spelled;
  const none = parents.length ? undefined : 'no parent is recorded';
  const out: FirstWord[] = [];
  if (feeding && body.rearing === 'suckled') {
    const form = double(feeding);
    if (motherThere) out.push({ form, sense: 'nurse', bound: 'mother', referentId: mother!.id, why: 'their recorded mother lived through their first year' });
    else if (fatherThere) out.push({ form, sense: 'nurse', bound: 'father', referentId: father!.id, why: mother ? 'their recorded mother died before their first year ended; their father was the one there to feed them' : 'only a father is recorded' });
    else out.push({ form, sense: 'nurse', bound: 'unbound', why: none ?? 'neither recorded parent lived through their first year' });
  }
  if (feeding && body.rearing === 'provisioned') {
    const form = double(feeding);
    if (motherThere) out.push({ form, sense: 'nurse', bound: 'mother', referentId: mother!.id, why: 'their recorded mother lived through their first year and brought them food' });
    if (fatherThere) out.push({ form, sense: 'nurse', bound: 'father', referentId: father!.id, why: 'their recorded father lived through their first year and brought them food' });
    if (!motherThere && !fatherThere) out.push({ form, sense: 'nurse', bound: 'unbound', why: none ?? 'neither recorded parent lived through their first year' });
  }
  if (oral) {
    const form = double(oral);
    if (body.rearing === 'suckled') {
      // The carer-word goes to the parent the nurse-word did not take.
      if (motherThere && fatherThere) out.push({ form, sense: 'carer', bound: 'father', referentId: father!.id, why: 'their recorded father lived through their first year alongside their mother' });
      else out.push({ form, sense: 'carer', bound: 'unbound', why: none ?? 'no second parent lived through their first year' });
    } else if (body.rearing === 'provisioned') {
      out.push({ form, sense: 'carer', bound: 'unbound', why: none ?? 'both parents already answer to the feeding call, so this word has no one of its own yet' });
    } else {
      // Self-feeding: the first word goes to the carer they followed.
      if (motherThere) out.push({ form, sense: 'carer', bound: 'mother', referentId: mother!.id, why: 'their recorded mother lived through their first year and was the one they followed' });
      else if (fatherThere) out.push({ form, sense: 'carer', bound: 'father', referentId: father!.id, why: mother ? 'their recorded mother died before their first year ended; their father was the one they followed' : 'only a father is recorded' });
      else out.push({ form, sense: 'carer', bound: 'unbound', why: none ?? 'neither recorded parent lived through their first year' });
    }
  }
  return out;
}
