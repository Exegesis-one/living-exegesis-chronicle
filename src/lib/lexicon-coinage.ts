// The one place a live book asks for a new word. It builds the people's repertoire from the world
// (IAS -> body -> phoneme lineage, cached because it is a pure function of the world seed) and coins
// the word with word-lineage.ts against the words this community already has. No word list is read.
import type { AmnesiacState } from './amnesiac';
import { worldSeedOf } from './community-text';
import { planetaryAffordanceOf } from './planetary-affordance';
import { carryingOf, type Channel } from './signal-channels';
import { positSapientBody, type PositedBody } from './sapient-body';
import { formDist, phonemeLineage, type Repertoire } from './phoneme-lineage';
import { channelUnits } from './signal-channels';
import { coinWord, type Lexeme, type LexiconContext } from './word-lineage';
import { parseComposedTrade } from './composed-trades';

export interface LexiconNodeLike { referent: string; phonemes: string[]; channel?: Channel | undefined; parent?: string | undefined }
interface People { body: PositedBody; base: Repertoire; dense: boolean }
const PEOPLE = new Map<string, People | null>();
function peopleOf(s: AmnesiacState): People | null {
  if (s.descent) return s.descent.body && s.descent.signals ? { body: s.descent.body, base: s.descent.signals.best, dense: s.descent.pav.fluidDensity !== 'thin-gaseous' } : null;
  const key = String(worldSeedOf(s)); const hit = PEOPLE.get(key); if (hit !== undefined) return hit;
  const pav = planetaryAffordanceOf(s), body = positSapientBody(key, carryingOf(pav));
  const made = body.channels.length ? { body, base: phonemeLineage(key, body, pav, body.channels).best, dense: pav.fluidDensity !== 'thin-gaseous' } : null;
  PEOPLE.set(key, made); return made;
}
/** What the world gave a referent, for relatedness: a composed trade carries its regime, tool and species; anything else only itself. */
export function featuresOfReferent(referent: string): string[] {
  const t = parseComposedTrade(referent);
  return t ? [`regime:${t.regime}`, `kit:${t.kit}`, `species:${t.building.split(' ')[0] ?? ''}`] : [`referent:${referent}`];
}
const asLexeme = (n: LexiconNodeLike): Lexeme => ({ referent: n.referent, features: featuresOfReferent(n.referent), form: { channel: n.channel ?? 'voice', units: n.phonemes }, parent: n.parent ?? '', trace: [], fitness: { score: 0, parts: {} }, why: '', homophone: false });

/** The word for `referent` in this world, given the words the community already has. Undefined only if no channel carries for this body here. */
export function coinForState(s: AmnesiacState, referent: string, frequency: number, existing: LexiconNodeLike[]): { phonemes: string[]; channel: Channel; parent: string } | undefined {
  const people = peopleOf(s); if (!people) return undefined;
  const ctx: LexiconContext = { worldSeed: worldSeedOf(s), body: people.body, channels: people.body.channels, dense: people.dense, base: people.base };
  const l = coinWord(ctx, { id: referent, features: featuresOfReferent(referent), frequency: Math.max(0, Math.min(1, frequency)) }, existing.map(asLexeme));
  return { phonemes: l.form.units, channel: l.form.channel, parent: l.parent };
}

/** A word handed on is mis-heard (or mis-seen, mis-felt): one unit becomes the unit nearest to it in
 *  what the body can make, the closest or the next closest by the draw `h`. This replaces the old
 *  vowel swap for words coined by word-lineage (whose units are syllables or gestures, not letters).
 *  A posit of this engine's, not a claim from the cited work. Undefined if the unit has no neighbour. */
export function driftUnits(s: AmnesiacState, channel: Channel, units: string[], h: number): string[] | undefined {
  const people = peopleOf(s); if (!people || !units.length) return undefined;
  const i = h % units.length, was = units[i]!;
  const near = channelUnits(people.body, channel).filter(u => u !== was)
    .map(u => ({ u, d: formDist(people.body, { channel, units: [was] }, { channel, units: [u] }) })).sort((a, b) => a.d - b.d || (a.u < b.u ? -1 : 1));
  const pick = near[Math.floor(h / units.length) % Math.min(2, near.length)]; if (!pick) return undefined;
  const out = [...units]; out[i] = pick.u; return out;
}
