// Foundational memories and community myths — pure, deterministic, passage-grounded.
import { hash } from './library';

export interface FoundationalMemory { text: string; myth: string }

const ABSTRACT = new Set('which their there these those would could should about other being every where after before while whose shall thereof things nothing something himself herself themselves myself little great first never always again often still dead said made came unto thou thee thy upon like away'.split(' '));
/** A concrete-sounding noun from the passage, so each memory carries the reading's own matter. */
export function memoryNoun(text: string, seed = 0) {
  const words = [...new Set((text.toLowerCase().match(/[a-z]{4,}/g) ?? []).filter(w => !ABSTRACT.has(w) && !/(ly|ing|ed|ness|ous|ful|ive)$/.test(w)))];
  return words.length ? words[seed % words.length] ?? 'stone' : 'stone';
}

type Pair = [string, string];
const BUCKETS: [RegExp, Pair[]][] = [
  [/sea|tide|wave|water|shore|ship|boat|fish|net|river|rain|drown|deep/i, [
    ['the reeve who walked into the sea carrying a lantern', 'The Lantern Reeve still walks beneath the tide; boats ship their oars when the bay glows pale.'],
    ['the year no nets returned empty', 'In the Year of Full Nets the sea paid a debt; the fishers still wonder what it was owed.'],
    ['the spring tide that reached the doorsteps and took the {n}', 'Each spring the tide comes looking for the {n} it was promised.'],
    ['the boat that came back with no one aboard but a {n}', 'The Empty Boat returns in fog, and whoever finds the {n} must not keep it.'],
    ['the night the river ran backwards past the mill', 'When the river runs backwards, the dead are walking home.'],
  ]],
  [/death|dead|grave|tomb|bury|buried|corpse|ghost|perish|die/i, [
    ['the winter the graves were dug before anyone had died', 'The Ready Graves wait in the hill; to name who they are for is to call them.'],
    ['the funeral where the {n} was buried instead of the body', 'Somewhere a {n} lies in a coffin, keeping a place for someone who never left.'],
    ['the mourner no household would admit to knowing', 'The Unclaimed Mourner attends every burial and leaves before the last spade.'],
    ['the summer the bell rang for a neighbour still at supper', 'The Early Bell rings once for each life it is sure of.'],
  ]],
  [/god|pray|holy|heaven|angel|faith|sacred|soul|church|altar|lamb/i, [
    ['the lamp that burned a whole winter without oil', 'The Unfed Lamp burns for the household that keeps its oldest promise.'],
    ['the stranger who blessed the {n} and refused bread', 'The Refusing Guest still walks the roads; feed the {n} if you will not feed him.'],
    ['the night every door in the hamlet opened by itself', 'On the Night of Open Doors, nothing may be locked, and no one may ask who entered.'],
    ['the vow sworn on a {n} that no one can now find', 'The Lost Vow binds every household until the {n} is found again.'],
  ]],
  [/king|queen|lord|crown|throne|rule|power|command|master|law|war|sword|battle/i, [
    ['the year the keeper of the storehouse refused to give up the key', 'The Iron Key still turns in no lock, and whoever finds it must rule for a year.'],
    ['the soldier who arrived to collect a {n} and left with nothing', 'The Collector will return for the {n}; it is kept hidden in a different house each season.'],
    ['the judgement given by a child because no elder would speak', 'The Child Judge still settles what elders will not; disputes are aired before children first.'],
    ['the boundary stone moved one field in a single night', 'The Walking Stone moves toward the household that has lied.'],
  ]],
  [/remember|forget|memory|name|book|letter|word|write|read|story|old|ancient|past/i, [
    ['the letter that arrived addressed to no one living', 'The Unaddressed Letter is copied anew each generation, and no one may open the original.'],
    ['the season the old names were forgotten all at once', 'In the Forgetting, names were lost; the true ones are said to wait under the {n}.'],
    ['the copyist who wrote the same line for seven days', 'The Seventh Line is the one that will be true; no scribe has yet dared to read it.'],
    ['the traveller who knew every neighbour by name and was known by none', 'The Knowing Stranger will return when the last true name is forgotten.'],
  ]],
  [/fire|flame|burn|ash|smoke|light|sun|lamp|star|night|dark|shadow/i, [
    ['the night the {n} burned and no one could say who lit it', 'The Unlit Fire smoulders under the {n}; no hearth is laid there.'],
    ['the summer the stars went out one by one over the ridge', 'When a star goes dark over the ridge, a household must give up a light.'],
    ['the shadow that crossed the fields at noon with no cloud above', 'The Noon Shadow crosses the fields still; to stand in it is to lose a year.'],
  ]],
];
const LAND: Pair[] = [
  ['the winter when the dunes swallowed the eastern road', 'The Eastern Road still runs beneath the dunes, and those who dig for it never return the same.'],
  ['the year the {n} split down the middle in calm weather', 'The Split {N} marks where the land was cut in two to keep a quarrel apart.'],
  ['the morning the wells tasted of iron', 'When the wells taste of iron, the hill is remembering a wound.'],
  ['the field that grew nothing but a single {n}', 'The Lone {N} will grow again in the field of whoever is about to be forgiven.'],
  ['the frost that cracked the bell in the tower', 'The Cracked Bell rings only for those who have broken their word.'],
];

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// Personal grammar: a private moment built from independent slots (who, when, what, a sensory
// detail). Shared myths come from the bucket pairs; the individual memory is one's own.
const WHO = ['my mother', 'my father', 'my grandmother', 'an older brother', 'a sister who later left', 'the miller’s boy', 'a neighbour’s widow', 'a drover passing through', 'the woman who mended nets', 'my uncle', 'a child I never saw again', 'the old reeve', 'a stranger in a grey coat', 'my first friend', 'the smith’s daughter', 'a pedlar with one boot'];
const WHEN = ['the first frost I remember', 'a wet harvest', 'the spring I turned {age}', 'a night of high wind', 'the summer of the long drought', 'a market morning', 'the week of the fever', 'a feast day', 'the hour before dawn', 'the autumn the geese came early', 'a still noon', 'the winter my teeth came loose'];
const ACT = ['taught me to {verb} the {n}', 'hid the {n} under the floor and told no one but me', 'struck me for losing the {n}', 'wept over a {n} and would not say why', 'carried me across the ford on their back', 'showed me where the {n} was buried', 'gave away our only {n} to a beggar', 'swore me to secrecy about the {n}', 'left a {n} on the doorstep and was gone by morning', 'sang the same three lines over the {n} until dark', 'traded a {n} for a sack of meal', 'broke the {n} in anger and mended it in shame', 'let me hold the {n} for the first time', 'pointed out a {animal} and named it for me'];
const SENSE = ['I still smell the smoke of it', 'my hands remember the cold', 'nobody else recalls it the same way', 'I have never told it right', 'the light was the colour of rust', 'a dog barked the whole time', 'it is the first thing I knew for certain', 'I dream of it some winters', 'I was too small to understand', 'I understood it only years later'];
const VERB = ['mend', 'carry', 'sharpen', 'hide', 'count', 'bury', 'read', 'tie', 'weigh', 'tend'];
const ANIMAL = ['hare', 'heron', 'adder', 'fox', 'owl', 'stag', 'otter', 'kestrel', 'badger', 'lark'];
const at = <T,>(xs: readonly T[], n: number) => xs[(n >>> 0) % xs.length]!;

