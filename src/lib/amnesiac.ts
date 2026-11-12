// Exegesis Amnesiac — pure, non-AI rules engine. Dice choose book/page/sentence; the player interprets.
import { starterKit } from './starter-kit';
import { foundingSettlementName, growSettlementNames, type SettlementNaming } from './settlement-naming';
import { runTransmissionTick, ensureAtomicFoundations } from './atomic-culture';
import { repairCharacterNames, uniquePersonName, rawName } from './unique-names';
import { growTransmission } from './transmission';
import { growCounterforms, stageOf } from './counterform';
import { growApparatusPulse, integrateApparatus, growApparatusEpoch } from './civilization-metabolism';
import type { ApparatusInstallation, CivilizationMetabolism } from './apparatus-types';
import type { ResidentCulture, WorldKnowledgeGraph } from './replicators';
import { runCrystallizationPass } from './pass2-generation-tick';
import { growAttentionalLearning, trainResidents, type ResidentAttention } from './attentional-learning';
import { growCivic, type CivicState } from './civic-learning';
import type { MasterMyth } from './master-myth';
import type { FigureSlot } from './portrait';
import { createCommunityText, growCommunityTexts, worldSeedOf, type CommunityText } from './community-text';
import { characterReading, generationText, readingForCitation, retainReading, type RecursiveReading } from './recursive-reading';
import type { RebirthFragment } from './rebirth';
import { frontierPosition, landscapeFeatures, nearbyPosition, nextInfill, surveyBorder, withinSurvey, type InfillSite } from './atlas';
import { evolvedLife } from './living-natural-history';
import { growSuccession, surveyCell } from './ecology';
import { getBook, getParagraph, hash, rng, cite as citeOf, motifs, TOTAL_BOOKS, drawPassage, uniqueId } from './library';
import { personName, placeName, functionalName, roleFor, skillName, terrainOf, wager, type Terrain } from './naming';
import type { ItemCard } from './inventory';
import { worldEvents, type WorldEvent } from './events';
import { growResidentItems } from './resident-items';
import { growKinship, kinAge, kinOf, type Kin } from './kinship';
import { figureFor, FIGURE_OPTIONS } from './portrait';
import { incidentsOf } from './upbringing';
import { biographyOf } from './biography';
import { growAsymmetry, type Creed } from './asymmetry';
import { growEvolution, type Technology } from './evolution';
import type { Culture } from './culture';
import { capacitiesOf, describeCapacities, chooseNiche, nicheContext, nicheOf, type Capacities } from './niche';
import { addMotifs, ATLAS_QUESTION_STEPS, MAX_RESIDENT_QUESTIONS, makeQuestion, nearestSocialTarget, retainQuestion, type MotifVector, type ResidentQuestion, type SocialTarget } from './social';
import { growSocratic, type TaughtSkill } from './instruction';
import { growLivelihoods, type Belief, type Livelihood } from './livelihood';
import { foundationalMemory, hearMemory, MYTH_THRESHOLD } from './memory';
import { askOwnQuestion, FRONTIER_TRADES, grievance, settleAmongNeighbours, type Recollection, type Ruling } from './dispute';
import { composedTradeCitation } from './composed-trades';
import { buildEvolutionaryWorld } from './evolutionary-world';
import { growResidentDescent } from './resident-descent';

export const AMNESIAC_SAVE_KEY = 'exegesis.amnesiac.v1';
export type Phase = 'development' | 'exploration' | 'resolution';
export const PHASES: Phase[] = ['development', 'exploration', 'resolution'];

export interface Roll { d6: number; d50: number; d9: number; bookId: number; raw: number; page: number; halvings: number }
export interface Reading { roll: Roll; index: number; text: string; cite: string }
export interface Citation { text: string; cite: string; note: string }
export interface SheetEntry { section: Section; field: string; value: string; points: number | null; citation: Citation; chapter: number }
/** A formative event carried by one person; `heard` holds memories other residents have told them. */
export interface CharacterMemory { text: string; myth: string; citation: Citation }
export interface CharacterCard { descent?: import('./descent-types').ResidentDescent; oralReceipts?: import('./oral-atoms').OralReceipt[]; originalName?: string; id: string; /** Tick a non-born resident arrived; legacy saves fall back to the `resident-T` id. */ arrivalTick?: number; entries: SheetEntry[]; cultural?: ResidentCulture; attentional?: ResidentAttention; reading?: RecursiveReading; rebirthFragments?: RebirthFragment[]; diedAt?: number; /** Ground truth for an environment-caused death (vitality.ts); never shown to the world as-is -- see mortality.ts's deathDetermination. */ deathCause?: { kind: 'age' | 'hunger' | 'hazard' | 'violence'; tick: number; perpetratorId?: string }; rebornAs?: string; previousLifeId?: string; wounds?: number; guarding?: boolean; figure?: Partial<Record<FigureSlot, number>>; communityId?: string; motifVector?: MotifVector; questions?: ResidentQuestion[]; memory?: CharacterMemory; heard?: string[]; bonds?: Record<string, number>; recollections?: Recollection[]; /** Memories that mattered, kept after they leave the vivid list (bounded). */ lasting?: Recollection[]; life?: Livelihood; kin?: Kin; /** Inherited at birth from both parents plus childhood; founders derive theirs. */ capacities?: Partial<Capacities>; /** Recruited to walk with the player. */ companion?: boolean; /** Skills taught by Socratic questioning (player or neighbours). */ taught?: TaughtSkill[]; /** How this person has learned to talk with the player, apart from village habit. */ playerLearning?: import('./conversation-learning').ConversationLearning; /** Posit ids the protagonist has woven into their own world-model. */ woven?: string[]; /** Born residents' genome; founders derive one on demand. */ genome?: import('./human-genetics').HumanGenome }
export interface CommunityMyth { text: string; memory: string; citation: Citation; tick: number }
export interface Community { naming?: SettlementNaming; apparatuses?: ApparatusInstallation[]; metabolism?: CivilizationMetabolism; atomic?: import('./atomic-culture').CommunityAtomicState; id: string; name: string; siteId: string; foundedTick?: number; lastTextTick?: number; text?: CommunityText; residents: string[]; customs: { text: string; citation: Citation; atomic?: import('./superstition').AtomicCustom }[]; visits: number; myths?: CommunityMyth[]; disputes?: string[]; rulings?: Ruling[]; beliefs?: Belief[]; resentment?: number; creed?: Creed; culture?: Culture; techs?: Technology[] }
export interface SettlementBuilding { id: string; communityId: string; builderId: string; name: string; kind: 'shelter' | 'workshop' | 'hall' | 'outbuilding'; description: string; citation: Citation; x: number; y: number; progress: number; startedTick: number; completedTick?: number; chapter: number; use?: string; parentId?: string; state?: 'neglected' | 'ruined' | 'salvaged'; since?: number; formerUse?: string; salvagedFrom?: { donorId: string; donorName: string; material: string }; epochs?: import('./strata').BuildingEpoch[] }
export interface LivingAtlas { knowledge?: WorldKnowledgeGraph; ticks: number; infill: InfillSite[]; communities: Community[]; activeMs?: number; buildings?: SettlementBuilding[]; events?: WorldEvent[]; masterMyth?: MasterMyth; civic?: CivicState }
export const ATLAS_GROWTH_MS = 5_000;
export const ATLAS_RESIDENT_STEPS = 3;
export const ATLAS_BUILDING_STEPS = 3;
/** Each land holds about this many buildings before pioneers breach the border. */
export const LAND_BUILDING_CAP = 80;
export const FRONTIER_STEPS = 6;
export const landCapacity = (s: AmnesiacState) => LAND_BUILDING_CAP * (1 + s.places.filter(p => p.founder).length);
/** A gambled attribute: the player picks the stake, the coin picks the sign. */
export interface Gamble { name: string; stake: number; face: 'Heads' | 'Tails' }
export interface Attribute extends Gamble { value: number; chapter: number }

export interface PlaceEntry { id: string; name: string; kind: 'region' | 'building'; description: string; citation: Citation; x: number; y: number; chapter: number; terrain?: Terrain; attributes?: Attribute[]; adjoining?: string | undefined; founder?: string }
export interface DeckCard { id: string; kind: 'quest' | 'revelation'; title: string; text: string; citation: Citation; done: boolean; chapter: number }
/** `tick` marks world events written by the living atlas; the Chronicle dates them by it. */
export interface JournalEntry { chapter: number; phase: Phase; heading: string; text: string; citation: Citation | null; tick?: number }
export interface AmnesiacState {
  /** Forward accumulated genesis; absent on legacy books, never synthesized during loading. */
  descent?: import('./descent-types').DescentWorld;
  /** Scholar testimony and leads, never objective ledger evidence. */
  residentNotebook?: import('./resident-attention').ResidentNotebook;
  worldSeed?: number; playerCommunityId?: string;
  version: 1; chapter: number; phase: Phase; rolls: number;
  characters: CharacterCard[]; places: PlaceEntry[]; cards: DeckCard[]; journal: JournalEntry[];
  current: Reading | null;
  conflict?: { heading: string; draft: string; citation: Citation; chapter: number; phase: Phase; details: string[] };
  world?: LivingAtlas;
  items?: ItemCard[];
  /** Spoken episodes, separate from the objective World Event Ledger. */
  conversationArchive?: import('./conversation-archive').ConversationRecord[];
  /** True until the generated protagonist is accepted or renamed and inscribed. */
  awakening?: boolean;
  /** The Scholar's attending development (optional; old saves start fresh). */
  attending?: import('./attending').ResidentAttendingDevelopment;
  /** What the Scholar actually read, not objective history or a cache of community claims. */
  compendiumReadings?: import('./compendium').CompendiumObservation[];
  /** Reversible Scholar interpretations; never ledger events or edits to residents' convictions. */
  scholarJudgments?: import('./cultural-apparatus').ScholarJudgment[];
}

