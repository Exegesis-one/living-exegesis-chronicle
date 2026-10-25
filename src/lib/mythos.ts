// Regional master myth + input-reflection grammar. Pure, deterministic, offline (no AI).
// The opening survey triangle's terrain predicts the region's geology; a mythic archetype drawn
// from world mythology explains it; each resident holds that myth in their own way, and replies
// are planned from evidence in dialogue.ts. This module supplies myth and normalization only.
import { hash } from './library';
import type { AmnesiacState, CharacterCard } from './amnesiac';
import type { Terrain } from './naming';
import { thinkerOf, type Thinker } from './philosophy';
import { lifeOf, moodOf } from './livelihood';
import { inspectReading } from './recursive-reading';
import { textOf } from './community-text';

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


// ——— The epic cycle ———
// The regional myth grows into a cycle of cantos. Each settlement keeps its own recension: the same
// founder is praised or blamed depending on that town's fortunes, and real ledger events older than a
// few years enter as later songs, so the cycle keeps changing and never has one authorised version.
export interface Canto { title: string; verses: string[] }
export interface MythCycle { title: string; recension: string; cantos: Canto[] }
const ORDINAL = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth'];
const KIND_SONG: Partial<Record<string, string>> = { raid: 'The Song of the Taking', creed: 'The Song of the Hard Word', crime: 'The Song of the Night Hand', invention: 'The Song of the Cunning Craft', marriage: 'The Song of the Joined Houses', birth: 'The Song of the New Name', ruling: 'The Song of the Judgement', dispute: 'The Song of the Quarrel', custom: 'The Song of the Kept Way', repurpose: 'The Song of the Changed Hall' };
export function mythCycle(s: AmnesiacState, communityId?: string): MythCycle | null {
  const myth = regionMyth(s); if (!myth) return null;
  const g = s.world?.communities.find(x => x.id === communityId);
  const h = hash(`${myth.title}#${g?.id ?? 'region'}`);
  const folk = s.characters.filter(c => c.communityId && (!g || c.communityId === g.id));
  const founders = folk.filter(c => !c.kin?.parents?.length);
  const nameOf = (c?: CharacterCard) => c?.entries.find(e => e.field === 'Name')?.value.split(/\s+/).pop() ?? 'the First Walker';
  const hero = nameOf(founders[h % Math.max(1, founders.length)]), rival = nameOf(founders[(h >>> 3) % Math.max(1, founders.length)]);
  const bitter = (g?.resentment ?? 0) >= 4 || !!g?.creed;
  const epithet = bitter ? ['the Hoarder', 'the Fence-Builder', 'Who Ate First'][h % 3]! : ['the Open-Handed', 'the Far-Walker', 'Who Kept Faith'][h % 3]!;
  const place = s.places.filter(p => p.kind === 'region').map(p => p.name);
  const A = place[0] ?? 'the shore', B = place[1] ?? A, C = place[2] ?? A;
  const cantos: Canto[] = [
    { title: 'I · The Origin', verses: [myth.telling, `And this is why ${myth.claims[0]}.`] },
    { title: 'II · The Crossing', verses: [`${hero} ${epithet} led the first households from ${C} toward ${A}, ${bitter ? 'and took the best ground before the rest had crossed' : 'and would not eat until the last child was over'}.`, `On the crossing ${rival} ${['lost a brother to the water', 'found the spring that still runs', 'turned back once and was shamed for it'][(h >>> 5) % 3]}.`] },
    { title: 'III · The Broken Oath', verses: [`At ${B} the households swore that ${myth.claims[2] ?? myth.claims[0]}; ${bitter ? `${hero} was first to break it` : `${rival} broke it, and ${hero} forgave him`}.`, `Since then ${myth.practice}.`] },
  ];
  const ledger = (s.world?.events ?? []).filter(e => e.kind !== 'founding' && (!g || !e.settlementId || e.settlementId === g.id));
  const now = (s.world?.events ?? []).reduce((n, e) => Math.max(n, e.year), 0);
  const trial = ledger.find(e => /raid|crime|dispute|ruling/.test(e.kind));
  const fire = ledger.find(e => e.kind === 'invention');
  cantos.push({ title: 'IV · The Great Trial', verses: [trial ? `In the year ${trial.year}, ${trial.text.replace(/^./, x => x.toLowerCase())}; the elders say it was ${myth.sign} come again.` : `A hard year came, and ${myth.sign} was seen, and the households held together — or so this telling says.`] });
  cantos.push({ title: 'V · The First Fire', verses: [fire ? `${fire.text.replace(/\.?$/, '')}: the first craft that was not carried from ${C}.` : `The first hearth at ${A} was lit from a coal carried the whole crossing in a clay pot.`] });
  // Living additions: events old enough to have been retold become later songs.
  const old = ledger.filter(e => now - e.year >= 3 && KIND_SONG[e.kind]).filter((e, i, xs) => xs.findIndex(x => x.kind === e.kind) === i).slice(0, 6);
  old.forEach((e, i) => cantos.push({ title: `${['VI', 'VII', 'VIII', 'IX', 'X', 'XI'][i]} · ${KIND_SONG[e.kind]}`, verses: [`In the ${ORDINAL[Math.min(7, Math.floor((now - e.year) / 10))]} age of the telling, ${e.text.replace(/^./, x => x.toLowerCase())}.`, bitter ? 'The rich tell it one way; we tell it as it was.' : 'So the elders sing it, and the children add a line each winter.'] }));
  if (g) {
    const manuscript = textOf(g);
    const selected = manuscript.passages.map((p, i) => ({ p, i })).filter(({ p }) => p.sourceAddress && p.currentForm !== '[lost]');
    const chosen = selected[h % Math.max(1, selected.length)];
    const reading = chosen ? inspectReading(g, chosen.i, s.world?.ticks ?? 0) : null;
    if (reading?.finalOutput.mythicAccretions.length) cantos.push({ title: 'The Deepest Telling', verses: reading.finalOutput.mythicAccretions });
    const additions = manuscript.passages.filter(p => !p.sourceAddress).slice(-3);
    if (additions.length) cantos.push({ title: 'The Local Leaves', verses: additions.map(p => p.currentForm) });
  }
  return { title: `The Cycle of ${myth.title.replace(/^The /, '')}`, recension: g ? `${bitter ? 'The bitter' : 'The kindly'} recension of ${g.name}` : 'The common telling', cantos };
}
