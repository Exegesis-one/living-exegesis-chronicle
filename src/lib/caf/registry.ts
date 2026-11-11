// The cultural atomic frameworks (CAFs): every domain of a people's life that breaks down into
// discrete units which recombine, are copied with modification, and leave a history that can be
// traced. This is the map the trial sheet (trial.ts) walks one domain at a time.
//
// Atoms are stated broadly on purpose. At the outset a CAF has to be wide enough for bodies and
// worlds unlike ours; it narrows only as a particular world's IAS and end-state points bear on it.
// `assumes` lists the Earth assumptions already found hiding in a CAF's atoms, so a trial can warn
// when a world breaks one. Add to it whenever a trial finds another.
//
// Institutions (religion, economy, courts, government, war) are not in this list: each is a bundle
// of several CAFs pressing on each other. They are kept in GLOBS below, because although they arise
// FROM the CAFs they are not causally detached from them afterwards: once a religion or a market
// exists it changes the buildings, the food, who may pair, and in the end who survives to have young.
// A glob is therefore tracked by what it is made of AND by what it feeds back into.
export type CafId = 'genes' | 'phonesemes' | 'signs' | 'marks' | 'tools' | 'architecture' | 'clothing' | 'foodways'
  | 'kin-rules' | 'rites' | 'stories' | 'precedent' | 'rhythm' | 'count' | 'play' | 'routes';
/** How a CAF's units pass on. Genes go only parent to child; everything cultural also passes
 *  sideways; routes, marks and buildings are also inherited through the altered world itself. */
export type Inheritance = 'parent-to-child' | 'person-to-person' | 'through-the-world';
/** How much of the CAF the engine tracks as a lineage today. */
export type Tracked = 'lineage' | 'partial' | 'missing';

export interface Caf {
  id: CafId; label: string;
  /** First units, stated by function and never by Earth material. */
  atoms: readonly string[];
  inheritance: readonly Inheritance[];
  /** Earth assumptions known to hide in these atoms. */
  assumes: readonly string[];
  /** Where the engine holds this CAF today (files in src/lib). */
  engine: readonly string[];
  tracked: Tracked;
}