export const SECTIONS = ['Basics', 'Combat', 'Skills', 'Injuries', 'Conditions', 'Inventory', 'Money'] as const;
export type Section = (typeof SECTIONS)[number];
/** Skills have no preset list: any skill exists only once it is earned through a reading. */
export const FIELDS: Record<Section, string[]> = {
  Basics: ['Name', 'Race', 'Class', 'Alignment', 'Occupation', 'Portrait'],
  Combat: ['Armor Class', 'Attack Bonus', 'Damage', 'Hit Points', 'Initiative'],
  Skills: [],
  Injuries: ['Head', 'Face', 'Left arm', 'Right arm', 'Torso', 'Left leg', 'Right leg', 'Identifying marks'],
  Conditions: ['Insomnia', 'PTSD', 'Derealization', 'Anger Management Issues', 'Phobia', 'Social Anxiety', 'Sleep Apnea', 'Substance Use', 'Amnesia'],
  Inventory: ['Weapon', 'Armor', 'Tool', 'Relic', 'Provision'],
  Money: ['Coins'],
};
export const NUMERIC: Section[] = ['Skills'];

/** Saved phase keys stay stable; players see the hermeneutic cycle. */
export const PHASE_LABEL: Record<Phase, string> = { development: 'Read', exploration: 'Interpret', resolution: 'Record' };
export const PHASE_GUIDE: Record<Phase, string[]> = {
  development: ['Roll the dice and read the first full sentence.', 'Read on when the sentence is not yet enough.', 'Notice who and where the passage is about.'],
  exploration: ['Interpret the passage as a place, a person, an item, an action or a matter of debate.', 'Draw Quest and Revelation cards for missions and twists.', 'Flip the Coin of Fate when meaning is ambiguous.'],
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
const titleCase = (s: string) => s.split(/\s+/).map(cap).join(' ');
const PERSON = /captain|king|queen|man|woman|lady|lord|maid|priest|monk|knight|soldier|sailor|stranger|father|mother|son|daughter|child|friend|servant|master|witch|poet|doctor|thief|warrior|prince|princess|god|goddess|elder|widow|traveller|traveler|hunter|fisherman|merchant|scholar|prophet|giant|ghost|spirit|beggar|youth|brother|sister|wife|husband/i;
const PLACE = /coast|shore|sea|city|town|village|forest|wood|mountain|hill|valley|river|lake|island|tower|castle|house|hall|temple|church|garden|field|road|cave|plain|marsh|desert|harbour|harbor|port|gate|bridge|grave|tomb|ruin|land|kingdom|street|chamber|court|well|mill|wrack|shrine|abyss|deep/i;
const WEAK = new Set('which their there these those other every great little first last same thing things time times part manner kind sort whole'.split(' '));
/** Most meaningful descriptive phrase: a determiner-led adjective+noun group, preferring role or place words. */
export function descriptor(text: string, target: SuggestTarget = 'journal') {
  const want = target === 'character' ? PERSON : target === 'place' ? PLACE : null;
  const groups = [...text.matchAll(/\b(?:the|a|an|his|her|their|this|that|our|my)\s+((?:[A-Za-z’'-]+\s+){0,2}[A-Za-z’'-]{3,})/gi)]
    .map(m => (m[1] ?? '').trim().split(/\s+/).filter(w => !STOP.has(w.toLowerCase()) && !WEAK.has(w.toLowerCase())))
    .filter(ws => ws.length && /^[a-z’'-]+$/i.test(ws.join('')));
  const score = (ws: string[]) => (want && want.test(ws[ws.length - 1] ?? '') ? 10 : 0) + (want && ws.some(w => want.test(w)) ? 4 : 0) + ws.length * 2 + ws.join('').length / 10 + (ws.some(w => /^[A-Z]/.test(w)) ? 2 : 0);
  const best = [...groups].sort((x, y) => score(y) - score(x))[0];
  if (best && (!want || score(best) >= 10 || target === 'journal')) return `The ${titleCase(best.slice(-3).join(' ').replace(/[’']s$/i, ''))}`;
  const proper = (text.match(/(?<!^|[.!?]\s)\b[A-Z][a-z]{3,}\b/g) ?? []).filter(w => !STOP.has(w.toLowerCase()));
  if (proper[0]) return proper[0];
  if (best) return `The ${titleCase(best.slice(-2).join(' '))}`;
  const kw = keywords(text, 2);
  return kw.length ? `The ${titleCase(kw.join(' '))}` : 'The Nameless';
}
export function suggestName(text: string) {
  const proper = (text.match(/(?<!^|[.!?]\s)\b[A-Z][a-z]{3,}\b/g) ?? []).filter(w => !STOP.has(w.toLowerCase()));
  if (proper[0]) return proper[0];
  return descriptor(text, 'character');
}
/** Modest starting drafts: −1 through +2, always editable by the player. */
export const suggestPoints = (text: string) => (hash(text) % 4) - 1;
export function suggestDamage(text: string) { return hash(text) % 2 ? '1d6' : '1d4'; }
export const STARTING_COMBAT: Readonly<Record<string, string>> = {
  'Armor Class': '10', 'Attack Bonus': '0', Damage: '1d4', 'Hit Points': '10', Initiative: '0',
};
/** Baselines are rules, not discoveries: only actual inscriptions carry citations. Skills list only those earned. */
export function characterStats(c: CharacterCard, section: 'Combat' | 'Skills') {
  const fields = section === 'Skills' ? [...new Set(c.entries.filter(e => e.section === 'Skills').map(e => e.field))] : FIELDS[section];
  return fields.map(field => {
    const entry = [...c.entries].reverse().find(e => e.section === section && e.field === field);
    return { field, value: entry ? (entry.points === null ? entry.value : `${entry.points >= 0 ? '+' : ''}${entry.points}`) : STARTING_COMBAT[field] ?? '0', entry };
  });
}
function combatDraft(text: string, field: string) {
  const h = hash(text + field);
  if (field === 'Damage') return suggestDamage(text);
  if (field === 'Armor Class' || field === 'Hit Points') return String(10 + h % 3);
  return String(h % 2);
}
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

/** A new book opens with three cited places already charted and the protagonist's reading on the desk. */
/** Active ticks of history (40 years) simulated before the protagonist wakes, so the opening land is lived in. */
export const PREHISTORY_TICKS = 480;
export function beginAmnesiac(r: () => number = Math.random, prehistory = PREHISTORY_TICKS): AmnesiacState {
  const steps = beginSteps(r, prehistory);
  for (;;) { const n = steps.next(); if (n.done) return n.value; }
}
/** The same world start as `beginAmnesiac`, yielding progress (0–1) so a loading screen can breathe. */
export function* beginSteps(r: () => number = Math.random, prehistory = PREHISTORY_TICKS, evolutionary = false, descentSeed?: number): Generator<{ stage: 'books' | 'history'; progress: number; state: AmnesiacState }, AmnesiacState> {
  let s = emptyAmnesiac();
  for (let i = 0; i < 3; i++) {
    s = applyRoll(s, rollDice(r));
    const text = s.current?.text ?? '';
    const sg = suggestEntry(text, 'place', { kind: 'region', placeIndex: i });
    s = chartPlace(s, sg.title || `Survey ${i + 1}`, 'region', sg.note);
  }
  if (evolutionary) {
    s = { ...s, worldSeed: descentSeed ?? worldSeedOf(s) };
    s = { ...s, descent: buildEvolutionaryWorld(s) };
  }
  yield { stage: 'books', progress: 1, state: s };
  for (let i = 0; i < prehistory; i++) { s = growLivingAtlas(s); if (i % 8 === 7) yield { stage: 'history', progress: (i + 1) / prehistory, state: s }; }
  return finishBegin(s, r);
}
function finishBegin(s: AmnesiacState, r: () => number): AmnesiacState {
  if (s.world) {
    const baseline = worldEvents(s.places.slice(0, 3).map(p => p.id).join('|'), Math.floor(s.world.ticks / 12) + 1, s.world.infill.map(p => p.terrain ?? ''));
    const recorded = s.world.events ?? [];
    s = { ...s, world: { ...s.world, events: [...baseline, ...recorded.filter(e => !baseline.some(b => b.id === e.id))].sort((a, b) => a.year - b.year) } };
  }
  s = trainResidents(s);
  // Enter as a person who already lived here: birth, parents and possessions stay truthful.
  const eligible = s.characters.filter(c => c.diedAt === undefined && c.capacities && c.kin?.features && kinAge(c, s) >= 18 && c.kin.parents?.length === 2 && c.kin.parents.every(id => s.characters.some(p => p.id === id)));
  const chosen = eligible[hash(`${worldSeedOf(s)}#awakening`) % Math.max(1, eligible.length)];
  const rolled = applyRoll(s, rollDice(r));
  const woke = chosen ? rolled : addCharacter(rolled); const hero = chosen ?? woke.characters.at(-1);
  if (!hero) return woke;
  const home = woke.world?.communities.find(g => g.id === hero.communityId) ?? woke.world?.communities[0];
  const recursive = home && woke.current ? readingForCitation(woke, home, woke.current.cite) : undefined;
  const { communityId: _home, ...player } = hero;
  return { ...woke, worldSeed: worldSeedOf(woke), ...(home ? { playerCommunityId: home.id } : {}), ...(woke.world ? { world: { ...woke.world, communities: woke.world.communities.map(g => ({ ...g, residents: g.residents.filter(id => id !== hero.id) })) } } : {}), characters: [{ ...player, questions: [], capacities: capacitiesOf(hero), figure: figureFor(hero), ...(recursive ? { reading: recursive } : {}) }, ...woke.characters.filter(c => c.id !== hero.id)], awakening: true };
}
/** The protagonist's editable first draft: name sketch plus a formative memory from the same passage. */
export function awakeningDraft(text: string, variant = 0, state?: AmnesiacState) {
  const hero = state?.characters[0];
  if (state && hero) {
    const home = state.world?.communities.find(g => g.id === state.playerCommunityId);
    const local = { ...hero, ...(home ? { communityId: home.id } : {}) };
    const incidents = incidentsOf(state, local);
    const lived = [...incidents.map(incident => `At ${incident.age}, I ${incident.text}.`), ...biographyOf(state, local).archive.filter(e => e.kind === 'apprenticeship').map(e => e.text.replace(/^Learned/, 'I learned'))];
    const parents = (hero.kin?.parents ?? []).map(id => state.characters.find(c => c.id === id)).filter((c): c is CharacterCard => !!c);
    const salt = `${state.worldSeed ?? worldSeedOf(state)}#${hero.id}#${variant}`;
    const found = foundationalMemory(text, variant, salt);
    const memory = lived[variant % Math.max(1, lived.length)] ?? found.text;
    const dialectIndex = Math.max(0, state.world?.infill.findIndex(p => p.id === home?.siteId) ?? 0);
    const given = personName(`${text} ${salt}`, variant, kinOf(hero).sex === 'f', dialectIndex).name.split(' ')[0];
    const name = variant ? `${given} ${kinOf(hero).lineage}` : characterName(hero, 0);
    const fig = figureFor(hero);
    const body = (['body', 'face', 'hair', 'eyes', 'nose'] as const).map(slot => `${FIGURE_OPTIONS[slot][fig[slot]]?.name.toLowerCase().replace(' · ', ', ')} ${slot}`).join('; ');
    return { name, memory, note: `${name}: ${body}. ${describeCapacities(hero)}.${parents.length ? ` Child of ${parents.map(c => characterName(c, 0)).join(' and ')} of the ${kinOf(hero).lineage} line.` : ''}${home ? ` Raised at ${home.name}.` : ''} Remembers: “${memory}”` };
  }
  const sg = suggestEntry(text, 'character', { field: 'Name' }, variant);
  return { name: sg.title, note: sg.note, memory: foundationalMemory(text, variant).text };
}
export function awaken(s: AmnesiacState, name: string, note: string, memory: string): AmnesiacState {
  const reading = s.current, hero = s.characters[0];
  if (!reading || !hero || !name.trim()) return s;
  const next = inscribe(s, hero.id, 'Basics', 'Name', name, null, note);
  const c: Citation = { text: reading.text, cite: reading.cite, note: memory };
  const found = foundationalMemory(generationText(characterReading(s, hero), ''), 0, `${s.worldSeed ?? worldSeedOf(s)}#${hero.id}`);
  const has = (next.items ?? []).some(i => i.owner.kind === 'character' && i.owner.id === hero.id);
  const kit = has ? [] : starterKit(hero.id, reading, memory.trim() || found.text, next.chapter);
  return { ...next, awakening: false, items: [...(next.items ?? []), ...kit], characters: next.characters.map(x => x.id === hero.id ? { ...x, memory: { text: memory.trim() || found.text, myth: found.myth, citation: c } } : x) };
}

function journal(s: AmnesiacState, heading: string, text: string, c: Citation | null): AmnesiacState {
  return { ...s, journal: [...s.journal, { chapter: s.chapter, phase: s.phase, heading, text, citation: c }], current: null };
}
export function writeJournal(s: AmnesiacState, heading: string, text: string) { return journal(s, heading || 'Entry', text, citation(s, text)); }

const signed = (n: number) => `${n >= 0 ? '+' : ''}${n}`;
const gambleLine = (g: Gamble, v: number) => `Gambled on ${g.name}: stake ${Math.abs(v)}, coin ${g.face} → ${signed(v)}.`;

export function chartPlace(s: AmnesiacState, name: string, kind: 'region' | 'building', description: string, gamble?: Gamble) {
  const c = citation(s, description); if (!c || !name.trim()) return s;
  const prev = s.places[s.places.length - 1];
  const { x, y } = nearbyPosition(s.places, name);
  const terrain: Terrain = kind === 'building' ? 'tower' : terrainOf(description || name);
  const attributes: Attribute[] = gamble?.name.trim() ? [{ ...gamble, name: gamble.name.trim(), value: wager(gamble.stake, gamble.face), chapter: s.chapter }] : [];
  const place: PlaceEntry = { id: uid(s, 'p'), name: name.trim(), kind, description, citation: c, x, y, chapter: s.chapter, terrain, attributes, ...(prev ? { adjoining: prev.id } : {}) };
  const extra = attributes[0] ? `\n\n${gambleLine(attributes[0], attributes[0].value)}` : '';
  return journal({ ...s, places: [...s.places, place] }, `Charted: ${place.name}`, description + extra, c);
}

export function addCharacter(s: AmnesiacState): AmnesiacState { return { ...s, characters: [...s.characters, { id: `c${s.characters.length + 1}`, entries: [] }] }; }
export const characterName = (c: CharacterCard, i: number) => [...c.entries].reverse().find(e => e.field === 'Name')?.value?.replace(/^[^\p{L}]+/u, '') || `Unknown figure ${i + 1}`;

/** Inscribes one field; an optional gamble adds a coin-signed skill entry carrying the same citation. */
export function inscribe(s: AmnesiacState, characterId: string, section: Section, field: string, value: string, points: number | null, note: string, gamble?: Gamble) {
  const c = citation(s, note), idx = s.characters.findIndex(x => x.id === characterId);
  if (!c || idx < 0 || !field.trim() || (!value.trim() && points === null)) return s;
  const entry: SheetEntry = { section, field: field.trim(), value: value.trim(), points: NUMERIC.includes(section) ? points : null, citation: c, chapter: s.chapter };
  const added = [entry];
  let extra = '';
  if (gamble?.name.trim()) {
    const v = wager(gamble.stake, gamble.face);
    extra = `\n\n${gambleLine(gamble, v)}`;
    added.push({ section: 'Skills', field: gamble.name.trim(), value: '', points: v, citation: { ...c, note: gambleLine(gamble, v) }, chapter: s.chapter });
  }
  const characters = s.characters.map(x => (x.id === characterId ? { ...x, entries: [...x.entries, ...added] } : x));
  const character = characters[idx];
  if (!character) return s;
  const who = characterName(character, idx);
  const shown = entry.points !== null ? signed(entry.points) : entry.value;
  return journal({ ...s, characters }, `${who} — ${entry.field}: ${shown}`, note + extra, c);
}

export function drawCard(s: AmnesiacState, kind: 'quest' | 'revelation', title: string, text: string) {
  const c = citation(s, text); if (!c || !title.trim()) return s;
  const card: DeckCard = { id: uid(s, kind === 'quest' ? 'q' : 'r'), kind, title: title.trim(), text, citation: c, done: false, chapter: s.chapter };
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
  if (i < 2) return { ...s, phase: PHASES[i + 1] ?? 'resolution', current: null };
  return { ...s, chapter: s.chapter + 1, phase: 'development', current: null, journal: [...s.journal, { chapter: s.chapter, phase: 'resolution', heading: `Chapter ${s.chapter} closed`, text: 'The book is turned to a new chapter.', citation: null }] };
}

export function isAmnesiacSave(x: unknown): x is AmnesiacState {
  const s = x as AmnesiacState; return !!s && s.version === 1 && Array.isArray(s.journal) && Array.isArray(s.characters);
}

/** Only caller-supplied active play time advances growth; no wall-clock or closed-game catchup. */
export function advanceLivingAtlas(s: AmnesiacState, elapsedMs: number): AmnesiacState {
  if (!Number.isFinite(elapsedMs) || elapsedMs <= 0 || surveyBorder(s.places).length < 3) return s;
  const total = (s.world?.activeMs ?? 0) + elapsedMs;
  let next = s;
  for (let i = 0; i < Math.floor(total/ATLAS_GROWTH_MS); i++) next = growLivingAtlas(next);
  return { ...next, world: { ...(next.world ?? { ticks: 0, infill: [], communities: [] }), activeMs: total%ATLAS_GROWTH_MS } };
}

/** A deterministic population step, independent of inscriptions and preserving the active reading. */
export function growLivingAtlas(s: AmnesiacState): AmnesiacState {
  // Established material operations precede social intake and new invention.
  let next = growApparatusPulse(growEcology(growAtlasPopulation(s)));
  next = growAsymmetry(growResidentItems(growKinship(growLivelihoods(growResidentQuestions(next)))));
  next = growAttentionalLearning(growSocratic(growCivic(growCommunityTexts(growEvolution(next)))));
  next = growTransmission(runTransmissionTick(repairCharacterNames(next)));
  next = integrateApparatus(next);
  next = growApparatusEpoch(next);
  next = growCounterforms(next);
  return growResidentDescent(runCrystallizationPass(growSettlementNames(next)));
}

/** Ecological succession: untended ground grows scrub then woodland; ground near buildings and homes is kept cut back. */
function growEcology(s: AmnesiacState): AmnesiacState {
  const world = s.world;
  if (!world?.infill.length) return s;
  const homes = world.communities.map(c => world.infill.find(i => i.id === c.siteId)).filter((i): i is InfillSite => !!i);
  const infill = growSuccession(world.infill, world.buildings ?? [], homes);
  return infill === world.infill ? s : { ...s, world: { ...world, infill } };
}

/** A fully zoomed-in click on blank ground surveys that cell deterministically and inscribes what is found. */
export function surveyCellAt(s: AmnesiacState, x: number, y: number): AmnesiacState {
  const world = s.world ?? { ticks: 0, infill: [], communities: [] };
  const border = surveyBorder(s.places);
  const point = { x: Math.round(x * 2) / 2, y: Math.round(y * 2) / 2 };
  if (!withinSurvey(point, border)) return s;
  const known = [...s.places, ...world.infill, ...(world.buildings ?? [])];
  const cell = surveyCell(point.x, point.y, [...s.places, ...world.infill], known);
  if (!cell) return s;
  const life = evolvedLife(s, { ...point, terrain: cell.terrain });
  cell.flora = [...life.trees, ...life.plants].map(l => `${l.name} — ${l.note} (${l.cite})`);
  cell.fauna = life.animals.map(l => `${l.name} — ${l.note} (${l.cite})`);
  const lead = life.trees[0] ?? life.plants[0];
  if (lead) cell.name = `${lead.name} Acre`;
  cell.description = [...life.trees, ...life.plants].map(l => `${l.name} — ${l.note}`).join(' ');
  const nearest = [...s.places].sort((a, b) => Math.hypot(a.x - point.x, a.y - point.y) - Math.hypot(b.x - point.x, b.y - point.y)).slice(0, 3);
  const site: InfillSite = {
    id: `infill-${world.infill.length}`, ...point, name: cell.name, terrain: cell.terrain, description: cell.description,
    anchors: nearest.map(p => p.id), rule: 'field survey', flora: cell.flora, stage: cell.stage, ...(cell.fauna[0] ? { fauna: cell.fauna[0] } : {}),
  };
  return { ...s,
    world: { ...world, infill: [...world.infill, site] },
    journal: [...s.journal, { chapter: s.chapter, phase: s.phase, heading: `Surveyed: ${cell.name}`, text: `${cell.description}\n\n${cell.fauna.join('. ')}.`, citation: null, tick: world.ticks }] };
}

/**
 * Lewisian individuation: a hearth may send out a daughter only when it has
 * Slot 1, a living married pair (both partners alive and resident), and
 * Slot 2, a counterform that has outlived its non-elder reason-keepers.
 */
export function canIndividuate(s: AmnesiacState, communityId?: string): boolean {
  const communities = (s.world?.communities ?? []).filter(g => !communityId || g.id === communityId);
  return communities.some(g => {
    const living = (id: string) => s.characters.find(c => c.id === id && c.diedAt === undefined && g.residents.includes(c.id));
    const slot1 = g.residents.some(id => { const c = living(id), spouse = c && kinOf(c).spouseId; return !!spouse && !!living(spouse); });
    if (!slot1) return false;
    return (s.world?.knowledge?.nodes ?? []).some(n => n.domain === 'counterform' && n.communityId === g.id && n.extinctAt === undefined && (() => { const st = stageOf(s, n); return st === 'tradition' || st === 'rite'; })());
  });
}

function growAtlasPopulation(s: AmnesiacState): AmnesiacState {
  const regions = s.places;
  if (surveyBorder(regions).length < 3) return s;
  const old = s.world ?? { ticks: 0, infill: [], communities: [] };
  const world: LivingAtlas = { ...old, ticks: old.ticks + 1, infill: [...old.infill], communities: [...old.communities] };
  const detail = nextInfill(regions, world.infill);
  if (detail) world.infill.push(detail);
  const constructed = growSettlementBuildings({ ...s, world });
  if ((constructed.world?.buildings?.length ?? 0) >= landCapacity(constructed) && world.ticks % FRONTIER_STEPS === 0) {
    const pioneered = foundFrontier(constructed);
    if (pioneered !== constructed) return pioneered;
  }
  if (world.ticks % ATLAS_RESIDENT_STEPS !== 0 || !world.infill.length) return constructed;
  let community = world.communities.find(c => c.residents.length < 3);
  // A daughter hearth needs an individuated parent; until then newcomers join the smallest existing hearth.
  if (!community && world.communities.length && !canIndividuate(constructed)) community = [...world.communities].sort((a, b) => a.residents.length - b.residents.length || a.id.localeCompare(b.id))[0];
  if (!community) {
    const site = world.infill.find(p => !world.communities.some(c => c.siteId === p.id));
    if (!site) return constructed;
    const communityId = `community-${world.communities.length}`;
    community = { id: communityId, ...foundingSettlementName({ ...constructed, world }, site, communityId), siteId: site.id, foundedTick: world.ticks, text: createCommunityText(communityId), residents: [], customs: [], visits: 0 };
    world.communities.push(community);
  }
  const random = rng(hash(`${regions.map(p => p.id).join('|')}#resident#${world.ticks}`));
  const reading = readAt(rollDice(random));
  // Names follow the map's dialect continuum: a settlement's people sound like its ground.
  const dialectIndex = Math.max(0, world.infill.findIndex(p => p.id === community.siteId));
  const recursive = readingForCitation({ ...constructed, world }, community, reading.cite);
  const localReading = generationText(recursive, reading.text);
  const id = `resident-${world.ticks}`;
  const variant = hash(`${worldSeedOf(s)}:${id}:${reading.cite}`) >>> 0;
  const draft = suggestEntry(localReading, 'character', { field: 'Name', dialectIndex }, variant % 100000);
  const suggestion = { ...draft, title: uniquePersonName(draft.title, id, localReading, s.characters.map(rawName), dialectIndex) };
  const c: Citation = { text: reading.text, cite: reading.cite, note: (suggestion.note.split(/\n\s*Name:/i)[0] ?? suggestion.note).replace(/\s\S+ works as an? [^.]+\./, '') };
  // The resident's trade comes from the settlement's tiers, so the sketch's own trade guess is dropped.
  // Trades widen as the whole survey builds and fills; existing residents keep theirs.
  const population = world.communities.reduce((n, g) => n + g.residents.length, 0);
  const tradeSeed = hash(`${reading.cite}#trade#${world.ticks}`);
  // Newcomers weigh the ground, their own capacities and how crowded each trade already is.
  const probe: CharacterCard = { id, ...(recursive ? { reading: recursive } : {}), entries: [{ section: 'Basics', field: 'Name', value: '', points: null, citation: c, chapter: s.chapter }], memory: { ...foundationalMemory(localReading, 0, id), citation: c } };
  // Founders read the ground too: even the first settler weighs terrain, capacities and crowding.
  const occupation = chooseNiche(capacitiesOf(probe), nicheContext({ ...constructed, world: { ...world, buildings: constructed.world?.buildings ?? [] } }, community), tradeSeed, reading.text).trade;
  const remembered = foundationalMemory(localReading, 0, id);
  const character: CharacterCard = { id, arrivalTick: world.ticks, communityId: community.id, ...(recursive ? { reading: recursive } : {}), questions: [], heard: [], memory: { ...remembered, citation: { ...c, note: remembered.text } }, entries: [
    { section: 'Basics', field: 'Name', value: suggestion.title, points: null, citation: c, chapter: s.chapter },
    { section: 'Basics', field: 'Occupation', value: occupation, points: null, citation: composedTradeCitation(occupation, `${suggestion.title} earns a living as a ${occupation.toLowerCase()}.`) ?? { ...c, note: `${suggestion.title} earns a living as a ${occupation.toLowerCase()}.` }, chapter: s.chapter },
  ] };
  const theme = motifs(reading.text)[0] ?? 'memory';
  character.motifVector = addMotifs(addMotifs({}, motifs(reading.text)), [theme]);
  const updated: Community = { ...retainReading(community, recursive), residents: [...community.residents,id] };
  const custom = updated.customs[0]?.text ?? 'Founding practices are being read from the local ground.';
  world.communities = world.communities.map(c => c.id === updated.id ? updated : c);
  return ensureAtomicFoundations({ ...constructed, world: { ...world, buildings: constructed.world?.buildings ?? [] }, characters: [...s.characters,character], journal: [...constructed.journal,{ chapter: s.chapter, phase: s.phase, heading: `A neighbour at ${updated.name}`, text: `${c.note}\n\n${occupation}. ${custom}`, citation: c, tick: world.ticks }] });
}

/** A full land sends out its most restless resident, who charts new ground beyond the survey border. */
export function foundFrontier(s: AmnesiacState): AmnesiacState {
  const world = s.world;
  if (!world) return s;
  const occ = (c: CharacterCard) => c.entries.find(e => e.field === 'Occupation')?.value.toLowerCase() ?? '';
  const residents = s.characters.filter(c => world.communities.some(g => g.residents.includes(c.id)));
  const appetite = (c: CharacterCard) => grievance(c) * 2 + (FRONTIER_TRADES.includes(occ(c)) ? 2 : 0) + (world.buildings?.some(b => b.builderId === c.id) ? 0 : 1);
  const pioneer = [...residents].sort((a, b) => appetite(b) - appetite(a) || a.id.localeCompare(b.id))[0];
  const home = world.communities.find(g => g.residents.includes(pioneer?.id ?? ''));
  if (!pioneer || !home || !canIndividuate(s, home.id)) return s;
  const seed = hash(`${s.places.map(p => p.id).join('|')}#frontier#${world.ticks}`);
  const pos = frontierPosition(s.places, seed);
  if (!pos) return s;
  const reading = readAt(rollDice(rng(seed)));
  const sg = suggestEntry(reading.text, 'place', { kind: 'region', placeIndex: s.places.length });
  const anchor = [...s.places].sort((a, b) => Math.hypot(a.x - pos.x, a.y - pos.y) - Math.hypot(b.x - pos.x, b.y - pos.y))[0];
  const description = sg.note || 'Open ground beyond the old survey.';
  const citation: Citation = { text: reading.text, cite: reading.cite, note: description };
  const place: PlaceEntry = { id: `p-frontier-${world.ticks}`, name: sg.title || 'The Far Ground', kind: 'region', description, citation, ...pos, chapter: s.chapter, terrain: terrainOf(description), attributes: [], adjoining: anchor?.id, founder: pioneer.id };
  const d = anchor ? Math.hypot(anchor.x - pos.x, anchor.y - pos.y) || 1 : 1;
  const who = characterName(pioneer, 0);
  const site: InfillSite = { id: `infill-${world.infill.length}`, x: pos.x + (anchor ? (anchor.x - pos.x) / d * 7 : 0), y: pos.y + (anchor ? (anchor.y - pos.y) / d * 7 : 0),
    name: 'Pioneer clearing', terrain: 'plain', description: `A clearing ${who} cut at the edge of the new land.`, anchors: [place.id], rule: 'pioneer clearing' };
  const companion = s.characters.filter(c => home.residents.includes(c.id) && c.id !== pioneer.id && (c.bonds?.[pioneer.id] ?? 0) > 0)
    .sort((a, b) => (b.bonds?.[pioneer.id] ?? 0) - (a.bonds?.[pioneer.id] ?? 0))[0];
  const leaving = [pioneer.id, ...(companion ? [companion.id] : [])];
  const communityId = `community-${world.communities.length}`;
  const namingState = { ...s, places: [...s.places, place], world: { ...world, infill: [...world.infill, site] } };
  const community: Community = { id: communityId, ...foundingSettlementName(namingState, site, communityId), siteId: site.id, foundedTick: world.ticks, text: createCommunityText(communityId), residents: leaving, customs: [], visits: 0 };
  const denied = pioneer.recollections?.filter(r => r.stance === 'denied').at(-1);
  const why = denied ? `remembering that ${denied.text.replace(/^./, m => m.toLowerCase())}` : grievance(pioneer) ? 'unable to settle old quarrels' : 'looking for open ground';
  const text = `${who}, ${why}, crossed the survey border${companion ? ` with ${characterName(companion, 0)}` : ''} and founded ${community.name}.\n\n${description}`;
  return { ...s, places: [...s.places, place],
    characters: s.characters.map(c => leaving.includes(c.id) ? { ...c, communityId: community.id } : c),
    world: { ...world, infill: [...world.infill, site], communities: [...world.communities.map(g => g.id === home.id ? { ...g, residents: g.residents.filter(id => !leaving.includes(id)) } : g), community] },
    journal: [...s.journal, { chapter: s.chapter, phase: s.phase, heading: `Beyond the border: ${place.name}`, text, citation, tick: world.ticks }] };
}

/** Each trade raises the building its work needs, so settlements look like the people in them. */
export const TRADE_BUILDINGS: Record<string, string> = {
  'net mender': 'net loft', fisher: 'fish weir with drying frames', forager: 'drying-rack shed', 'well digger': 'well house', woodcutter: 'timber shed',
  'clay gatherer': 'clay-pit shelter', 'charcoal burner': 'charcoal kiln', woodworker: 'joinery', mason: 'stone yard', potter: 'kiln house',
  weaver: 'loom house', tanner: 'tannery pits', baker: 'bakehouse', 'provision keeper': 'raised grain crib', smith: 'forge', herder: 'sheepfold',
  copyist: 'scriptorium', reeve: 'moot house', chronicler: 'record house', 'toll warden': 'toll booth', healer: 'infirmary', miller: 'water mill',
  chandler: 'candle shop', 'harbour master': 'harbour house', bailiff: 'lockhouse',
};
const USE_DETAIL: Record<string, string> = {
  'net loft': 'with poles for hanging nets under a long roof', 'fish weir with drying frames': 'with wattle fences across the water and racks for drying the catch',
  'charcoal kiln': 'a turf-covered mound beside a stacked woodpile', 'tannery pits': 'with lined pits set well away from the drinking water',
  sheepfold: 'with a walled pen and a lambing shelter', 'water mill': 'with a wheel set into a narrow race', forge: 'with a stone hearth and an anvil block',
  scriptorium: 'with a bright window above a sloped writing desk', 'raised grain crib': 'set on stone staddles out of reach of rats',
  'moot house': 'with benches facing a single speaking stone', infirmary: 'with a row of low cots and a drying herb loft',
  'kiln house': 'with a domed kiln and shelves of unfired pots', 'well house': 'with a roofed windlass over a stone-lined shaft',
};

/** Causal chains: a finished building creates needs that later outbuildings answer, nearest the parent. */
export const DEPENDENTS: Record<string, [string, string][]> = {
  'beast dairy': [['milk cooling house', 'with shaded troughs fed by clean water']],
  'coursing kennels': [['lure workshop', 'with repair benches for the training lure']],
  'dog racing track': [['race infirmary', 'with beast cots and splints beside the track']],
  casino: [['cash strongroom', 'with double doors and sealed coin chests']],
  'watch inquiry house': [['evidence archive', 'with locked shelves indexed to witnessed cases']],
  'experimental workshop': [['comparison garden', 'with paired beds for repeated trials']],
  'lineage archive': [['family register desk', 'with rolls checked against birth and marriage records']],

  farmstead: [['barn', 'with a threshing floor between two great doors'], ['byre', 'with stalls and a dung channel to the midden'], ['well', 'with a stone kerb and a rope windlass'], ['hay rick yard', 'with stacked ricks on stone bases']],
  chapel: [['rectory', 'with a study window facing the chapel door'], ['graveyard', 'walled, with a lychgate and rows of plain markers'], ['bell-cote', 'with a single bell hung under a small gable']],
  'market hall': [['market stalls', 'with trestles under a shared awning'], ['inn', 'with a long room, a brew-house and stabling'], ['weighhouse', 'with a beam balance and sealed measures']],
  'reading hall': [['schoolroom', 'with benches and slates for the children'], ['bindery', 'with presses and drying lines for leather']],
  'common hall': [['bakehouse oven', 'a shared domed oven beside the hall'], ['well', 'with a stone kerb and a rope windlass']],
  forge: [['charcoal store', 'roofed but open-sided against sparks']], 'kiln house': [['clay drying shed', 'with slatted shelves for greenware']],
  'net loft': [['boat slip', 'a timber ramp down to the waterline']], 'water mill': [["miller's cottage", 'within sound of the wheel'], ['mill pond sluice', 'a boarded gate holding back the leat']],
  'tannery pits': [['hide drying shed', 'with racks downwind of the houses']], scriptorium: [['ink house', 'where galls and soot are ground']],
  sheepfold: [['shearing shed', 'with a raised boarded floor'], ['shepherd\'s hut', 'on wheels at the edge of the pasture']],
  'raised grain crib': [['threshing floor', 'of beaten clay in the open wind']], bakehouse: [['granary', 'set on staddle stones']],
  'moot house': [['stocks and pound', 'for strayed beasts and broken laws']], lockhouse: [['pound', 'a walled pen for impounded beasts']],
  infirmary: [['herb garden', 'walled, in raised beds']], 'well house': [['wash house', 'with stone troughs fed from the well']],
  hall: [['bakehouse oven', 'a shared domed oven beside the hall'], ['well', 'with a stone kerb and a rope windlass']],
  shelter: [['woodpile and privy', 'behind the house, out of the wind']],
};

/** Residents interpret fresh cited readings into buildings; only active atlas ticks advance work. */
function growSettlementBuildings(s: AmnesiacState): AmnesiacState {
  if (!s.world) return s;
  const world = s.world, border = surveyBorder(s.places);
  const notes: JournalEntry[] = [];
  const buildings = (world.buildings ?? []).map(b => {
    if (b.completedTick !== undefined) return b;
    const progress = Math.min(ATLAS_BUILDING_STEPS, b.progress + 1);
    if (progress < ATLAS_BUILDING_STEPS) return { ...b, progress };
    notes.push({ chapter: s.chapter, phase: s.phase, heading: `Built: ${b.name}`, text: b.description, citation: b.citation, tick: world.ticks });
    return { ...b, progress, completedTick: world.ticks };
  });
  const capacity = landCapacity(s);
  for (const community of world.communities) {
    if (buildings.length >= capacity) break;
    const existing = buildings.filter(b => b.communityId === community.id);
    // One project at a time; households precede workspaces and shared halls.
    if (existing.some(b => b.completedTick === undefined)) continue;
    const site = world.infill.find(p => p.id === community.siteId);
    if (!site) continue;
    if (existing.length >= Math.min(3, community.residents.length)) {
      // Outbuildings: the oldest finished building whose needs are not yet met gets its next dependent.
      const need = existing.flatMap(parent => (DEPENDENTS[parent.use ?? parent.kind] ?? []).filter(([u]) => !existing.some(b => b.parentId === parent.id && b.use === u) && !(u === 'well' && existing.some(b => b.use === 'well'))).map(dep => ({ parent, dep })))[0];
      if (!need) continue;
      const { parent, dep: [use, detail] } = need;
      const builder = s.characters.find(c => c.id === parent.builderId) ?? s.characters.find(c => c.id === community.residents[existing.length % community.residents.length]);
      if (!builder) continue;
      const reading = readAt(rollDice(rng(hash(`${community.id}#outbuilding#${existing.length}#${parent.id}`))));
      const material = /wood|tree|forest|branch/i.test(reading.text) ? 'split timber' : /stone|rock|iron|wall/i.test(reading.text) ? 'dry stone' : 'wattle and daub';
      const who = characterName(builder, 0);
      const description = `${who} raises ${/^[aeiou]/i.test(use) ? 'an' : 'a'} ${use} of ${material} beside ${parent.name}, ${detail}. The ${parent.use ?? parent.kind} needed it.`;
      const position = Array.from({ length: 24 }, (_, i) => { const a = (hash(use + parent.id) % 360 + i * 137.5) * Math.PI / 180, r = 1.6 + Math.floor(i / 8) * 0.7; return { x: parent.x + Math.cos(a) * r, y: parent.y + Math.sin(a) * r }; })
        .find(p => withinSurvey(p, border) && buildings.every(b => Math.hypot(b.x-p.x,b.y-p.y) >= 1.2));
      if (!position) continue;
      const name = functionalName(reading.text, 'building', 0, { buildingKind: 'workshop', discoveryIndex: s.places.length }).name;
      const citation: Citation = { text: reading.text, cite: reading.cite, note: description };
      buildings.push({ id: uniqueId(buildings.map(b => b.id), `${community.id}-building-${existing.length}`), communityId: community.id, builderId: builder.id, name, kind: 'outbuilding', use, parentId: parent.id, description, citation, ...position, progress: 0, startedTick: world.ticks, chapter: s.chapter });
      notes.push({ chapter: s.chapter, phase: s.phase, heading: `Construction: ${name}`, text: description, citation, tick: world.ticks });
      continue;
    }
    const builder = s.characters.find(c => c.id === community.residents[existing.length]);
    if (!builder) continue;
    const reading = readAt(rollDice(rng(hash(`${community.id}#building#${existing.length}#${builder.id}`))));
    const kind = existing.length === 0 ? 'shelter' : existing.length === 1 ? 'workshop' : 'hall';
    const occupation = builder.entries.find(e => e.field === 'Occupation')?.value ?? 'Provision keeper';
    const timber = /wood|tree|forest|branch|bough|leaf/i.test(reading.text);
    const stone = /stone|rock|iron|mountain|wall/i.test(reading.text);
    const hallUse = /book|word|letter|learn/i.test(reading.text) ? 'reading hall' : /god|pray|holy|faith|heaven|soul/i.test(reading.text) ? 'chapel'
      : /field|corn|grain|harvest|plough|cattle|sheep|farm/i.test(reading.text) ? 'farmstead' : /trade|sell|buy|gold|coin|market|merchant/i.test(reading.text) ? 'market hall' : 'common hall';
    const use = kind === 'workshop' ? TRADE_BUILDINGS[occupation.toLowerCase()] ?? nicheOf(occupation)?.building ?? `${occupation.toLowerCase()}'s workshop` : kind === 'hall' ? hallUse : 'shelter';
    const material = timber ? 'split timber' : stone ? 'dry stone' : 'woven reed and salvaged timber';
    const form = kind === 'shelter' ? `a low shelter of ${material}, with a sloping roof and a sleeping bench`
      : kind === 'workshop' ? `${/^[aeiou]/i.test(use) ? 'an' : 'a'} ${use} of ${material}, ${USE_DETAIL[use] ?? nicheOf(occupation)?.detail ?? 'with an open workbench and a covered tool rack'}`
      : use === 'reading hall' ? `a reading hall of ${material}, with shelves above a long shared table`
      : use === 'chapel' ? `a chapel of ${material}, with a lamp niche above the altar and a sheltered porch`
      : use === 'farmstead' ? `a farmstead of ${material}, a long house with fields marked out beyond the yard`
      : use === 'market hall' ? `a market hall of ${material}, open-arched below with a counting room above`
      : `a common hall of ${material}, with a broad doorway and a hearth beside the shared table`;
    const name = functionalName(reading.text, 'building', 0, { buildingKind: kind, discoveryIndex: s.places.length }).name;
    const who = characterName(builder, 0);
    const feature = /water|sea|rain|river|wet/i.test(reading.text) ? 'The roof drains into a basin beside the threshold.'
      : /fire|light|sun|lamp/i.test(reading.text) ? 'A high opening admits light above the hearth.'
      : /door|gate|guard|king|power/i.test(reading.text) ? 'The entrance turns behind a short windbreak wall.'
      : 'An outside bench is fitted beneath the eaves.';
    const foundation = /coast|marsh|river|lake/.test(site.terrain) ? 'Raised footings keep the floor above the wet ground.' : 'A level footing follows the firm ground beside the settlement.';
    const wild = site.fauna ? ` Nearby: ${site.fauna}.` : '';
    const description = `${who} builds ${form}. ${feature} ${foundation}${wild}`;
    const position = Array.from({ length: 24 }, (_, i) => {
      const angle = (hash(builder.id) % 360 + i * 137.5) * Math.PI / 180, radius = 1.8 + Math.floor(i / 8) * 0.8;
      return { x: site.x + Math.cos(angle) * radius, y: site.y + Math.sin(angle) * radius };
    }).find(p => withinSurvey(p, border) && buildings.every(b => Math.hypot(b.x-p.x,b.y-p.y) >= 1.5));
    if (!position) continue;
    const citation: Citation = { text: reading.text, cite: reading.cite, note: description };
    buildings.push({ id: uniqueId(buildings.map(b => b.id), `${community.id}-building-${existing.length}`), communityId: community.id, builderId: builder.id, name, kind, use, description, citation, ...position, progress: 0, startedTick: world.ticks, chapter: s.chapter });
    notes.push({ chapter: s.chapter, phase: s.phase, heading: `Construction: ${name}`, text: `${who} lays out the foundations. ${description}`, citation, tick: world.ticks });
  }
  return { ...s, world: { ...world, buildings }, journal: [...s.journal, ...notes] };
}

/** Legacy residents recover only the provenance actually present in their saved entries. */
export function residentMotifVector(resident: CharacterCard, community?: Community): MotifVector {
  if (resident.motifVector) return resident.motifVector;
  let vector: MotifVector = {};
  for (const entry of resident.entries.filter(e => e.field === 'Occupation')) vector = addMotifs(vector, motifs(entry.citation.text));
  const name = resident.entries.find(e => e.field === 'Name');
  for (const custom of community?.customs ?? []) {
    if (custom.citation.cite === name?.citation.cite) vector = addMotifs(vector, [motifs(custom.citation.text)[0] ?? 'memory']);
  }
  return vector;
}

function growResidentQuestions(s: AmnesiacState): AmnesiacState {
  const world = s.world;
  if (!world) return s;
  let characters = s.characters.map(c => c.communityId && !c.motifVector
    ? { ...c, motifVector: residentMotifVector(c, world.communities.find(g => g.id === c.communityId)), questions: c.questions ?? [] } : c);
  // Legacy residents recover a memory from their own saved name reading, never from a new draw.
  characters = characters.map(c => {
    const name = c.communityId && !c.memory ? c.entries.find(e => e.field === 'Name') : undefined;
    if (!name) return c;
    const m = foundationalMemory(name.citation.text, 0, c.id);
    return { ...c, heard: c.heard ?? [], memory: { ...m, citation: { ...name.citation, note: m.text } } };
  });
  if (world.ticks % ATLAS_QUESTION_STEPS !== 0) return { ...s, characters };
  const residents = characters.filter(c => world.communities.some(g => g.residents.includes(c.id)));
  if (residents.length < 2) return { ...s, characters };
  const asker = residents[Math.floor(world.ticks / ATLAS_QUESTION_STEPS - 1) % residents.length];
  const community = world.communities.find(g => g.id === asker?.communityId);
  const origin = world.infill.find(p => p.id === community?.siteId);
  if (!asker || !origin || !community) return { ...s, characters };
  const targets: SocialTarget[] = residents.flatMap(c => {
    const group = world.communities.find(g => g.id === c.communityId);
    const site = world.infill.find(p => p.id === group?.siteId);
    const home = world.buildings?.find(b => b.builderId === c.id);
    return site ? [{ id: c.id, residentId: c.id, kind: 'resident' as const, name: characterName(c, 0), x: home?.x ?? site.x, y: home?.y ?? site.y }] : [];
  });
  targets.push(...(world.buildings ?? []).map(b => ({ id: b.id, residentId: b.builderId, kind: 'building' as const, name: b.name, x: b.x, y: b.y })));
  // A resident with a grievance raises their next question about the neighbour they hold it against.
  const rival = Object.entries(asker.bonds ?? {}).filter(([, v]) => v < 0).sort((a, b) => a[1] - b[1])[0]?.[0];
  const target = targets.find(t => t.kind === 'resident' && t.id === rival) ?? nearestSocialTarget(origin, asker.id, targets);
  if (!target) return { ...s, characters };
  const seed = hash(`${s.places.map(p => p.id).join('|')}#question#${world.ticks}`);
  // Skip unclassified passages rather than inventing a motif unsupported by the text.
  const passage = Array.from({ length: 12 }, (_, i) => drawPassage(seed + i * 104729)).find(p => motifs(p.text).length);
  if (!passage) return { ...s, characters };
  const occupation = asker.entries.find(e => e.field === 'Occupation')?.value;
  const question = makeQuestion(asker.id, target, { text: passage.text, cite: passage.cite, note: '' }, world.ticks, occupation);
  if (!question) return { ...s, characters };
  // A full docket means the oldest question is settled among the neighbours, never silently dropped.
  const oldest = asker.questions ?? [];
  const settled = oldest.length >= MAX_RESIDENT_QUESTIONS && oldest[0] ? settleAmongNeighbours({ ...s, characters }, asker.id, oldest[0].id) : { ...s, characters };
  characters = settled.characters;
  const askerNow = characters.find(c => c.id === asker.id) ?? asker;
  // Residents alternate between telling their own memory and retelling the latest one they heard.
  const retell = (world.ticks / ATLAS_QUESTION_STEPS) % 2 === 1 ? asker.heard?.at(-1) : undefined;
  const told = retell ?? asker.memory?.text;
  characters = characters.map(c => c.id === asker.id || c.id === target.residentId
    ? { ...c, motifVector: addMotifs(c.motifVector, question.motifs),
      ...(c.id === asker.id ? { questions: retainQuestion(askerNow.questions ?? [], question) } : told && c.memory?.text !== told ? { heard: hearMemory(c.heard, told) } : {}) } : c);
  const journal: JournalEntry[] = [];
  let communities = settled.world?.communities ?? world.communities;
  // The first question a trade raises in a community opens a recorded dispute.
  const disputeKey = occupation ?? question.motifs[0] ?? 'custom';
  if (!(community.disputes ?? []).includes(disputeKey)) {
    communities = communities.map(g => g.id === community.id ? { ...g, disputes: [...(g.disputes ?? []), disputeKey] } : g);
    journal.push({ chapter: s.chapter, phase: s.phase, heading: `A dispute begins in ${community.name}`, text: `${characterName(asker, 0)} asks: ${question.text}`, citation: question.citation, tick: world.ticks });
  }
  // A memory carried by enough residents crystallises into the community's myth.
  const holder = told ? characters.find(c => c.memory?.text === told)?.memory : undefined;
  if (holder && told) {
    const carriers = characters.filter(c => c.memory?.text === told || c.heard?.includes(told)).length;
    if (carriers >= MYTH_THRESHOLD && !communities.some(g => g.myths?.some(m => m.memory === told))) {
      const myth = { text: holder.myth, memory: told, citation: { ...holder.citation, note: holder.myth }, tick: world.ticks };
      communities = communities.map(g => g.id === community.id ? { ...g, myths: [...(g.myths ?? []), myth] } : g);
      journal.push({ chapter: s.chapter, phase: s.phase, heading: `A myth takes hold in ${community.name}`, text: `What was once one neighbour's memory — “${told}” — is now told as legend: ${holder.myth}`, citation: myth.citation, tick: world.ticks });
    }
  }
  return { ...s, characters, world: { ...world, communities }, journal: [...settled.journal, ...journal] };
}

export type CommunityTopic = 'greeting' | 'work' | 'custom' | 'question';
export function visitCommunity(s: AmnesiacState, communityId: string, residentId: string, topic: CommunityTopic, questionId?: string): AmnesiacState {
  const community = s.world?.communities.find(c => c.id === communityId);
  const resident = s.characters.find(c => c.id === residentId);
  if (!community || !resident || !community.residents.includes(residentId)) return s;
  const name = characterName(resident,0), entry = resident.entries.find(e => e.field === 'Name');
  if (!entry || !s.world) return s;
  if (topic === 'question') {
    const question = resident.questions?.find(q => q.id === questionId);
    if (!question) return s;
    const text = `${name} asks: ${question.text}`;
    return { ...s, world: { ...s.world, communities: s.world.communities.map(c => c.id === communityId ? { ...c, visits: c.visits + 1 } : c) },
      journal: [...s.journal, { chapter: s.chapter, phase: s.phase, heading: `${name} — an open question`, text, citation: { ...question.citation, note: text } }] };
  }
  const asked = topic === 'work' ? 'What has your work taught you?' : topic === 'custom' ? 'What customs do you follow?' : 'Hello';
  const result = askOwnQuestion(s, residentId, asked);
  return { ...result.state, world: { ...s.world, communities: s.world.communities.map(c => c.id === communityId ? { ...c, visits: c.visits + 1 } : c) } };

}

// ——— Default suggestions: deterministic drafts the player may accept, edit or replace ———
export type SuggestTarget = 'journal' | 'place' | 'character' | 'quest' | 'revelation' | 'action';
export interface Suggestion { title: string; note: string; points: number; field?: string; attribute?: string }
const pick = (xs: readonly string[], h: number, k = 0) => xs[(h >>> k) % xs.length] ?? '';

/** Independent interpretive lenses keep drafts grounded without a shared filler paragraph. */
function readingLens(a: string, b: string, theme: string, h: number, variant: number) {
  const frames = [
    `Read "${a}" as a material rather than an idea: something that stains a sleeve, blunts a tool, or leaves a trace on the road. "${b}" becomes the evidence someone tried to remove. The party can follow that trace without yet knowing who left it.`,
    `The sentence offers a custom: whenever people speak of "${a}", they must surrender something associated with "${b}". No one agrees on why. An older inhabitant remembers an exception, but insists that the exception is more dangerous than the rule.`,
    `Take "${a}" literally, then let "${b}" contradict it. A familiar object now serves an unfamiliar purpose; the person who understands that purpose has reason to keep quiet. A small exchange could reveal more than a grand confession.`,
    `The sound of "${a}" supplies a name; "${b}" supplies what that name has come to conceal. Two witnesses pronounce it differently. Their disagreement opens a route into the story, rather than settling its history in advance.`,
    `Move the sentence into the body: "${a}" becomes a practiced gesture, and "${b}" the hesitation that interrupts it. The gesture works even without a remembered teacher. Its origin can wait until someone recognizes it.`,
    `Treat "${a}" as a debt and "${b}" as its payment. Someone has already paid once and refuses to pay again. The passage becomes a dispute over ${theme}, with no obvious villain and no harmless choice.`,
    `What if "${b}" belongs to the landscape, while "${a}" belongs to the traveller? Their meeting leaves a physical mark. On the next visit that mark may be a boundary, a warning, or the beginning of a local ritual.`,
    `Reverse the sentence's apparent authority: "${a}" is the account people repeat, while "${b}" is what an overlooked witness noticed. Neither account is complete. Let the next encounter expose a concrete difference between them.`,
    `Make "${a}" scarce and "${b}" commonplace. A thing once discarded is now carefully counted. The party arrives during an argument over the last portion, and must decide whether scarcity justifies the keeper's demands.`,
    `Use "${b}" as a sign of passage: a scrape on stone, a knot in a cord, an empty place at a table. "${a}" names the person expected to return. The sign is fresh, although the inhabitants insist no one has come this way.`,
    `The passage can describe a bargain made in ignorance. "${a}" was promised; "${b}" was delivered instead. Both sides claim the wording supports them. Something useful remains in the disputed gift, but accepting it may acknowledge the bargain.`,
    `Shrink the scale: "${a}" is not a kingdom's fate but one person's daily work, interrupted by "${b}". The interruption is tangible and repairable. Helping with it earns a specific confidence, not an entire backstory.`,
  ];
  return frames[((hash(a + b + theme) % frames.length) + variant) % frames.length] ?? frames[0] ?? '';
}
// Character sketches: a concrete physical trait explains the name, and its words drive the portrait.
const TRAITS: [RegExp, string[]][] = [
  [/sink|drip|water|wet|rain|river|tide|flow|leak/i, ['a long nose that always ran', 'a dripping, very long nose and a sleeve forever wiping it']],
  [/captain|ship|sail|admiral|command/i, ['an officer’s coat buttoned to the throat and a captain’s hat worn in every weather', 'a long mustache waxed into points and tall boots that never lost their shine']],
  [/sword|blade|war|battle|fight|spear/i, ['a pale scar across one cheek and a sword never far from hand', 'battered armour and an eyepatch over the left eye']],
  [/book|read|letter|write|scholar|learn|word/i, ['ink-stained fingers and small round spectacles', 'a book under one arm and narrow, tired eyes']],
  [/fire|ash|smold|smould|burn|coal|soot|black/i, ['soot-black hands and wild, singed hair', 'rags that smelled of smoke and a grimace that never quite left']],
  [/light|lamp|sun|gold|bright/i, ['a lantern carried even at noon', 'golden skin and a wide, open smile']],
  [/old|ancient|elder|age|grey|gray/i, ['a long white beard and a staff worn smooth', 'a hunched back and a face as gaunt as a winter tree']],
  [/flower|garden|sweet|love|fair|rose/i, ['a flower carried everywhere and a gentle smile', 'a long gown and long braided hair']],
  [/king|queen|crown|lord|royal|throne/i, ['a battered crown worn without irony', 'a heavy robe and a tight, stern mouth']],
  [/fear|shadow|night|dark|secret|hide/i, ['a hood pulled low over narrow eyes', 'a cloak the colour of night and a mask kept in one pocket']],
  [/laugh|merry|joy|jest|mirth/i, ['a wide grin and a crooked nose from some old jest', 'a round face that broke into a grin at the worst moments']],
  [/great|huge|giant|broad|mighty/i, ['a broad, heavy build that filled every doorway', 'a very tall frame and enormous hands']],
  [/small|little|thin|lean|narrow/i, ['a slender, very short frame that slipped through crowds', 'a thin face and a pointed nose']],
  [/fish|net|boat|shore|sea/i, ['a straw kasa hat and a fishing rod over one shoulder', 'bare feet and salt-stained trousers']],
];
const FALLBACK_TRAITS = ['a hooked nose and a habit of whistling', 'a bulbous nose and a frown fixed by long habit', 'curly red hair and a vest with too many pockets', 'a topknot and a kimono patched at the elbows', 'a square jaw and a stubble that never became a beard', 'an apron worn everywhere and a pout when ignored'];
const FEM = /\b(she|her|woman|lady|girl|maid|queen|daughter|mother|wife|sister|widow)\b/i;
function characterSketch(text: string, gen: { name: string; nickname: string | null; origin: string; role?: string }, h: number, variant: number) {
  const both = `${gen.nickname ?? ''} ${text}`, fem = FEM.test(both);
  const [subj, obj, pos] = fem ? ['woman', 'her', 'her'] : /\b(he|him|his|man|king|captain|father|son|brother|lord)\b/i.test(both) ? ['man', 'him', 'his'] : ['stranger', 'them', 'their'];
  const matches = TRAITS.filter(([re]) => re.test(gen.nickname ?? '')).concat(TRAITS.filter(([re]) => re.test(text)));
  const bank = matches.length ? matches.flatMap(([, t]) => t) : FALLBACK_TRAITS;
  const trait = bank[(h + variant) % bank.length] ?? FALLBACK_TRAITS[0];
  const group = pick(['colleagues', 'shipmates', 'neighbours', 'fellow travellers', 'the market children', 'the night watch'], h, 2);
  const given = gen.name.split(' ')[0] ?? gen.name;
  // A formative memory individuates each person instead of a shared temperament sentence.
  const temper = `${given} remembers: “${foundationalMemory(text, variant).text}.”`;
  const called = gen.nickname ? `${pos} ${group} invented the nickname "${gen.nickname.replace(/^the\s+/i, '')}"` : `${pos} ${group} knew ${obj} simply as ${given}`;
  return `The ${subj} had ${trait}, and ${called}. ${temper}${gen.role ? ` ${given} works as a ${gen.role.toLowerCase()}.` : ''}`;
}

/** Independent landforms and observable details, selected from the passage rather than a shared ending. */
const PLACE_PROSE: Record<Terrain, { forms: string[]; details: string[] }> = {
  mountain: { forms: ['a terraced hillside with exposed foundations', 'a narrow ridge split by a steep ravine', 'a bowl of scree below three blunt peaks', 'a cliff with ledges wide enough to shelter on'], details: ['Loose stones collect behind the lowest retaining wall.', 'A seam of pale rock crosses the slope diagonally.', 'The sheltered face carries moss; the exposed face is bare.', 'A fallen slab forms a low roof over a cleft.'] },
  forest: { forms: ['a stand of close-grown trees around a sunken clearing', 'a wooded ridge tangled with exposed roots', 'a grove divided by a strip of fallen timber', 'a forest whose oldest trunks surround a shallow hollow'], details: ['Roots lift plates of soil along the edge.', 'Young trees grow from the ribs of a fallen trunk.', 'A gap in the canopy lights one patch of fern.', 'Bark rubbed smooth marks the narrowest passage.'] },
  coast: { forms: ['a shore of shingle below stepped cliffs', 'a crescent beach between two rocky headlands', 'a coast cut by narrow tidal channels', 'a shelf of terraces descending to the sea'], details: ['The retreating tide leaves pools between the ledges.', 'A band of shells marks the highest reach of the water.', 'Waves enter a cleft and emerge through a lower opening.', 'The sheltered inlet holds driftwood while the outer shore is scoured clean.'] },
  lake: { forms: ['a shallow lake bordered by a low ridge', 'a pool enclosed by shelves of broken stone', 'a long lake narrowing into reed-filled shallows', 'a lake occupying the hollow between two wooded slopes'], details: ['Submerged stumps show through the water near the bank.', 'A pale ring of dried mud records a higher water level.', 'The deepest water begins abruptly beyond a gravel shelf.', 'A single overflow channel cuts through the lower bank.'] },
  river: { forms: ['a river bending around a gravel island', 'a stream descending through a sequence of rock basins', 'a broad river divided by reed-covered bars', 'a narrow channel beneath an undercut bank'], details: ['Flood debris hangs in the lower branches.', 'The current exposes roots on the outside of the bend.', 'A quieter branch leaves fine silt on flat stones.', 'The bed widens where an older channel has run dry.'] },
  marsh: { forms: ['a marsh broken into pools by raised strips of peat', 'a reed-filled basin beneath a low wooded bank', 'a wet hollow divided by grassy hummocks', 'a fen where shallow channels disappear beneath reeds'], details: ['Firm ground ends at a line of leaning stems.', 'Water gathers in old impressions even when the surrounding peat is dry.', 'A ribbon of gravel provides the only continuous footing.', 'Bubbles rise where the darkest pools meet the bank.'] },
  plain: { forms: ['an open plain interrupted by stone enclosures', 'a rolling field with a shallow central depression', 'a sweep of grassland divided by low earthen banks', 'a level expanse scattered with exposed foundations'], details: ['Grass grows taller inside the oldest enclosure.', 'A strip of bare soil follows the lowest ground.', 'Half-buried stones form an arc rather than a straight boundary.', 'A solitary mound carries different vegetation from the surrounding ground.'] },
  cave: { forms: ['a cave opening beneath a leaning shelf of rock', 'a cavern reached through a narrow descending tunnel', 'a shallow grotto with two unequal entrances', 'a hollow where fallen stone divides the chamber'], details: ['Drips have carved a row of small basins into the floor.', 'A cool draught escapes through a crack above the entrance.', 'The floor rises beyond a band of smooth, water-worn stone.', 'Fine dust stops at the lip of a deeper shaft.'] },
  island: { forms: ['an island with a high wooded centre and a shingle rim', 'a low isle split by a tidal creek', 'a rocky island crowned by a terraced slope', 'an island whose sheltered shore forms a narrow lagoon'], details: ['The tide reveals a bar of stones pointing towards the mainland.', 'Salt marks the trunks closest to the water.', 'The exposed shore is bare while reeds fill the lee.', 'A strip of raised ground separates fresh water from the sea.'] },
  ruin: { forms: ['a ruin whose foundations step down a hillside', 'an abandoned enclosure around a roofless hall', 'a scatter of masonry surrounding a collapsed courtyard', 'a broken tower above a half-buried chamber'], details: ['Door sockets survive where the surrounding walls have fallen.', 'Roots follow the joints between the lowest stones.', 'Different mortar marks a later addition.', 'A drainage groove runs beneath the remaining threshold.'] },
  tower: { forms: ['a watchhouse built against a rocky rise', 'a workshop arranged around a stone courtyard', 'a storehouse with an upper room overhanging the entrance', 'a narrow hall divided by an inner wall'], details: ['A blocked doorway is still visible in the masonry.', 'The lower floor retains the grooves of an earlier use.', 'An outside stair reaches a separate upper entrance.', 'The roof drains into a basin beside the threshold.'] },
  shrine: { forms: ['a shrine set on a low stepped platform', 'a roofless temple surrounding a worn altar', 'a small sanctuary built into a cliff', 'a stone courtyard with a shrine beneath its oldest tree'], details: ['A channel carries rainwater around the altar rather than across it.', 'Offerings occupy shallow niches at ankle height.', 'One step is worn more deeply than the others.', 'The inner wall preserves the outline of a removed statue.'] },
};
function placeSketch(text: string, gen: ReturnType<typeof placeName>, building: boolean, variant: number) {
  const features = landscapeFeatures(text);
  const featureTerrain: Partial<Record<(typeof features)[number], Terrain>> = { coast: 'coast', forest: 'forest', hill: 'mountain', lake: 'lake', river: 'river', marsh: 'marsh', ruins: 'ruin', building: 'tower', cave: 'cave', island: 'island' };
  const terrain = building ? 'tower' : features.map(f => featureTerrain[f]).find((t): t is Terrain => t !== undefined) ?? gen.terrain;
  const bank = PLACE_PROSE[terrain];
  const form = pick(bank.forms, hash(`${text}#landform`) + variant);
  const detail = pick(bank.details, hash(`${text}#surface`) + variant * 3 + Math.floor(variant / bank.forms.length));
  const weather = /\b(rain|wet|drip\w*)\b/i.test(text) ? 'Rain gathers in the lowest hollows.'
    : /\b(wind|storm|gust\w*)\b/i.test(text) ? 'The wind strips the exposed side and leaves the sheltered side still.'
    : /\b(snow|ice|frost|frozen)\b/i.test(text) ? 'Frost persists in the shaded recesses after the open ground has thawed.'
    : /\b(ash|coal|soot|cinder\w*)\b/i.test(text) ? 'Dark grit collects along the edges and stains whatever brushes against it.' : '';
  const openings = [
    `${gen.name} occupies ${form}. ${detail}`,
    `${detail} This is ${gen.name}: ${form}.`,
    `At ${gen.name}, the ground resolves into ${form}. ${detail}`,
    `${gen.name} — ${form}. ${detail}`,
    `The approach to ${gen.name} reveals ${form}. ${detail}`,
    `${form.charAt(0).toUpperCase() + form.slice(1)} defines ${gen.name}. ${detail}`,
  ];
  return `${pick(openings, hash(`${text}#structure`) + variant)}${weather ? ` ${weather}` : ''}`;
}
export function suggestEntry(text: string, target: SuggestTarget, opts: { field?: string; section?: Section; kind?: 'region' | 'building'; who?: string; placeIndex?: number; dialectIndex?: number } = {}, variant = 0): Suggestion {
  const h = hash(`${text}#${target}#${opts.field ?? ''}#${variant}`);
  const kw = keywords(text, 4);
  const [a = 'silence', b = 'ash', c = 'tide'] = variant ? [...kw.slice(variant % Math.max(1, kw.length)), ...kw] : kw;
  const o = omen(text), theme = motifs(text)[0] ?? pick(['memory', 'water', 'power', 'faith'], h, 3);
  const lens = readingLens(a, b, theme, h, variant);
  const name = variant ? `The ${titleCase([a, b].join(' '))}` : descriptor(text, target);
  const points = variant ? (hash(text + variant) % 4) - 1 : suggestPoints(text);
  const attribute = skillName(text, variant + 1);
  switch (target) {
    case 'place': {
      const building = opts.kind === 'building';
  const gen = placeName(text, variant, opts.placeIndex ?? 0);
      if (building) { const built = functionalName(text, 'building', variant, { discoveryIndex: opts.placeIndex ?? 0 }); gen.name = built.name; gen.full = built.name; }
      const opening = placeSketch(text, gen, building, variant);
      return { title: gen.full, points, attribute: pick(['Shelter', 'Danger', 'Fertility', 'Secrecy', 'Holiness', 'Wealth', 'Passage', 'Memory'], h, 6), note: opening };
    }
    case 'character': {
      const f = opts.field ?? 'Name', sec = opts.section ?? 'Basics';
      if (sec === 'Skills') {
        const skill = skillName(text, variant);
        return { title: '', points, field: skill, attribute, note: `${skill}: ${signed(points)}. ${pick(['Earned from this reading, not assumed from training.', 'A narrow advantage, tested rather than mastered.', 'The passage suggests a habit that may yet become a limitation.'], h, 5)}` };
      }
      if (f === 'Name') { const gen = personName(text, variant, FEM.test(text), opts.dialectIndex); return { title: gen.full, points, attribute, note: characterSketch(text, gen, h, variant) }; }
      const value = f === 'Occupation' || f === 'Class' ? roleFor(text,variant) : sec === 'Combat' ? combatDraft(text, f) : sec === 'Money' ? `${3 + h % 8} coins` : cap(kw.slice(0, 2).join(' and ') || a);
      const opening = pick([`${f}: ${value}. This is the first detail the others can put into words.`, `Record ${f.toLowerCase()} as "${value}". It need not explain the whole person.`, `One part of the card becomes legible: ${f.toLowerCase()}, "${value}". The rest remains open.`], h, 3);
      return { title: value, points, attribute, note: `${opening}

${lens}` };
    }
    case 'quest': return { title: `The ${cap(a)} and the ${cap(b)}`, points, note: `${pick([`Recover a missing object marked with "${a}" before its owner leaves.`, `Escort the keeper of "${a}" to a place associated with "${b}".`, `Find out who exchanged "${a}" for "${b}", and what remains unpaid.`, `Carry a warning concerning "${b}" to the people who depend on "${a}".`], h)}

${lens}` };
    case 'revelation': return { title: `What the ${cap(a)} Hid`, points, note: `${pick([`The accepted account of "${a}" omits an exchange involving "${b}".`, `Someone has deliberately used "${a}" as another name for "${b}".`, `A witness recognizes "${b}" where the party expected "${a}".`, `The thing called "${a}" has changed hands without changing its name.`], h)}

${lens}` };
    case 'action': {
      const outcome = o === 'favourable' ? pick(['The party gains ground, but leaves a visible trace.', 'The attempt works; an overlooked bystander notices how.', 'The immediate obstacle yields, exposing something worth examining.'], h, 3) : o === 'ill' ? pick(['The attempt is interrupted; something useful is left out of reach.', 'Progress costs time, and someone else reaches the scene first.', 'The party must retreat or surrender something it meant to keep.'], h, 3) : pick(['Two approaches remain possible, each with a different cost.', 'The attempt reaches a turning point before its outcome is clear.', 'A witness offers help, but asks the party to choose whom to trust.'], h, 3);
      return { title: pick(['Press onward', 'Search the surroundings', 'Speak with the stranger', 'Stand and fight', 'Hide and watch', 'Offer an exchange'], h), points, note: `${outcome}

${lens}` };
    }
    default: return { title: `Of ${cap(a)}`, points, note: `${pick([`Today the party encountered "${a}" in a form no one expected.`, `The journal begins with a detail from the passage: "${b}".`, `Not everything in the sentence becomes fact. For now, "${a}" gives the scene its centre.`, `Someone copied "${a}" into the margin and underlined "${b}" twice.`], h)}

${lens}` };
  }
}
export const chronicleYear = (tick: number) => Math.floor(tick / 12) + 1;
