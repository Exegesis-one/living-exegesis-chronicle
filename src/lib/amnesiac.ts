// Exegesis Amnesiac — pure, non-AI rules engine. Dice choose book/page/sentence; the player interprets.
import { getBook, getParagraph, hash, cite as citeOf, motifs, TOTAL_BOOKS } from './library';

export const AMNESIAC_SAVE_KEY = 'exegesis.amnesiac.v1';
export type Phase = 'development' | 'exploration' | 'resolution';
export const PHASES: Phase[] = ['development', 'exploration', 'resolution'];

export interface Roll { d6: number; d50: number; d9: number; bookId: number; raw: number; page: number; halvings: number }
export interface Reading { roll: Roll; index: number; text: string; cite: string }
export interface Citation { text: string; cite: string; note: string }
export interface SheetEntry { section: Section; field: string; value: string; points: number | null; citation: Citation; chapter: number }
export interface CharacterCard { id: string; entries: SheetEntry[] }
export interface PlaceEntry { id: string; name: string; kind: 'region' | 'building'; description: string; citation: Citation; x: number; y: number; chapter: number }
export interface DeckCard { id: string; kind: 'quest' | 'revelation'; title: string; text: string; citation: Citation; done: boolean; chapter: number }
export interface JournalEntry { chapter: number; phase: Phase; heading: string; text: string; citation: Citation | null }
export interface AmnesiacState {
  version: 1; chapter: number; phase: Phase; rolls: number;
  characters: CharacterCard[]; places: PlaceEntry[]; cards: DeckCard[]; journal: JournalEntry[];
  current: Reading | null;
}

export const SECTIONS = ['Basics', 'Combat', 'Skills', 'Injuries', 'Conditions', 'Inventory', 'Money'] as const;
export type Section = (typeof SECTIONS)[number];
export const FIELDS: Record<Section, string[]> = {
  Basics: ['Name', 'Race', 'Class', 'Alignment', 'Occupation', 'Portrait'],
  Combat: ['Armor Class', 'Attack Bonus', 'Damage', 'Hit Points', 'Initiative'],
  Skills: ['Acting', 'Adaptability', 'Animal Handling', 'Architecture', 'Artistic Talent', 'Attention to Detail', 'Charisma', 'Chess and Strategy', 'Climbing', 'Comedic Talent', 'Constitution', 'Cooking', 'Dancing', 'Deception', 'Diplomacy', 'Endurance', 'First Aid', 'Fishing', 'Forgery', 'Gambling', 'History', 'Intimidation', 'Investigation', 'Languages', 'Leadership', 'Lockpicking', 'Magic (Spells)', 'Mathematics', 'Medicine', 'Memory', 'Music', 'Navigation', 'Negotiation', 'Perception', 'Persuasion', 'Piloting', 'Prioritization', 'Psychological Understanding', 'Quickness', 'Riding', 'Safecracking', 'Seeing Long Distances', 'Sleight of Hand', 'Stamina', 'Stealth', 'Story Telling', 'Strength', 'Swimming', 'Tailoring', 'Teaching', 'Throwing', 'Time Management', 'Tolerance to Narcotics', 'Tracking', 'Willpower', 'Wisdom'],
  Injuries: ['Head', 'Face', 'Left arm', 'Right arm', 'Torso', 'Left leg', 'Right leg', 'Identifying marks'],
  Conditions: ['Insomnia', 'PTSD', 'Derealization', 'Anger Management Issues', 'Phobia', 'Social Anxiety', 'Sleep Apnea', 'Substance Use', 'Amnesia'],
  Inventory: ['Weapon', 'Armor', 'Tool', 'Relic', 'Provision'],
  Money: ['Coins'],
};
export const NUMERIC: Section[] = ['Skills'];

export const PHASE_GUIDE: Record<Phase, string[]> = {
  development: ['Roll for the setting — name the first place on the World Map.', 'Roll for the protagonist — begin in amnesia; each roll reveals one field.', 'Roll for allies or strangers and give them their first traits.'],
  exploration: ['Roll for an action — what happens next?', 'Draw Quest Cards for missions and Revelation Cards for twists.', 'Flip the Coin of Fate when an outcome is ambiguous.'],
  resolution: ['Record consequences: injuries, conditions, new skills.', 'Complete quests and unveil revelations.', 'Close the chapter when the story has turned.'],
};

