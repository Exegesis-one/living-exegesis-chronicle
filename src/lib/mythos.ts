// Regional master myth + input-reflection grammar. Pure, deterministic, offline (no AI).
// The opening survey triangle's terrain predicts the region's geology; a mythic archetype drawn
// from world mythology explains it; each resident holds that myth in their own way, and replies
// are planned from evidence in dialogue.ts. This module supplies myth and normalization only.
import { hash } from './library';
import type { AmnesiacState, CharacterCard } from './amnesiac';
import type { Terrain } from './naming';
import { thinkerOf, type Thinker } from './philosophy';
import { lifeOf, moodOf } from './livelihood';

export type Geology = 'drowned' | 'raised' | 'rooted' | 'hollow' | 'fallen' | 'open';
const GEOLOGY: Record<Terrain, Geology> = { coast: 'drowned', island: 'drowned', lake: 'drowned', river: 'drowned', marsh: 'drowned', mountain: 'raised', forest: 'rooted', cave: 'hollow', ruin: 'fallen', tower: 'fallen', shrine: 'fallen', plain: 'open' };

interface Archetype { title: string; telling: string; claims: string[]; practice: string; sign: string }
/** A small comparative-mythology corpus: one archetype family per kind of land, from many cultures. */
const ARCHETYPES: Record<Geology, Archetype[]> = {
  drowned: [
    { title: 'The Drowned Hall', telling: 'Before {A} was shore, a hall of bells stood where the water is now; its keeper opened the sluice for love and the sea came in.', claims: ['the sea took the old town as a payment', 'the bells still ring under {A} on still nights', 'whoever forgets a debt invites the water back'], practice: 'nobody whistles on the shore after dark', sign: 'a bell heard in calm weather' },
    { title: 'The Flood That Chose', telling: 'The water rose over the whole land once, and only those living on the high ground near {B} were spared, because they had kept their word.', claims: ['the flood chose who lived', 'the water remembers every broken promise', 'the high ground is owed thanks'], practice: 'a cup of water is poured out before any oath', sign: 'water rising with no rain' },
  ],
  raised: [
    { title: 'The Sleeping Giant', telling: 'The heights at {A} are the bones of a giant who lay down to sleep when the world was soft; its breath is the wind off {B}.', claims: ['the hills are a body asleep', 'quarrying wakes the giant', 'the wind is the giant breathing'], practice: 'stone is taken only from fallen rock, never cut from the living hill', sign: 'the ground trembling at night' },
    { title: 'The Ladder of Stone', telling: 'The first people climbed from {C} up the heights to bargain with the sky, and the steps they cut are still there.', claims: ['the sky can be bargained with', 'the steps were cut by hands', 'whoever climbs highest speaks for the rest'], practice: 'the first harvest is carried uphill', sign: 'a cloud resting on the summit' },
  ],
  rooted: [
    { title: 'The Root of the World', telling: 'One tree near {A} holds the land together; its roots run under {B} and {C}, and every grove is one of its children.', claims: ['the woods are one living thing', 'cutting one tree wounds the whole', 'the oldest tree hears everything said beneath it'], practice: 'a cutter asks before felling and leaves a seed in the stump', sign: 'leaves falling in spring' },
    { title: 'The Green Bargain', telling: 'The forest at {A} let people in on one condition: they would take only what they could carry home before dusk.', claims: ['the forest made a bargain', 'greed is punished by being lost in the trees', 'dusk is the forest’s hour'], practice: 'nobody stays in the woods past dusk', sign: 'paths changing overnight' },
  ],
  hollow: [
    { title: 'The Descent', telling: 'Someone loved went down into the hollow under {A}; a living person followed and was forbidden to look back on the way up, and looked.', claims: ['the dead live below', 'looking back costs you what you love', 'some things should stay underground'], practice: 'nobody looks back when leaving a grave', sign: 'warm air from cold stone' },
  ],
  fallen: [
    { title: 'The Tower That Fell', telling: 'The people of {A} built higher than they should to see past {B}, and the tower fell, and their tongues came apart so they could not rebuild it.', claims: ['the ruins are a warning against pride', 'every dialect here comes from the fall', 'some heights are not ours'], practice: 'no house is built taller than the oldest one', sign: 'stones falling from old walls in still air' },
  ],
  open: [
    { title: 'The Earth-Diver', telling: 'There was only water, until a small creature dove to the bottom and came up with a pawful of mud, and that mud spread out to become the land from {A} to {C}.', claims: ['the land is borrowed from the deep', 'the smallest creature did the greatest work', 'what was raised can sink again'], practice: 'small animals are never killed for sport', sign: 'the ground soft where it was firm' },
    { title: 'The Ploughed Serpent', telling: 'A great serpent lay across the plain between {A} and {B}; the first farmer ploughed it under, and the furrows are its scales.', claims: ['the serpent is still under the fields', 'ploughing keeps it down', 'droughts are the serpent turning over'], practice: 'the first furrow of the year is cut straight', sign: 'cracks in the ground in a dry month' },
  ],
};