export const CAFS: readonly Caf[] = [
  { id: 'genes', label: 'Genes', atoms: ['heritable body trait'], inheritance: ['parent-to-child'], assumes: ['two sexes', 'one young at a birth', 'a human body'], engine: ['human-genetics.ts', 'species.ts', 'sapient-body.ts'], tracked: 'partial' },
  { id: 'phonesemes', label: 'Phonesemes', atoms: ['sound unit', 'sound bound to a meaning'], inheritance: ['parent-to-child', 'person-to-person'], assumes: ['a voice', 'a medium that carries sound'], engine: ['vocal-frame.ts', 'first-words.ts', 'phoneme-emergence.ts', 'proto-language.ts'], tracked: 'partial' },
  { id: 'signs', label: 'Signs', atoms: ['shape', 'place', 'movement', 'contact'], inheritance: ['parent-to-child', 'person-to-person'], assumes: ['hands', 'light to see by'], engine: ['signal-channels.ts'], tracked: 'partial' },
  { id: 'marks', label: 'Marks', atoms: ['stroke', 'tally', 'glyph'], inheritance: ['person-to-person', 'through-the-world'], assumes: ['a surface that keeps a mark', 'marks are seen'], engine: [], tracked: 'missing' },
  { id: 'tools', label: 'Tools', atoms: ['edge', 'point', 'haft', 'cord', 'container'], inheritance: ['person-to-person'], assumes: ['fire', 'hands'], engine: ['replicators.ts (technique, apparatus)', 'composed-trades.ts', 'apparatus-types.ts'], tracked: 'lineage' },
  { id: 'architecture', label: 'Architecture', atoms: ['support', 'span', 'enclosure', 'opening', 'hearth'], inheritance: ['person-to-person', 'through-the-world'], assumes: ['weight bears down', 'fire'], engine: ['replicators.ts (architecture)', 'architecture-styles.ts', 'strata.ts'], tracked: 'lineage' },
  { id: 'clothing', label: 'Clothing and adornment', atoms: ['wrap', 'fastening', 'layer', 'pigment', 'body alteration'], inheritance: ['person-to-person'], assumes: ['adornment is seen', 'cold to keep out'], engine: ['paper-doll.ts', 'world-doll.ts'], tracked: 'partial' },
  { id: 'foodways', label: 'Foodways', atoms: ['heat', 'ferment', 'preserve', 'tame'], inheritance: ['person-to-person'], assumes: ['fire', 'milk'], engine: ['niche.ts and mortality.ts (dairying only)'], tracked: 'partial' },
  { id: 'kin-rules', label: 'Kin rules', atoms: ['who counts as kin', 'who may pair', 'who inherits'], inheritance: ['parent-to-child', 'person-to-person'], assumes: ['two parents', 'one young at a birth', 'marriage'], engine: ['kinship.ts (fixed)'], tracked: 'partial' },
  { id: 'rites', label: 'Rites', atoms: ['occasion', 'participants', 'sequence'], inheritance: ['person-to-person'], assumes: ['a year with seasons'], engine: ['replicators.ts (ritual)', 'counterform.ts'], tracked: 'lineage' },
  { id: 'stories', label: 'Stories', atoms: ['agent', 'act', 'cause', 'outcome'], inheritance: ['person-to-person'], assumes: ['told aloud'], engine: ['etiology.ts', 'oral-atoms.ts', 'replicators.ts (etiology, doctrine)'], tracked: 'lineage' },
  { id: 'precedent', label: 'Precedent', atoms: ['case', 'scope', 'force'], inheritance: ['person-to-person'], assumes: [], engine: ['replicators.ts (precedent)', 'dispute.ts'], tracked: 'lineage' },
  { id: 'rhythm', label: 'Rhythm and song', atoms: ['beat', 'refrain', 'contour'], inheritance: ['person-to-person'], assumes: ['heard'], engine: ['oral-mnemonics.ts'], tracked: 'partial' },
  { id: 'count', label: 'Count and measure', atoms: ['unit', 'base', 'cycle'], inheritance: ['person-to-person'], assumes: ['a year with seasons', 'ten fingers'], engine: [], tracked: 'missing' },
  { id: 'play', label: 'Play', atoms: ['rule', 'piece', 'turn'], inheritance: ['person-to-person'], assumes: [], engine: ['pastime.ts (derived, no descent)'], tracked: 'partial' },
  { id: 'routes', label: 'Routes', atoms: ['segment', 'junction', 'crossing', 'waymark'], inheritance: ['person-to-person', 'through-the-world'], assumes: ['walked on the ground', 'seen'], engine: ['connected-geography.ts (redrawn, never saved)'], tracked: 'missing' },
];
export const cafOf = (id: CafId): Caf => CAFS.find(c => c.id === id)!;

/** Every CAF also has a worn-sequence layer: the order its units are habitually used in (the steps
 *  of making a tool, the acts of a rite, the grounds a person reaches for in an argument). A
 *  sequence counts as worn only if both hold; otherwise "pathway" would explain nothing. */
export const WORN_SEQUENCE_TEST: readonly string[] = ['repeated use makes the next use cheaper', 'the use leaves a trace someone else can follow'];