/** The overflow rule: a page beyond the book's length is halved until it fits. */
export function resolvePage(raw: number, pages: number) {
  let page = raw, halvings = 0;
  while (page > pages) { page = Math.floor(page / 2); halvings++; }
  return { page: Math.max(1, page), halvings };
}

/** D6 picks one of the six books; D50 gives tens and D9 ones of the page (0–499). */
export function rollDice(r: () => number = Math.random): Roll {
  const d6 = 1 + Math.floor(r() * 6), d50 = Math.floor(r() * 50), d9 = Math.floor(r() * 10);
  const bookId = (d6 - 1) % TOTAL_BOOKS;
  const raw = d50 * 10 + d9;
  return { d6, d50, d9, bookId, raw, ...resolvePage(raw, getBook(bookId).pages) };
}

/** Sentences of a folio in reading order, with their paragraph/sentence addresses. */
export function folioSentences(bookId: number, page: number) {
  const book = getBook(bookId);
  return [1, 2, 3, 4].flatMap(paragraph => getParagraph(book, page, paragraph).map((text, j) => ({ text, cite: citeOf({ book, page, paragraph, sentence: j + 1 }) })));
}

/** Reads the first sentence on the page; `index` steps on to the next sentence. */
export function readAt(roll: Roll, index = 0): Reading {
  const book = getBook(roll.bookId);
  let page = roll.page, i = index, list = folioSentences(roll.bookId, page);
  while (i >= list.length && list.length) { i -= list.length; page = page >= book.pages ? 1 : page + 1; list = folioSentences(roll.bookId, page); }
  const s = list[i] ?? { text: '', cite: '' };
  return { roll, index, text: s.text, cite: s.cite };
}

export const flipCoin = (r: () => number = Math.random) => (r() < 0.5 ? 'Heads' : 'Tails');