export interface RegionMyth { title: string; geology: Geology; telling: string; claims: string[]; practice: string; sign: string }
/** The master myth for the opening triangle; derived on demand so old saves gain it without migration. */
export function regionMyth(s: AmnesiacState): RegionMyth | null {
  const opening = s.places.filter(p => p.kind === 'region' && !p.founder).slice(0, 3);
  if (!opening.length) return null;
  const counts = new Map<Geology, number>();
  opening.forEach(p => { const g = GEOLOGY[p.terrain ?? 'plain']; counts.set(g, (counts.get(g) ?? 0) + 1); });
  const seed = hash(opening.map(p => p.name).join('|'));
  const geology = [...counts.entries()].sort((a, b) => b[1] - a[1] || (hash(a[0]) ^ seed) - (hash(b[0]) ^ seed))[0]![0];
  const pool = ARCHETYPES[geology]; const a = pool[seed % pool.length]!;
  const names = { A: opening[0]?.name ?? 'here', B: opening[1]?.name ?? opening[0]!.name, C: opening[2]?.name ?? opening[0]!.name };
  const fill = (t: string) => t.replace(/\{([ABC])\}/g, (_, k: 'A' | 'B' | 'C') => names[k]);
  return { title: a.title, geology, telling: fill(a.telling), claims: a.claims.map(fill), practice: a.practice, sign: a.sign };
}

export type Stance = 'literal' | 'figurative' | 'practical' | 'doubter' | 'devout';
const STANCE_BY_THINKER: Record<Thinker, Stance[]> = { socrates: ['doubter', 'figurative'], hume: ['doubter', 'practical'], kant: ['figurative', 'devout'], spinoza: ['figurative', 'practical'], james: ['practical', 'literal'], leibniz: ['devout', 'literal'] };
export interface Mindset { stance: Stance; claim: string; myth: RegionMyth }
/** How one resident holds the regional myth: their school, drive and town bend it. */
export function mindsetOf(s: AmnesiacState, c: CharacterCard): Mindset | null {
  const myth = regionMyth(s); if (!myth) return null;
  const pool = STANCE_BY_THINKER[thinkerOf(c)];
  let stance = pool[hash(c.id + myth.title) % pool.length]!;
  if (lifeOf(c).drive === 'reverence' && stance === 'doubter') stance = 'devout';
  if (moodOf(c).morale === 'distressed' && stance === 'devout') stance = 'literal';
  return { stance, claim: myth.claims[hash(c.id) % myth.claims.length]!, myth };
}

// ——— Input reflection ———
const FIX: Record<string, string> = { u: 'you', ur: 'your', r: 'are', y: 'why', wat: 'what', wut: 'what', tis: 'it is', dunno: "don't know", ya: 'you', cuz: 'because', bc: 'because', thx: 'thanks', pls: 'please', im: "i'm", dont: "don't", cant: "can't", wont: "won't", isnt: "isn't" };
const STOP = new Set('a an the and or but so to of in on at for with is are was were be been it it\'s this that these those i you me my your we our they them their he she his her what why how who when where do does did not no yes ok okay just really very can could would should will shall have has had about from then than there here oh well don\'t can\'t won\'t isn\'t i\'m please thanks'.split(' '));
export type Tone = 'hostile' | 'dismissive' | 'curious' | 'warm' | 'neutral';
export interface Reflection { words: string[]; focus: string | null; insult: string | null; tone: Tone; question: boolean; normalized: string }
/** Reads the player's words — typos and short forms included — for focus noun, tone and form. */
export function reflect(asked: string): Reflection {
  const normalized = asked.toLowerCase().replace(/[^a-z'\s?!]/g, ' ').split(/\s+/).filter(Boolean).map(w => FIX[w.replace(/[?!]/g, '')] ?? w).join(' ');
  const words = normalized.replace(/[?!]/g, '').split(' ').filter(w => w.length > 2 && !STOP.has(w));
  const INSULT = /\b(shut|stupid|dumb|idiot|liar|fool|hate|outdated|pathetic|worthless|nonsense|boring)\b/;
  const insult = normalized.match(INSULT)?.[1] ?? null;
  const tone: Tone = /\b(shut|stupid|dumb|idiot|liar|fool|hate|outdated|pathetic|worthless|nonsense|boring)\b/.test(normalized) ? 'hostile'
    : /^(ok|okay|oh|fine|sure|whatever|hm+|meh|right)\b/.test(normalized) && words.length < 2 ? 'dismissive'
    : /\b(kind|thank|thanks|good|beautiful|lovely|glad|friend|sorry)\b/.test(normalized) ? 'warm'
    : /\?|^(what|why|how|who|where|when|is|are|do|does|can|tell)\b/.test(normalized) ? 'curious' : 'neutral';
  const focus = words.filter(w => w !== insult).sort((a, b) => b.length - a.length)[0] ?? null;
  return { words, focus, insult, tone, question: /\?|^(what|why|how|who|where|when|is|are|do|does|can)\b/.test(normalized), normalized };
}