// ---------- Globs: what arises from several CAFs and then acts back on them ----------
export type GlobId = 'religion' | 'exchange' | 'law' | 'office' | 'war' | 'teaching' | 'healing' | 'calendar' | 'property' | 'contact-speech';
export interface Feedback { to: CafId; how: string }
export interface Glob {
  id: GlobId; label: string;
  /** The CAFs it is made of. A glob with fewer than two is a CAF, not a glob. */
  madeOf: readonly CafId[];
  /** What it changes once it exists. Never empty: a thing that changed nothing would not be worth
   *  tracking. A starting map of this engine's own, to be corrected by trials. */
  feedsBack: readonly Feedback[];
}
export const GLOBS: readonly Glob[] = [
  { id: 'religion', label: 'Religion', madeOf: ['rites', 'stories', 'architecture', 'rhythm', 'marks'], feedsBack: [
    { to: 'architecture', how: 'observance demands buildings no household needs' }, { to: 'foodways', how: 'what may and may not be eaten' },
    { to: 'kin-rules', how: 'who may pair, and when' }, { to: 'genes', how: 'through who pairs and what is eaten, who has young' }] },
  { id: 'exchange', label: 'Exchange', madeOf: ['tools', 'foodways', 'count', 'routes', 'precedent'], feedsBack: [
    { to: 'routes', how: 'a way that carries goods is kept open and others lapse' }, { to: 'count', how: 'trade forces agreed measures' },
    { to: 'tools', how: 'a household can make one thing only and trade for the rest' }, { to: 'phonesemes', how: 'words travel with goods' }] },
  { id: 'law', label: 'Law', madeOf: ['precedent', 'rites', 'marks', 'kin-rules'], feedsBack: [
    { to: 'precedent', how: 'a ruling becomes the case the next one answers to' }, { to: 'kin-rules', how: 'who inherits is settled and then enforced' },
    { to: 'marks', how: 'what is ruled has to be kept' }] },
  { id: 'office', label: 'Office and rule', madeOf: ['precedent', 'kin-rules', 'architecture', 'routes', 'clothing'], feedsBack: [
    { to: 'architecture', how: 'rule builds for itself' }, { to: 'routes', how: 'rule keeps the ways it needs' },
    { to: 'clothing', how: 'office is worn' }, { to: 'kin-rules', how: 'office is inherited or kept from being inherited' }] },
  { id: 'war', label: 'War', madeOf: ['tools', 'routes', 'kin-rules', 'stories', 'architecture'], feedsBack: [
    { to: 'genes', how: 'who survives to have young' }, { to: 'architecture', how: 'walls and refuges' },
    { to: 'tools', how: 'the edge and the point are pushed hardest here' }, { to: 'stories', how: 'the dead are told' }] },
  { id: 'teaching', label: 'Teaching', madeOf: ['stories', 'play', 'rites', 'phonesemes', 'signs'], feedsBack: [
    { to: 'stories', how: 'what is taught is copied more faithfully than what is overheard' }, { to: 'tools', how: 'a craft taught keeps its steps' },
    { to: 'play', how: 'the young are given things to practise on' }] },
  { id: 'healing', label: 'Healing', madeOf: ['foodways', 'rites', 'stories', 'tools'], feedsBack: [
    { to: 'genes', how: 'who lives through sickness and birth' }, { to: 'foodways', how: 'what is taken as a remedy becomes food or forbidden' },
    { to: 'rites', how: 'a cure that seemed to work is repeated' }] },
  { id: 'calendar', label: 'Calendar', madeOf: ['count', 'rites', 'marks'], feedsBack: [
    { to: 'rites', how: 'observances are fixed to counted days' }, { to: 'foodways', how: 'work is begun by the count, not by the weather' },
    { to: 'count', how: 'the cycle counted sets the base others are reckoned in' }] },
  { id: 'property', label: 'Property', madeOf: ['precedent', 'kin-rules', 'marks', 'architecture', 'routes'], feedsBack: [
    { to: 'architecture', how: 'boundaries are built' }, { to: 'marks', how: 'what is owned is marked' },
    { to: 'routes', how: 'a way across owned ground is granted or closed' }, { to: 'kin-rules', how: 'pairing follows what is to be inherited' }] },
  { id: 'contact-speech', label: 'Contact speech', madeOf: ['phonesemes', 'signs', 'routes'], feedsBack: [
    { to: 'phonesemes', how: 'a contrast one side cannot make is dropped by both' }, { to: 'signs', how: 'what cannot be said across is shown' },
    { to: 'kin-rules', how: 'those who can talk to each other can pair' }] },
];
export const globOf = (id: GlobId): Glob => GLOBS.find(g => g.id === id)!;