// ——— Rule-based reading aids (never decide for the player; they only suggest) ———
const STOP = new Set('which their there these those would could should about other being every where after before while whose shall unto thereof hath doth thou thee from with into upon that this have were them they then than what when will your some such much more most only very even also like just over under again'.split(' '));
export function keywords(text: string, n = 4) {
  const words = text.toLowerCase().match(/[a-z’']{5,}/g) ?? [];
  return [...new Set(words.filter(w => !STOP.has(w)))].sort((a, b) => b.length - a.length).slice(0, n);
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** Fuse two words of the passage into a proper name, as "surturbrand" might name a coast. */
export function suggestName(text: string) {
  const proper = (text.match(/(?<!^|[.!?]\s)\b[A-Z][a-z]{3,}\b/g) ?? []).filter(w => !STOP.has(w.toLowerCase()));
  if (proper[0]) return proper[0];
  const [a = 'ash', b = 'mere'] = keywords(text, 2);
  return cap(a.slice(0, Math.ceil(a.length / 2)) + b.slice(-Math.ceil(b.length / 2))).replace(/[’']/g, '');
}
/** Points from −2 to +5, fixed by the sentence itself. */
export const suggestPoints = (text: string) => (hash(text) % 8) - 2;
export function suggestDamage(text: string) { const words = text.split(/\s+/).length; return `1d${[4, 6, 8, 10, 12][words % 5]} + ${motifs(text).length + 1}`; }
const LIGHT = /light|joy|love|hope|life|sun|rise|bless|sweet|peace|gold|fair|save|heaven/i, DARK = /dark|death|dead|grave|fear|sorrow|night|ruin|blood|fall|curse|black|grief|vanity|storm/i;
export function omen(text: string): 'favourable' | 'ill' | 'ambiguous' {
  const l = LIGHT.test(text), d = DARK.test(text);
  return l && !d ? 'favourable' : d && !l ? 'ill' : 'ambiguous';
}

// ——— State transitions ———
export const emptyAmnesiac = (): AmnesiacState => ({ version: 1, chapter: 1, phase: 'development', rolls: 0, characters: [], places: [], cards: [], journal: [], current: null });
const uid = (s: AmnesiacState, p: string) => `${p}${s.rolls}-${s.journal.length}`;
const citation = (s: AmnesiacState, note: string): Citation | null => (s.current ? { text: s.current.text, cite: s.current.cite, note } : null);

export const applyRoll = (s: AmnesiacState, roll: Roll): AmnesiacState => ({ ...s, rolls: s.rolls + 1, current: readAt(roll) });
export const readOn = (s: AmnesiacState): AmnesiacState => (s.current ? { ...s, current: readAt(s.current.roll, s.current.index + 1) } : s);

function journal(s: AmnesiacState, heading: string, text: string, c: Citation | null): AmnesiacState {
  return { ...s, journal: [...s.journal, { chapter: s.chapter, phase: s.phase, heading, text, citation: c }], current: null };
}
export function writeJournal(s: AmnesiacState, heading: string, text: string) { return journal(s, heading || 'Entry', text, citation(s, text)); }

export function chartPlace(s: AmnesiacState, name: string, kind: 'region' | 'building', description: string) {
  const c = citation(s, description); if (!c || !name.trim()) return s;
  const prev = s.places[s.places.length - 1], h = hash(name);
  const x = prev ? Math.min(92, Math.max(8, prev.x + ((h % 30) - 12))) : 15 + (h % 20), y = prev ? Math.min(90, Math.max(10, prev.y + (((h >> 5) % 30) - 15))) : 30 + ((h >> 3) % 40);
  const place: PlaceEntry = { id: uid(s, 'p'), name: name.trim(), kind, description, citation: c, x, y, chapter: s.chapter };
  return journal({ ...s, places: [...s.places, place] }, `Charted: ${place.name}`, description, c);
}

export function addCharacter(s: AmnesiacState): AmnesiacState { return { ...s, characters: [...s.characters, { id: `c${s.characters.length + 1}`, entries: [] }] }; }
export const characterName = (c: CharacterCard, i: number) => [...c.entries].reverse().find(e => e.field === 'Name')?.value || `Unknown figure ${i + 1}`;

export function inscribe(s: AmnesiacState, characterId: string, section: Section, field: string, value: string, points: number | null, note: string) {
  const c = citation(s, note), idx = s.characters.findIndex(x => x.id === characterId);
  if (!c || idx < 0 || !field.trim() || (!value.trim() && points === null)) return s;
  const entry: SheetEntry = { section, field: field.trim(), value: value.trim(), points: NUMERIC.includes(section) ? points : null, citation: c, chapter: s.chapter };
  const characters = s.characters.map(x => (x.id === characterId ? { ...x, entries: [...x.entries, entry] } : x));
  const who = characterName(characters[idx]!, idx);
  const shown = entry.points !== null ? `${entry.points >= 0 ? '+' : ''}${entry.points}` : entry.value;
  return journal({ ...s, characters }, `${who} — ${entry.field}: ${shown}`, note, c);
}

export function drawCard(s: AmnesiacState, kind: 'quest' | 'revelation', title: string, text: string) {
  const c = citation(s, text); if (!c || !title.trim()) return s;
  const card: DeckCard = { id: uid(s, kind[0]!), kind, title: title.trim(), text, citation: c, done: false, chapter: s.chapter };
  return journal({ ...s, cards: [...s.cards, card] }, `${kind === 'quest' ? 'Quest' : 'Revelation'}: ${card.title}`, text, c);
}
export const toggleCard = (s: AmnesiacState, id: string): AmnesiacState => ({ ...s, cards: s.cards.map(c => (c.id === id ? { ...c, done: !c.done } : c)) });

export function resolveAction(s: AmnesiacState, intent: string, outcome: string) {
  if (!s.current) return s;
  return journal(s, `Action: ${intent || 'the party acts'} — the omen is ${omen(s.current.text)}`, outcome, citation(s, outcome));
}
export const recordCoin = (s: AmnesiacState, face: string, question: string): AmnesiacState => ({ ...s, journal: [...s.journal, { chapter: s.chapter, phase: s.phase, heading: `Coin of Fate: ${face}`, text: question || 'An ambiguous outcome is decided.', citation: null }] });

export function advancePhase(s: AmnesiacState): AmnesiacState {
  const i = PHASES.indexOf(s.phase);
  if (i < 2) return { ...s, phase: PHASES[i + 1]!, current: null };
  return { ...s, chapter: s.chapter + 1, phase: 'development', current: null, journal: [...s.journal, { chapter: s.chapter, phase: 'resolution', heading: `Chapter ${s.chapter} closed`, text: 'The book is turned to a new chapter.', citation: null }] };
}

export function isAmnesiacSave(x: unknown): x is AmnesiacState {
  const s = x as AmnesiacState; return !!s && s.version === 1 && Array.isArray(s.journal) && Array.isArray(s.characters);
}
