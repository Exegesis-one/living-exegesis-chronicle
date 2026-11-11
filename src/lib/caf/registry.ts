// The cultural atomic frameworks (CAFs): every domain of a people's life that breaks down into
// discrete units which recombine, are copied with modification, and leave a history that can be
// traced. This is the map the trial sheet (trial.ts) walks one domain at a time.
//
// Atoms are stated broadly on purpose. At the outset a CAF has to be wide enough for bodies and
// worlds unlike ours; it narrows only as a particular world's IAS and end-state points bear on it.
// `assumes` lists the Earth assumptions already found hiding in a CAF's atoms, so a trial can warn
// when a world breaks one. Add to it whenever a trial finds another.
//
// Institutions (religion, economy, courts, government, war) are NOT here: each is a bundle of
// several CAFs pressing on each other, not an atom of its own.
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