/** A private formative moment: same inputs, same memory; different person, different memory. */
export function personalMemory(text: string, salt: string, age = 7): string {
  const h = hash(`${salt}#own#${text.slice(0, 80)}`);
  const n = memoryNoun(text, h >>> 4);
  const act = at(ACT, h >>> 2).replace('{n}', n).replace('{verb}', at(VERB, h >>> 9)).replace('{animal}', at(ANIMAL, h >>> 11));
  return `${at(WHEN, h >>> 6).replace('{age}', String(age))}, when ${at(WHO, h)} ${act} — ${at(SENSE, h >>> 13)}`;
}

/** One formative event per reading: the passage chooses the bucket and supplies a noun; `salt`
 *  (a person's id or lineage) individuates it so siblings and neighbours rarely share one. */
export function foundationalMemory(text: string, seed = 0, salt = ''): FoundationalMemory {
  const h = hash(`${text}#memory#${seed}#${salt}`);
  const bucket = BUCKETS.filter(([re]) => re.test(text)).map(([, pairs]) => pairs);
  const pool = bucket.length ? bucket[h % bucket.length] ?? LAND : LAND;
  const pair = pool[(h >>> 3) % pool.length] ?? LAND[0]!;
  const n = memoryNoun(text, h >>> 5);
  const fill = (s: string) => s.replaceAll('{n}', n).replaceAll('{N}', cap(n));
  const own = salt ? personalMemory(text, salt, 5 + (h >>> 7) % 8) : fill(pair[0]);
  return { text: cap(own), myth: fill(pair[1]) };
}

/** A memory becomes communal once three residents carry it. */
export const MYTH_THRESHOLD = 3;
export const MAX_HEARD_MEMORIES = 4;
export function hearMemory(heard: readonly string[] = [], memory: string) {
  return heard.includes(memory) ? [...heard] : [...heard, memory].slice(-MAX_HEARD_MEMORIES);
}
