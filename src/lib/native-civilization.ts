// New-world accumulation is independent of legacy town/corpus machinery. Dimensionless action,
// learning and retention rates below are bounded engine hypotheses, not calibrated anthropology.
// A receipt records an executed attempt; a character's explanation is not objective causation.
import { converse, DISCOURSE, DISC, discourseReport } from './native-discourse';
import { ladderOf } from './native-ladder';
import { MUSING, richTellings } from './native-musing';
import { RADIATE } from './trophic-fork';
import { sense, cloneLedger, pickWorthy, curiosity, CURIOUS } from './native-ledger';
import { IMPORT, importanceOf } from './native-importance';
import { howNamed, flags as namingFlags } from './native-naming';
import { HUNGRY_BELOW } from './native-power';
import type { DescentWorld, DescentRecord } from './descent-types';
import { coinWord, type LexiconContext } from './word-lineage';
import { channelUnits } from './signal-channels';
import { cloneEco, travelFactor } from './native-ecology';
import { TRAVEL, trip } from './native-travel';
import { TRAILS, walkLeg, deterrence } from './native-trails';
import { cloneFlora } from './native-flora';
import { cloneShelters } from './native-shelter';
import { codex } from './native-codex';
import { inscribe } from './native-fold';
const INSCRIBE_AT = 30000, INSCRIBE_KEEP = 2048;
import { cloneMem, recallOrForget, touch, link, SAL_FIRST as SAL_FIRST_, SAL_MISREAD as SAL_MISREAD_, SAL_PLAIN as SAL_PLAIN_ } from './native-memory';
import { hash, rng } from './library';
import { rangesOf, RANGE } from './native-range';
import { tellingForm, heldIdeas } from './native-reading';
import { globCascade } from './glob-cascade';
import type { EcologicalNode } from './descent-types';
import type { SemanticOntologyGraph } from './ontology-types';
import { ontologyFaults, projectNativeOntology, scaffoldCalibration } from './teleology-relaxer';
import { deriveGlossProfile, type NativeGlossProfile } from './native-gloss';
import { ConsultationIndex } from './consultation-routing';
import { ERRAND, errandOf } from './native-errand';
import { TASTE, stepTaste, arrived } from './native-taste';
import { renderNativeTestimony } from './native-testimony';

import { cloneWorks } from './native-works';
import { cloneMores } from './native-deeds';
import { cloneProperty } from './native-property';
import { HOSTING, receive, cloneHosting } from './native-hosting';
import { cloneFixations } from './native-fixation';
export interface NativeReceipt {
  id: string; tick: number; actor: string; listener: string; referent: string; gameId: string;
  parentIds: string[]; form: string[]; received: string[]; success: boolean; effort: number;
  response: 'repair' | 'coordinate' | 'repeat'; outcome: number;
  /** Where the contact happened, when the actor had walked to another site. */
  visitSiteId?: string; /** Why the actor walked there (native-errand.ts). */ visitWhy?: string; visitRef?: string;
  /** Site at the executed contact, independent of subsequent moves. */
  siteId?: string;
  /** Pre-contact selection evidence, not a retrospective explanation. */
  /** The listener's prior receipt for this referent, and whether its form differed from the one shown (needed to regenerate posits from a digest). */
  expectedId?: string; mismatch?: boolean;
  /** Others at the site who saw this contact (native-inner.ts); each formed a belief about the one who acted or failed. */
  witnesses?: string[];
  routing?: { trust: number; competence: number; kinship: number; attractiveness: number; exploration: boolean };
}
export interface NativePractice {
  id: string; referent: string; parentIds: string[]; sequence: string[];
  criterion: 'outcome' | 'repetition'; usages: string[]; successes: number;
}
export interface NativeStory {
  id: string; episodeId: string; fromId: string; parentIds: string[];
  kind: 'witnessed' | 'received'; retainedForm: string[]; explanationHeld: boolean;
  /** The thing the contact was about (saved from this engine version on; older stories resolve through the episode). */
  referent?: string;
}
import { sexOfPerson, type Sex } from './reproduction';
import { kinStep, capacityOf, dayOf } from './native-kinship';
import { compactDead } from './native-compact';
import { hungerDrive, noteLife } from './native-power';
import { foundDaughterSites } from './native-founding';
import { innerLife, pickWitnesses, warn, lensOf } from './native-inner';
import { nativePhilosophy, theoriesOf } from './native-philosophy';
import { speak } from './native-grammar';
export interface NativePerson {
  /** Recent acts, decayed: what she keeps doing (gather, hunt, make:<want>, keep, lead…); the leading share is her occupation. */
  work?: Record<string, number> | undefined;
  /** What she has turned to lately (gather, hunt, make:<want>, keep, build), chosen from what her place wants and what she is drawn to. */
  pursuit?: string | undefined;
  /** Bad conscience: what is done to her, and what she owes, turned inward (native-deeds.ts). */
  guilt?: number | undefined;
  /** Worth that came to her by inheritance, cumulative (native-property.ts). */
  heired?: number | undefined;
  /** Desires that led but were held back, built up and still pulling (native-desire.ts). */
  pent?: Partial<Record<import('./native-desire').Desire, number>> | undefined;
  /** Ways of building, roads, spans, boats and tack she has worked out or learned (native-technique.ts). */ tech?: import('./native-technique').Tech[] | undefined; /** The last mishap a boat brought her (native-hull.ts). */ /** A running average of the food she has brought home from the sea and from the land (native-fishing.ts). */ ret?: { sea: number; land: number } | undefined; mish?: { mode: string; tick: number; boat?: string } | undefined;
  /** Heritable taste for new partners, log-odds before the sex-borne shift (native-kinship.ts driveOf). */ drive?: number | undefined;
  /** Whom she is drawn to, 0 other sex .. 1 same sex (native-kinship.ts leanOf). */ orient?: number | undefined;
  /** Diligence, impulsivity, envy, jealousy, gratitude, loyalty, grief (native-traits.ts). */ tr?: import('./native-traits').Traits | undefined;
  /** Who has acclaimed them and when last (native-acclaim.ts), and what flowed to and from them as tribute. */ audience?: Record<string, number> | undefined; /** The small words this person holds (native-slots.ts): slot -> form, and the lexicon referent it was coined as. */ slots?: Record<string, { f: string[]; ref: string }> | undefined; /** How she builds a clause (native-clause.ts): where the verb falls (-1 first .. 1 last), the negative (-1 before the verb .. 1 after), the marker of how she knows (-1 opens the clause .. 1 closes it). */ lean?: { verb: number; neg: number; evid: number } | undefined; /** What she has been told of deeds and customs, and by whom (native-talk.ts), keyed by deed or norm id: the teller, when, the stance it came in, how far she believed it, how many hands it passed through, and which details survived. */ /** Her own bent for each desire, how timid she is, what she has taken in of death, and her dread of it (native-dread.ts). */ feel?: Record<'threat' | 'prospect' | 'bid', { b: number; e: number }> | undefined; feelLast?: { store: number; fame: number; health: number; taken: number } | undefined; persona?: Record<string, number> | undefined; /** What she is absorbed in (native-attune.ts): a practice she does or a living kind she knows, and how deep. */ interest?: { kind: 'practice' | 'concept'; ref: string; depth: number } | undefined; strain?: number | undefined; bent?: Record<string, number> | undefined; timid?: number | undefined; dread?: number | undefined; deathExposure?: number | undefined; seenAt?: number | undefined;
  /** Daily life (native-days.ts): recent counts of each kind of ordinary act, a running total, and a short ring of the ones worth telling. */
  /** What was taken from them lately, by whom (native-greed.ts), decayed. */ levied?: Record<string, number> | undefined; /** What she has taken from others lately (native-greed.ts), decayed. */ taken?: number | undefined; /** What she owes whom after being fed at a feast (native-feast.ts), and how many she has hosted. */ owes?: Record<string, number> | undefined; /** What she has met and liked, by maker (`p:id`) and by kind (`style:concept`) (native-habit.ts). */ taste?: Record<string, number> | undefined; /** Knowledge taken into a practice (native-lore.ts), by practice. */ lore?: Record<string, import('./native-lore').Device[]> | undefined; /** Who pays her to follow (native-lore.ts). */ hiredBy?: string | undefined; /** What small acts she leans toward by what they got her (native-develop.ts), her place in others' regard, and how fair she is among those at her place. */ esteem?: number | undefined; looks?: number | undefined; hosted?: number | undefined;
  days?: Record<string, number> | undefined; dayTotal?: number | undefined; dayRing?: { t: number; kind: string; with?: string | undefined; obj?: string | undefined; how?: string | undefined; src?: string | undefined }[] | undefined;
  /** What she has told each listener, by thing, and how much landed (native-told.ts). */ told?: Record<string, Record<string, { t: number; n: number; got: number }>> | undefined;
  /** What a carer has found keeps the young alive (native-mortality.ts): habit -> worth to her */ care?: Record<string, number> | undefined;
  /** Mortality bookkeeping (native-mortality.ts): last health seen, and since when an infection has run */ mort?: { h0?: number; inf?: number } | undefined;
  /** Her watchfulness and the habits she has found against threats (native-vigilance.ts): v is how on guard she is, q what each habit has been worth to her, n times tried, h0 her last health */ stalk?: { q: Record<string, number> } | undefined; /** see watch */ watch?: { v: number; q: Record<string, number>; n: Record<string, number>; h0?: number } | undefined;
  /** Her words for acts (`act:hunt`...), learned from showings (native-showing.ts), kept apart from her words for things */ verbs?: Record<string, { form: string[]; from: string; at: number; play?: boolean }> | undefined;
  /** Words she is guessing from showings, not yet held (native-showing.ts): thing -> the sound that came with it, and how sure she is */ guess?: Record<string, { form: string[]; conf: number; n: number; from: string }> | undefined;
  heard?: Record<string, { from: string; at: number; stance: string; cred: number; hop: number; n: number; agent: boolean; motive: boolean }> | undefined; /** Visible conforming acts, condemnations they voiced, and times they slacked on a custom they faced (native-repute.ts). */ shows?: number | undefined; /** Lifetime taken from a common pool, and times kept it (native-hypo.ts). */ skimmed?: number | undefined; stewed?: number | undefined; tenure?: number | undefined; /** Settlements they have made between others, when last, and what it paid them (native-arbiter.ts). */ judged?: number | undefined; judgedAt?: number | undefined; fees?: number | undefined; voiced?: number | undefined; slacked?: number | undefined; tribIn?: number | undefined; tribOut?: number | undefined;
  /** What her state was when a concern first took hold of her, kept as eight small numbers per concern (native-concepts.ts): old griefs keep their colour. */
  felt?: Record<string, { n: number; t: number; q: number[] }> | undefined;
  id: string; name: string; nameParents: string[]; siteId: string; ancestorId: string;
  originEpisodeId: string; known: Record<string, { form: string[]; receiptId: string; heard?: boolean; uses?: number; /** who taught it to her (native-nurture.ts) */ from?: string }>;
  stories: NativeStory[]; games: string[];
  /** Which order they put an agent and the thing acted on, -1..1 (native-grammar.ts), and the pairs they have worn into one word. */
  /** What this person expects of events, learned from each time (native-expect.ts); her latest firm expectation that was not met; and the unit she has come to use for "not" (native-grammar.ts). */
  /** What each kind of telling has won for her, by need (native-motive.ts). */
  telling?: Record<string, import('./native-argument').Game> | undefined;
  /** What she has learned to open with and how to unpack a name, by kind of listener (native-discourse.ts). */
  disc?: Record<string, import('./native-argument').Game> | undefined;
  lastKill?: string | undefined; lastPatch?: { site: string; i: number } | undefined; ledger?: Record<string, import('./native-ledger').Seen> | undefined; prep?: Record<string, { work: number; ok: number }> | undefined; home?: string | undefined; use?: Record<string, import('./native-intoxicant').Use> | undefined; expect?: Record<string, import('./native-expect').Expect> | undefined; broke?: import('./native-expect').Break | undefined; neg?: { unit: string; uses: number } | undefined;
  order?: Record<string, number> | undefined; compounds?: Record<string, import('./native-grammar').Compound> | undefined; markers?: Record<string, import('./native-grammar').Marker> | undefined;
  /** Sex from the world's recorded reproduction (reproduction.ts); a clone is the third sex, with its count of mutations from its line's founder. */
  sex?: Sex | undefined; mutations?: number | undefined;
  /** Set for anyone born after the founding (native-kinship.ts): the contact tick, their parents, and for a clone the founder of its line. Founders need no entry. */
  bornAt?: number | undefined; parentIds?: string[] | undefined; lineId?: string | undefined;
  /** How the days have gone for them (native-kinship.ts): -1..1 mood, 0..1 health, a store of what they have gathered, and when they last had a child. */
  /** The tick up to which the risk of dying of age has been taken (native-kinship.ts). */
  agedTo?: number | undefined;
  mood?: number | undefined; health?: number | undefined; store?: number | undefined; lastBirth?: number | undefined;
  /** Genome (native-temperament.ts loci), how a life has bent its expression, and a death if one came. */
  /** The last time they ate each thing: when, how it was prepared, whether it made them ill, and how it was (native-preparation.ts). */ lastMeal?: Record<string, { tick: number; method: string; sick: boolean; mult: number; spoil: number }> | undefined;
  /** One lesson per trouble: the way that took it out of a food, learned on which food and when (native-preparation.ts). */ lessons?: Partial<Record<import('./native-preparation').Trouble, import('./native-preparation').Lesson>> | undefined;
  /** How much each place has hurt them, remembered and told (native-relief.ts). */ hurt?: Record<string, number> | undefined; /** What each leg between sites has cost them and how it is told (native-trails.ts). */ legs?: Record<string, import('./native-trails').Leg> | undefined; /** Acclaim won by hard journeys and the tales told of them (native-acclaim.ts), fading */ fame?: number | undefined; fameAt?: number | undefined; /** inherited mate-preference weights (native-choice.ts), derived from the parents on first read */ prefs?: number[] | undefined;
  /** Where they have been, what they first took in where, and how their lens changed (native-journey.ts). */
  /** What they have come to want in food, when they last had it, and who has sent them where (native-taste.ts). */ hadAt?: Record<string, number> | undefined; sent?: import('./native-taste').Sent | undefined;
  trail?: [number, string, string?][] | undefined; firsts?: [number, string, string][] | undefined; lensLog?: number[][] | undefined;
  genes?: number[] | undefined; plastic?: number[] | undefined; /** Their own grooming and dress, by when it began (native-appearance.ts). */ groom?: import('./native-appearance').Groom | undefined; /** What their name was before it wore down or was told apart (native-brevity.ts). */ names?: import('./native-brevity').NameChange[] | undefined; diedAt?: number | undefined; cause?: string | undefined;
  /** What hardship has taught (native-power.ts): recent trial met, and craft 0..1 learned under it and from others. */
  trials?: number | undefined; craft?: number | undefined; scars?: number | undefined; copied?: string[] | undefined;
  /** Character formed by what happened (native-psyche.ts): attachment security, ressentiment, and a shift in will to power. */
  attach?: number | undefined; resent?: number | undefined; willShift?: number | undefined; imprinted?: boolean | undefined;
  /** Times each held story has been gone over alone (native-inner.ts). */
  rehearsed?: Record<string, number> | undefined;
  /** Traces and links of what this person knows, with a budget (native-memory.ts). */
  mem?: import('./native-memory').PersonMemory | undefined;
  /** Texts this person can perform (native-codex.ts). */
  texts?: string[] | undefined;
  /** Practices this person knows how to do (native-ecology.ts). */
  skills?: import('./native-ecology').AccessKind[] | undefined;
  /** For each skill: when and how it was learned, and from whom (native-craft.ts). */
  learnt?: Record<string, import('./native-craft').Learnt> | undefined;
  /** How this person read each text they hold, line by line, and what texts have made of their lens (native-codex.ts). */
  reading?: Record<string, Record<number, import('./native-codex').LineDev>> | undefined; canon?: import('./native-codex').Canon | undefined; argue?: Record<string, import('./native-argument').Game> | undefined;
  /** Grievances held against particular others (native-grievance.ts). */
  grudge?: Record<string, number> | undefined; /** Tales she holds, told to her or composed from her own life (native-tales.ts). */ tales?: import('./native-tales').Tale[] | undefined; /** The kinds of situation she has lived (counts) and her words for them (native-situations.ts). */ lived?: Record<string, number> | undefined; sitWords?: Record<string, { form: string[]; from?: string }> | undefined; /** Film on the lens: what her reactions have left, by facet (native-film.ts). */ film?: Partial<Record<string, number>> | undefined; /** Her taste for each act she has done, how worn it is, and what has broken her (native-joy.ts). */ joy?: import('./native-joy').Joy | undefined; /** Her skill at taking unseen, and at keeping what is hers (native-arms.ts). */ arms?: import('./native-arms').Arms | undefined; /** What she has learned of taking an edge and of guarding against it, lever by lever (native-edges.ts). */ edge?: import('./native-edges').EdgeSkill | undefined; /** Until when the people she lives among are shunning her (native-edges.ts). */ shunUntil?: number | undefined; /** Counts of what a long-dead person's ledgers held, once they were dropped (native-compact.ts). */ hunch?: Record<string, { form: string[]; conf: number }> | undefined; /** What she has guessed a strange sound means from context (native-talk.ts CONTEXT). */ folded?: { posits: number; stories: number; ledger: number } | undefined; /** The faction she belongs to (native-factions.ts). */ side?: string | undefined; /** What draws and frightens her, what she assumes of the world, and how soon she wants things (native-mind.ts). */ mind?: import('./native-mind').Mind | undefined; /** What childhood left that hardly fades: set when she grows up (native-film.ts). */ core?: Partial<Record<string, number>> | undefined; /** What she last looked at in her own days: health, store, and what has been levied from her, so a change can be felt (native-film.ts). */ seen?: { h: number; s: number; l: number } | undefined; /** The things and people she meets each day, what each has come to mean to her (v: -1..1), how worn it is (h), and what bound it (by). */ knots?: Record<string, { v: number; h: number; n: number; by?: string }> | undefined; /** What she thinks of each person she knows (native-regard.ts). */ regard?: Record<string, import('./native-regard').Regard> | undefined; /** Strain she carries, and how far what she turns to for relief has stopped working. */ load?: number | undefined; tol?: number | undefined;
  /** Explanatory posits about unseen states, each grounded on overt receipts (Sellars's Jones). */
  posits?: NativePosit[] | undefined;
  /** Bounded evaluations, exchanges, abstractions, conflicts, and attributed views (native-reasons.ts). */
  reasons?: import('./native-reasons').NativeReasonSpace | undefined;
  /** What her going to the settlement's texts has made of her appetite (native-study.ts). */
  study?: import('./native-study').Study | undefined;
  /** Regularities she has noticed in what she tries (native-rules.ts). */
  rules?: import('./native-rules').Rule[] | undefined;
  frames?: import('./native-frames').Frame[] | undefined;
  /** What has hurt her and she wants lifted (`ache`): thirst, ill, hunger, wound, cold, 0..1 (native-felt.ts). */
  ache?: Record<string, number> | undefined;
  /** The signs she saw this year (`omen`), what she has made ready for (`ready`), and food laid by against the hard season (`cache`) (native-regime.ts). */
  omen?: { y: number; s: string[] } | undefined; ready?: 'lean' | 'glut' | undefined; cache?: number | undefined;
  /** Folk explanations invented for a practice whose original reason was not received. */
  etiologies?: NativeEtiology[] | undefined;
}
export type PositState = 'kept-other-way' | 'unattending' | 'came-to-trust' | 'knows-the-work' | 'delights';
export interface NativePosit { id: string; aboutId: string; state: PositState; episodeId: string; grounds: string[]; teacherId?: string }
export interface NativeEtiology { id: string; practiceId: string; causeKind: 'teller' | 'organism' | 'material' | 'finder'; causeId: string; grounds: string[] }
export interface NativeSite { id: string; name: string; parentIds: string[]; ecologyId: string; x: number; y: number; /** the map tile a daughter settlement took when SETTLE chose it (native-settle.ts) */ at?: { tx: number; ty: number } }
export interface NativeCivilization {
  version: 1; /** The shape of the saved file (world-migrate.ts); absent in worlds made before it was kept. */ format?: number | undefined; descent: DescentWorld; sites: NativeSite[]; people: NativePerson[];
  episodes: NativeReceipt[]; practices: NativePractice[]; records: DescentRecord[];
  ticks: number; replayComplete: boolean; /** Baked and grown with the rich radiation and every ecology system on (native-systems.ts): whoever grows it again must switch them on too. */ systems?: boolean | 'living'; /** Names the real section of the Earth this world stands on (native-earth.ts, public/earth/<name>.json); the grid must be loaded wherever its map or ecology is computed. */ earth?: string; /** Set only on the play copy (play-pack.ts): history is left out of it and the full world loads behind it. */ lite?: boolean; /** With `lite`: the pack carries what conversation reads (play-pack.ts, talk), so people can be spoken to before the full world arrives. */ talkable?: boolean; notebook: { personId: string; storyId: string; telling?: number; text?: string }[];
  /** Additive projection of recorded descent/contact; never a source of replacement history. */
  ontology?: SemanticOntologyGraph | undefined;
  glossProfile?: NativeGlossProfile | undefined;
  /** Water, plants, animals and the ways people get a living and clean water from them (native-ecology.ts). */
  eco?: import('./native-ecology').Ecology | undefined;
  flora?: import('./native-flora').Flora | undefined;
  shelters?: import('./native-shelter').Shelters | undefined;
  /** The best way each kind of craft has at each place (native-technique.ts). */ techSite?: Record<string, Record<string, { fit: number; name: string; by: string }>> | undefined;
  /** Ways of wearing and tending the body that have come into use, and who took them up when (native-appearance.ts). */
  ways?: import('./native-appearance').Way[] | undefined;
  /** How they came to count: the tally and the numeral words (native-counting.ts). */
  counting?: import('./native-counting').Counting | undefined;
  /** The last tick the small-word step looked at contacts (native-slots.ts). */ slotsLast?: number | undefined;
  /** Records kept in a medium where a form of book-like thing had enough pull (native-keeps.ts). */
  keeps?: import('./native-keeps').Keep[] | undefined;
  /** The tick at which someone first put their own concepts in question; kept because the condition is a moment (the same word for two things, until a people split it) and not a standing state. */
  philosophyAt?: number | undefined;
  /** Those who stand behind a person who called on a lesson of a tale they hold (native-polity.ts). */
  followings?: import('./native-polity').Following[] | undefined;
  /** Pieces made, and the places that came to stand for work (native-works.ts). */
  works?: import('./native-works').Works | undefined;
  /** Seminal deeds and the customs places made of them (native-deeds.ts). */
  mores?: import('./native-deeds').Mores | undefined;
  /** What the settlement had accumulated, once a year (native-ratchet.ts). */
  ratchet?: import('./native-ratchet').RatchetRow[] | undefined;
  /** Inheritance customs and the estates that made them (native-property.ts). */
  property?: import('./native-property').Property | undefined;
  /** How each place meets strangers, and who has fed whom (native-hosting.ts). */
  hosting?: import('./native-hosting').Hosting | undefined;
  /** Fears and rites that took hold after a catastrophe or a lucky coincidence (native-fixation.ts). */
  fixations?: import('./native-fixation').Fixation[] | undefined;
  /** How far each listener has found each speaker's word to hold, as counts (native-claims.ts). */
  trust?: Record<string, import('./native-claims').Trust> | undefined;
  /** Things the player shaped and showed at a site (crafting-engine.ts). */
  artifacts?: import('./crafting-engine').NativeArtifact[] | undefined;
  /** Bonds by choice (kept even after they lapse) and the warmth each person keeps toward each other (native-kinship.ts). */
  bonds?: import('./native-kinship').Bond[] | undefined; affinity?: Record<string, number> | undefined;
  /** Times a poorer visitor took from a host's store (native-power.ts). */
  takings?: import('./native-power').Taking[] | undefined;
  /** Uses found for plants and animals, by whom and how, and the practices they became (native-uses.ts). */ uses?: import('./native-uses').Use[] | undefined;
  /** Things with lives (native-things.ts). */ things?: import('./native-things').Thing[] | undefined;
  /** Sendings for what someone craves (native-taste.ts). */ demands?: import('./native-taste').Demand[] | undefined;
  /** Sparse state-changing life records; absence preserves older saves. */
  lifeEvents?: import('./native-power').LifeEvent[] | undefined;
  /** The knot log (native-encounters.ts): dates and encounters, written when ENCOUNTERS.on, never read by the simulation. */
  encounters?: import('./native-encounters').Encounter[] | undefined;
  /** Everyday gathering and hunting lately seen at a place (native-showing.ts), a short ring */ sightings?: { t: number; k: string; site: string; who: string; ref?: string }[] | undefined;
  /** Two-word utterances (native-grammar.ts); absence preserves older saves. */
  utterances?: import('./native-grammar').NativeUtterance[] | undefined;
  /** Songs, myths and manuals the people have set down and pass on (native-codex.ts). */
  codex?: import('./native-codex').CodexText[] | undefined;
  /** Ways of settling disputes over texts that a village has made its rule (native-argument.ts). */
  rules?: import('./native-argument').Rule[] | undefined;
  /** Communal tellings and each settlement's curated canon of them (native-codex.ts). */
  /** The inputs person state is made of, in order (native-log.ts); rebuilt into state by native-fold.ts. */
  inputs?: import('./native-log').Input[] | undefined; inscribed?: import('./native-fold').Inscribed | undefined;
  /** Recurring scenes the tellers share (native-codex.ts). */
  themes?: import('./native-codex').Theme[] | undefined;
  /** Who told whom which tale, and why (full world only), and the shapes tales have settled into (native-tales.ts). */ tellings?: import('./native-tales').Telling[] | undefined; plots?: Record<string, { n: number; max: number }> | undefined; /** Words for kinds of situation, coined by those who lived them (native-situations.ts). */ sitWords?: Record<string, import('./native-situations').SitWord> | undefined; sitAt?: number | undefined; reactions?: import('./native-film').Reaction[] | undefined; /** What doing an act felt like, waiting to enter her film (native-joy.ts). */ joyEv?: import('./native-joy').JoyEv[] | undefined; /** Debts between people from gifts that bind and loans (native-edges.ts), and a ring of the last ways tried. */ debts?: import('./native-edges').Debt[] | undefined; factions?: Record<string, import('./native-factions').Faction> | undefined; edgeLog?: { t: number; a: string; b: string; e: string; saw: boolean; moved: number }[] | undefined; filmAt?: number | undefined; schemes?: import('./native-scheme').Scheme[] | undefined; advantage?: import('./native-advantage').Move[] | undefined; counsel?: import('./native-counsel').Counsel[] | undefined; gatherings?: import('./native-codex').Gathering[] | undefined; curated?: Record<string, import('./native-codex').Curated[]> | undefined;
  /** Explicit comparison mode; absence in old saves preserves Brownian behavior. */
  routingMode?: 'brownian' | 'index' | undefined;
}

const contextOf = (d: DescentWorld): LexiconContext | null => d.body && d.signals
  ? { worldSeed: d.seed, body: d.body, channels: d.body.channels, dense: d.pav.fluidDensity !== 'thin-gaseous', base: d.signals.best } : null;

export function foundNativeCivilization(descent: DescentWorld): NativeCivilization {
  const w: NativeCivilization = { version: 1, descent, sites: [], people: [], episodes: [], practices: [], records: [], ticks: 0, replayComplete: false, notebook: [], routingMode: 'index' };
  const ctx = contextOf(descent);
  if (!ctx || descent.faults.length) return w;
  const lexicon = [...descent.lexicon];
  const nameFor = (id: string, features: string[], parents: string[]) => {
    const word = coinWord(ctx, { id, features, frequency: 0.25 }, lexicon, 40);
    lexicon.push(word);
    w.records.push({ id, parents: [...parents, word.parent.startsWith('need:') ? 'body:derived' : word.parent], step: 0,
      domain: 'usage', process: 'locally coined identifying form', parts: ['template', 'tether'], values: { distinct: word.homophone ? 0 : 1 },
      reason: 'Contrastive identification descends from held forms and bodily units; no borrowed personal or geographical names.' });
    return word.form.units.join(' ');
  };
  // Settled work gathers at standing producers first; where none survive, at recyclers or mats.
  const standing = descent.radiation.nodes.filter(n => n.extinctAt === undefined);
  const occupied = (['harvester', 'recycler', 'microbe'] as const).flatMap(k => standing.filter(n => n.niche === k)).slice(0, 3);
  if (!occupied.length || !descent.body) return w;
  for (const [i, ecology] of occupied.entries()) {
    const id = `site:${i}`, nameId = `name:${id}`;
    w.sites.push({ id, ecologyId: ecology.id, name: nameFor(nameId, ecology.parts.map(p => `part:${p}`), [ecology.id]), parentIds: [ecology.id, nameId],
      x: i === 0 ? 180 : i === 1 ? 820 : 500, y: i === 2 ? 570 : 140 });
  }
  // These are the SAME recorded proto participants, now placed where actual resource work occurs;
  // neither fictional childhoods nor book-built residents are substituted for them.
  const participants = [...new Set(descent.episodes.flatMap(e => [e.actor, e.listener]))];
  for (const [i, id] of participants.entries()) {
    const origin = descent.episodes.find(e => e.actor === id || e.listener === id), site = w.sites[i % w.sites.length];
    if (!origin || !site) continue;
    const parentIds = [origin.id, descent.body.ancestorId], nameId = `name:${id}`;
    w.people.push({ id, siteId: site.id, ancestorId: descent.body.ancestorId, originEpisodeId: origin.id,
      name: nameFor(nameId, [`participant:${origin.referent}`, `part:tether`, `site:${site.id}`], parentIds), nameParents: [nameId, ...parentIds],
      known: {}, stories: [], games: [],
      ...(descent.reproduction ? sexOfPerson(descent.reproduction, id) : {}) });
  }
  // Replay earlier contacts for their actual participants, preserving each received repair.
  for (const e of descent.episodes) {
    const actor = w.people.find(p => p.id === e.actor), listener = w.people.find(p => p.id === e.listener);
    if (actor) { actor.known[e.referent] = { form: [...e.form], receiptId: e.id }; touch(w, actor, e.referent, SAL_FIRST_); }
    if (listener) { listener.known[e.referent] = { form: [...(e.received ?? e.form)], receiptId: e.id }; touch(w, listener, e.referent, SAL_FIRST_); }
  }
  w.descent = { ...descent, lexicon };
  w.glossProfile = deriveGlossProfile(w.descent);
  w.ontology = projectNativeOntology(w, nativeConcepts(w));
  return w;
}

// ---- Concepts: what a site physically offers to be shown, named and talked about ----------------
// Engine posits (stated, not calibrated): standing lineages dwell at one site each; only extinct
// direct ancestors with structural parts (matrix or axis) leave remains in a site's ground; the last
// substrate division's patches are the ground itself; tools and the body go wherever people go.
export type ConceptKind = 'organism' | 'remains' | 'ground' | 'tool' | 'body';
export interface NativeConcept { id: string; kind: ConceptKind; features: string[]; parents: string[]; siteIds: string[]; describe: string }
export const NATIVE_CONCEPT_FLOOR = 200;

const NICHE_WORD: Record<EcologicalNode['niche'], string> = { harvester: 'standing grower', ingestor: 'roaming eater', recycler: 'decay feeder', microbe: 'living film', virus: 'copying speck' };
const traitWord = (n: EcologicalNode) => {
  const t = n.traits, pairs: [number, string][] = [[t.branching, 'branching'], [t.mobility, 'quick'], [t.size, 'large'], [t.cohesion, 'clustering'], [t.sensing, 'watchful'], [t.manipulation, 'grasping'], [t.flexibility, 'pliant']];
  return pairs.sort((a, b) => b[0] - a[0])[0]?.[1] ?? 'plain';
};
const conceptCache = new WeakMap<object, { sites: string; map: Map<string, NativeConcept> }>();
const artifactCache = new WeakMap<object, Map<string, NativeConcept>>();
export function nativeConcepts(w: NativeCivilization): Map<string, NativeConcept> {
  const base = baseConcepts(w);
  if (!w.artifacts?.length) return base;
  const hit = artifactCache.get(w.artifacts); if (hit) return hit;
  const map = new Map(base);
  for (const a of w.artifacts) map.set(a.id, { id: a.id, kind: 'tool', features: [`craft:${a.role}`, 'tool'], parents: a.materialIds, siteIds: [a.siteId], describe: a.describe });
  artifactCache.set(w.artifacts, map); return map;
}
function baseConcepts(w: NativeCivilization): Map<string, NativeConcept> {
  const key = w.descent.radiation, hit = conceptCache.get(key), sitesKey = w.sites.map(x => x.id).join('|');
  if (hit && hit.map.size && hit.sites === sitesKey) return hit.map; // a daughter settlement changes what lives where
  const map = new Map<string, NativeConcept>(), d = w.descent;
  if (!w.sites.length) return map;
  const add = (c: NativeConcept) => { const old = map.get(c.id); if (old) old.siteIds = [...new Set([...old.siteIds, ...c.siteIds])]; else map.set(c.id, c); };
  const byId = new Map(d.radiation.nodes.map(n => [n.id, n]));
  const ranges = RANGE.off ? new Map<string, string[]>() : rangesOf(w); // where each kind lives follows from where its ancestors could spread and what suits it (native-range.ts)
  const dwell = (id: string) => w.sites.find(s => s.ecologyId === id) ?? w.sites[hash(`${d.seed}:dwell:${id}`) % w.sites.length];
  for (const n of d.radiation.nodes.filter(n => n.extinctAt === undefined && n.niche !== 'virus')) {
    const where = ranges.get(n.id), site = (where?.[0] ? w.sites.find(x => x.id === where[0]) : undefined) ?? dwell(n.id), word = traitWord(n);
    if (!site) continue;
    add({ id: n.id, kind: 'organism', features: [...n.parts.map(p => `part:${p}`), `niche:${n.niche}`, `trait:${word}`], parents: n.parents, siteIds: where?.length ? where : [site.id], describe: `the ${word} ${NICHE_WORD[n.niche]}` });
    const seen = new Set<string>();
    // In the rich radiation a lineage's whole ancestry is hundreds deep; the ground gives up only its nearest dead kin (more recent bones lie nearer the surface), so a site shows a few hundred fossils, not thousands.
    for (let a = byId.get(n.parents[0] ?? ''); a && !seen.has(a.id) && (!RADIATE.rich || seen.size < 4); a = byId.get(a.parents[0] ?? '')) {
      seen.add(a.id);
      if (a.extinctAt === undefined || !(a.parts.includes('matrix') || a.parts.includes('axis'))) continue;
      add({ id: a.id, kind: 'remains', features: [...a.parts.map(p => `part:${p}`), `niche:${a.niche}`, 'remains'], parents: [a.id, n.id, ...a.parents], siteIds: [site.id],
        describe: `the remains of an older ${traitWord(a)} ${NICHE_WORD[a.niche]} in the ground, kin to ${word} things living now` });
    }
  }
  const last = globCascade(d.seed, d.pav).rounds.at(-1) ?? [];
  const med = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] ?? 0;
  const dm = med(last.map(g => g.density)), vm = med(last.map(g => g.viscosity));
  for (const g of last) {
    const heavy = g.density >= dm, slow = g.viscosity >= vm, site = w.sites[hash(`${d.seed}:ground:${g.id}`) % w.sites.length];
    if (!site) continue;
    add({ id: `ground:${g.id}`, kind: 'ground', features: [`ground:${heavy ? 'heavy' : 'light'}`, `ground:${slow ? 'slow' : 'running'}`, 'ground'], parents: [g.id, ...(g.parent ? [g.parent] : [])], siteIds: [site.id],
      describe: `${heavy ? 'heavy' : 'light'}, ${slow ? 'slow-settling' : 'running'} ground` });
  }
  const all = w.sites.map(s => s.id);
  for (const t of d.tools) add({ id: t.id, kind: 'tool', features: t.parts.map(p => `part:${p}`).concat('tool'), parents: t.parents, siteIds: all, describe: `the ${t.process}` });
  const b = d.body;
  if (b) {
    const anc = [b.ancestorId];
    add({ id: 'body:mouth', kind: 'body', features: ['body', `mouth:${b.mouth}`], parents: anc, siteIds: all, describe: `our ${b.mouth === 'teeth' ? 'toothed mouth' : b.mouth}` });
    add({ id: 'body:rearing', kind: 'body', features: ['body', `rearing:${b.rearing}`], parents: anc, siteIds: all, describe: `how our young are fed (${b.rearing})` });
    if (b.hands) add({ id: 'body:hands', kind: 'body', features: ['body', 'part:tether', 'hands'], parents: anc, siteIds: all, describe: 'our hands' });
    const rp = d.reproduction;
    if (rp) add({ id: 'body:reproduction', kind: 'body', features: ['body', `reproduction:${rp.mode}`], parents: anc, siteIds: all,
      describe: rp.mode === 'clonal' ? 'how we come to be: each of us is a copy of one, and differs only where a copy slipped' : rp.mode === 'sexual' ? 'how we come to be: two sexes, each of us born of both' : 'how we come to be: some of us born of two sexes, some copies of one, a third kind' });
    for (const c of b.channels) add({ id: `body:channel:${c}`, kind: 'body', features: ['body', `channel:${c}`], parents: anc, siteIds: all, describe: `making signs by ${c}` });
  }
  conceptCache.set(key, { sites: sitesKey, map });
  return map;
}
const siteCache = new WeakMap<Map<string, NativeConcept>, Map<string, string[]>>();
const conceptsAt = (concepts: Map<string, NativeConcept>, siteId: string) => {
  let per = siteCache.get(concepts);
  if (!per) { per = new Map(); siteCache.set(concepts, per); }
  const hit = per.get(siteId); if (hit) return hit;
  const ids = [...concepts.values()].filter(c => c.siteIds.includes(siteId)).map(c => c.id); per.set(siteId, ids); return ids;
};
/** Organisms that live at a site by name but cannot be found there now, because what they live on has run out (plants for growers, grazing for eaters). The only thing in the world that is present one day and missing the next. */
const goneAt = (w: NativeCivilization, concepts: Map<string, NativeConcept>, siteId: string, ids: string[]) => {
  const e = w.eco?.sites[siteId]; if (!e) return [];
  return ids.filter(id => { const c = concepts.get(id); if (c?.kind !== 'organism') return false; return c.features.includes('niche:harvester') ? e.plants < GONE_PLANTS : c.features.includes('niche:ingestor') ? e.herb < GONE_HERB : false; });
};
const GONE_PLANTS = 0.12, GONE_HERB = 0.1;
const storyReferent = (w: NativeCivilization, s: NativeStory, index?: Map<string, NativeReceipt>) => s.referent ?? (index?.get(s.episodeId) ?? w.episodes.find(e => e.id === s.episodeId))?.referent;

/** Things this person can tell a story about: a known form plus at least one remembered contact or telling about it. */
export function personConcepts(w: NativeCivilization, p: NativePerson) {
  const index = new Map(w.episodes.map(e => [e.id, e]));
  const told = new Set(p.stories.map(s => storyReferent(w, s, index)).filter((x): x is string => !!x));
  return Object.keys(p.known).filter(k => told.has(k));
}

export function stepNativeCivilization(input: NativeCivilization): NativeCivilization { return growNativeCivilization(input, 1); }

function cloneRegard(regard: NonNullable<NativePerson['regard']>): NonNullable<NativePerson['regard']> {
  return Object.fromEntries(Object.entries(regard).map(([id, view]) => [id, {
    ...view, est: { ...view.est }, why: view.why.map(episode => ({ ...episode, ...(episode.add ? { add: [...episode.add] } : {}) })),
  }]));
}

export function cloneNativeReasonSpace(space: import('./native-reasons').NativeReasonSpace): import('./native-reasons').NativeReasonSpace {
  const snapshot = (value: import('./native-reasons').ReasonSnapshot) => ({
    ...value, values: { ...value.values }, affect: { ...value.affect }, sourceIds: [...value.sourceIds],
  });
  return {
    ...space,
    perspectives: space.perspectives.map(p => ({
      ...p, target: { ...p.target }, values: { ...p.values }, affect: { ...p.affect }, sourceIds: [...p.sourceIds],
      ...(p.previous ? { previous: snapshot(p.previous) } : {}),
    })),
    links: space.links.map(link => ({ ...link, from: { ...link.from }, to: { ...link.to }, sourceIds: [...link.sourceIds] })),
    ...(space.dialogue ? { dialogue: space.dialogue.map(act => ({ ...act, topic: { ...act.topic }, sourceIds: [...act.sourceIds] })) } : {}),
    ...(space.abstractions ? { abstractions: space.abstractions.map(item => ({ ...item, members: [...item.members], values: { ...item.values }, sourceIds: [...item.sourceIds], evidenceClusters: [...item.evidenceClusters] })) } : {}),
    ...(space.principles ? { principles: space.principles.map(item => ({ ...item, topic: { ...item.topic }, sourceIds: [...item.sourceIds], evidenceClusters: [...item.evidenceClusters] })) } : {}),
    ...(space.contradictions ? { contradictions: space.contradictions.map(item => ({ ...item, topic: { ...item.topic }, supportSourceIds: [...item.supportSourceIds], opposeSourceIds: [...item.opposeSourceIds], ...(item.revisionIds ? { revisionIds: [...item.revisionIds] } : {}) })) } : {}),
    ...(space.revisions ? { revisions: space.revisions.map(item => ({ ...item, topic: { ...item.topic }, from: snapshot(item.from), to: snapshot(item.to), sourceIds: [...item.sourceIds] })) } : {}),
    ...(space.attributions ? { attributions: space.attributions.map(item => ({ ...item, topic: { ...item.topic }, sourceIds: [...item.sourceIds] })) } : {}),
  };
}

/** Contacts per tick (default off). One contact a tick means that, as a place fills, each person is met less often and births stay flat however many there are. On, a tick holds one contact per `N0` living people (at most `MAX`), so a person's contacts per unit of time stay about what they are in a world of N0; the clock, ageing and the ecology still run once per tick. MAX is the cost guard. */
export const SCALE = { on: false, N0: 24, MAX: 6 };
/** Advance `ticks` contacts on one working copy (the input is never mutated). */
export function growNativeCivilization(input: NativeCivilization, ticks: number, project = true): NativeCivilization {
  const ctx = contextOf(input.descent), body = input.descent.body;
  if (!ctx || !body || input.people.length < 2 || !input.sites.length) return input;
  const w: NativeCivilization = { ...input, sites: input.sites.map(s => ({ ...s })), descent: { ...input.descent, lexicon: [...input.descent.lexicon] },
    people: input.people.map(p => ({ ...p, ...(p.reasons ? { reasons: cloneNativeReasonSpace(p.reasons) } : {}), ...(p.tech ? { tech: p.tech.map(t => ({ ...t, form: { ...t.form } })) } : {}), ...(p.tr ? { tr: { ...p.tr, ...(p.tr.last ? { last: { ...p.tr.last } } : {}), ...(p.tr.mourned ? { mourned: [...p.tr.mourned] } : {}) } } : {}), ...(p.learnt ? { learnt: { ...p.learnt } } : {}), ...(p.mem ? { mem: cloneMem(p.mem)! } : {}), ...(p.grudge ? { grudge: { ...p.grudge } } : {}), ...(p.hurt ? { hurt: { ...p.hurt } } : {}), ...(p.fame !== undefined ? { fame: p.fame } : {}), ...(p.prefs ? { prefs: [...p.prefs] } : {}), ...(p.fameAt !== undefined ? { fameAt: p.fameAt } : {}), ...(p.audience ? { audience: { ...p.audience } } : {}), ...(p.lean ? { lean: { ...p.lean } } : {}), ...(p.bent ? { bent: { ...p.bent } } : {}), ...(p.persona ? { persona: { ...p.persona } } : {}), ...(p.interest ? { interest: { ...p.interest } } : {}), ...(p.strain ? { strain: p.strain } : {}), ...(p.feel ? { feel: { threat: { ...p.feel.threat }, prospect: { ...p.feel.prospect }, bid: { ...p.feel.bid } } } : {}), ...(p.feelLast ? { feelLast: { ...p.feelLast } } : {}), ...(p.timid !== undefined ? { timid: p.timid } : {}), ...(p.dread !== undefined ? { dread: p.dread } : {}), ...(p.seen !== undefined ? { seen: { ...p.seen } } : {}), ...(p.seenAt !== undefined ? { seenAt: p.seenAt } : {}), ...(p.days ? { days: { ...p.days } } : {}), ...(p.levied ? { levied: { ...p.levied } } : {}), ...(p.taken ? { taken: p.taken } : {}), ...(p.owes ? { owes: { ...p.owes } } : {}), ...(p.taste ? { taste: { ...p.taste } } : {}), ...(p.lore ? { lore: Object.fromEntries(Object.entries(p.lore).map(([k, v]) => [k, v.map(d => ({ ...d, f: { ...d.f }, parts: d.parts.map(a => ({ ...a, f: { ...a.f } })), ...(d.hands ? { hands: [...d.hands] } : {}) }))])) } : {}), ...(p.hiredBy ? { hiredBy: p.hiredBy } : {}), ...(p.bent ? { bent: { ...p.bent } } : {}), ...(p.regard ? { regard: cloneRegard(p.regard) } : {}), ...(p.looks !== undefined ? { looks: p.looks } : {}), ...(p.dayRing ? { dayRing: p.dayRing.map(x => ({ ...x })) } : {}), ...(p.heard ? { heard: Object.fromEntries(Object.entries(p.heard).map(([k, v]) => [k, { ...v }])) } : {}), ...(p.slots ? { slots: Object.fromEntries(Object.entries(p.slots).map(([k, v]) => [k, { f: [...v.f], ref: v.ref }])) } : {}), ...(p.legs ? { legs: Object.fromEntries(Object.entries(p.legs).map(([k, v]) => [k, { ...v }])) } : {}), ...(p.trail ? { trail: [...p.trail] } : {}), ...(p.taste ? { taste: { ...p.taste } } : {}), ...(p.hadAt ? { hadAt: { ...p.hadAt } } : {}), ...(p.sent ? { sent: { ...p.sent } } : {}), ...(p.firsts ? { firsts: [...p.firsts] } : {}), ...(p.lensLog ? { lensLog: [...p.lensLog] } : {}), ...(p.lessons ? { lessons: Object.fromEntries(Object.entries(p.lessons).map(([k, v]) => [k, { ...v }])) } : {}), ...(p.lastMeal ? { lastMeal: Object.fromEntries(Object.entries(p.lastMeal).map(([k, v]) => [k, { ...v }])) } : {}), ...(p.ledger ? { ledger: cloneLedger(p.ledger) } : {}), ...(p.use ? { use: Object.fromEntries(Object.entries(p.use).map(([k, x]) => [k, { ...x }])) } : {}), ...(p.prep ? { prep: Object.fromEntries(Object.entries(p.prep).map(([k, s]) => [k, { ...s }])) } : {}), ...(p.order ? { order: { ...p.order } } : {}), ...(p.telling ? { telling: Object.fromEntries(Object.entries(p.telling).map(([k, g]) => [k, { ...g }])) } : {}), ...(p.disc ? { disc: Object.fromEntries(Object.entries(p.disc).map(([k, g]) => [k, { ...g }])) } : {}), ...(p.expect ? { expect: Object.fromEntries(Object.entries(p.expect).map(([k, e]) => [k, { ...e }])) } : {}), ...(p.broke ? { broke: { ...p.broke } } : {}), ...(p.neg ? { neg: { ...p.neg } } : {}),  ...(p.texts ? { texts: [...p.texts] } : {}), ...(p.skills ? { skills: [...p.skills] } : {}), ...(p.reading ? { reading: Object.fromEntries(Object.entries(p.reading).map(([k, v]) => [k, { ...v }])) } : {}), ...(p.canon ? { canon: { ...p.canon } } : {}), ...(p.argue ? { argue: Object.fromEntries(Object.entries(p.argue).map(([k, g]) => [k, { ...g }])) } : {}), ...(p.genes ? { genes: [...p.genes] } : {}), ...(p.groom ? { groom: { ...p.groom } } : {}), ...(p.names ? { names: [...p.names] } : {}), ...(p.plastic ? { plastic: [...p.plastic] } : {}), known: { ...p.known }, ...(p.markers ? { markers: Object.fromEntries(Object.entries(p.markers).map(([k, m]) => [k, { ...m }])) } : {}), ...(p.compounds ? { compounds: Object.fromEntries(Object.entries(p.compounds).map(([k, c]) => [k, { ...c, form: [...c.form] }])) } : {}), stories: [...p.stories], games: [...p.games], posits: [...(p.posits ?? [])], etiologies: [...(p.etiologies ?? [])], ...(p.rehearsed ? { rehearsed: { ...p.rehearsed } } : {}) })),
    episodes: [...input.episodes], practices: input.practices.map(g => ({ ...g, usages: [...g.usages] })), records: [...input.records],
    ...(input.techSite ? { techSite: Object.fromEntries(Object.entries(input.techSite).map(([k, v]) => [k, { ...v }])) } : {}),
    bonds: (input.bonds ?? []).map(b => ({ ...b })), affinity: { ...(input.affinity ?? {}) }, takings: [...(input.takings ?? [])], demands: (input.demands ?? []).map(d => ({ ...d })), uses: (input.uses ?? []).map(a => ({ ...a, keepers: [...a.keepers] })), things: (input.things ?? []).map(t => ({ ...t, log: t.log.map(e => ({ ...e })) })), lifeEvents: [...(input.lifeEvents ?? [])], utterances: [...(input.utterances ?? [])], ...(input.codex ? { codex: input.codex.map(t => ({ ...t })) } : {}), ...(input.rules ? { rules: input.rules.map(x => ({ ...x, ...(x.excused ? { excused: { ...x.excused } } : {}) })) } : {}), ...(input.inputs ? { inputs: input.inputs.map(x => [...x]) } : {}), ...(input.themes ? { themes: input.themes.map(t => ({ ...t })) } : {}), ...(input.inscribed ? { inscribed: structuredClone(input.inscribed) } : {}), ...(input.gatherings ? { gatherings: input.gatherings.map(g => ({ ...g, why: [...g.why], attendees: [...g.attendees] })) } : {}), ...(input.curated ? { curated: Object.fromEntries(Object.entries(input.curated).map(([k, v]) => [k, v.map(e => ({ ...e }))])) } : {}), ...(input.eco ? { eco: cloneEco(input.eco), flora: cloneFlora(input.flora), shelters: cloneShelters(input.shelters)! } : {}), ...(input.ways ? { ways: input.ways.map(x => ({ ...x, holders: { ...x.holders } })) } : {}), ...(input.mores ? { mores: cloneMores(input.mores)! } : {}), ...(input.works ? { works: cloneWorks(input.works)! } : {}), ...(input.property ? { property: cloneProperty(input.property), hosting: cloneHosting(input.hosting)! } : {}), ...(input.fixations ? { fixations: cloneFixations(input.fixations)! } : {}), ...(input.trust ? { trust: Object.fromEntries(Object.entries(input.trust).map(([k, v]) => [k, { ...v }])) } : {}), ...(input.followings ? { followings: input.followings.map(f => ({ ...f, basis: [...f.basis], followers: { ...f.followers } })) } : {}), ...(input.philosophyAt !== undefined ? { philosophyAt: input.philosophyAt } : {}), ...(input.keeps ? { keeps: input.keeps.map(k => ({ ...k, readers: { ...k.readers } })) } : {}), ...(input.slotsLast !== undefined ? { slotsLast: input.slotsLast } : {}), ...(input.counting ? { counting: { base: input.counting.base, words: Object.fromEntries(Object.entries(input.counting.words).map(([k, v]) => [k, { ...v, units: [...v.units] }])), ...(input.counting.tally ? { tally: { ...input.counting.tally, holders: { ...input.counting.tally.holders } } } : {}) } } : {}) };
  const index = new Map(w.episodes.map(e => [e.id, e]));
  const words = new Map(w.descent.lexicon.map(l => [l.referent, l]));
  const concepts = nativeConcepts(w);
  const routing = w.routingMode === 'index' ? new ConsultationIndex(w.episodes) : undefined;
  for (let i = 0; i < ticks; i++) { const per = SCALE.on ? Math.max(1, Math.min(SCALE.MAX, Math.round(w.people.filter(p => p.diedAt === undefined).length / SCALE.N0))) : 1; for (let k = 0; k < per; k++) advance(w, ctx, body, index, words, concepts, routing, k, per); compactDead(w); }
  if ((w.inputs?.length ?? 0) > INSCRIBE_AT) inscribe(w, w.ticks - INSCRIBE_KEEP); // a long span is folded into its people; only the recent log is kept
  w.glossProfile ??= deriveGlossProfile(w.descent);
  // The live generator grows two contacts per paint. Project only at readiness checkpoints,
  // keeping the complete source receipts rather than rebuilding thousands of nodes per paint.
  if (project && Math.floor(w.ticks / 64) !== Math.floor(input.ticks / 64)) w.ontology = projectNativeOntology(w, concepts);
  return w;
}

/** Grow in chunks until every inhabitant is ready or `maxTicks` contacts have happened. */
export function growUntilReady(input: NativeCivilization, maxTicks: number, chunk = 64, opts: { theories?: boolean } = {}) {
  let w = input;
  for (let done = 0; done < maxTicks && !nativeReadiness(w, opts).ready; done += chunk) {
    const next = growNativeCivilization(w, Math.min(chunk, maxTicks - done));
    if (next === w) break; w = next;
  }
  return w;
}

function advance(w: NativeCivilization, ctx: LexiconContext, body: NonNullable<DescentWorld['body']>, index: Map<string, NativeReceipt>, words: Map<string, NativeCivilization['descent']['lexicon'][number]>, concepts: Map<string, NativeConcept>, routing?: ConsultationIndex, sub = 0, per = 1) {
  if (!sub) { w.ticks++; foundDaughterSites(w, ctx); }
  const r = rng(hash(`${w.descent.seed}:native:${w.ticks}${sub ? `.${sub}` : ''}`));
  const pick = <T,>(xs: T[]) => xs[Math.floor(r() * xs.length)];
  // Rotate initiators. A partner is co-present: at home, or where the actor has walked to.
  const alive = w.people.filter(p => p.diedAt === undefined);
  const actor = alive[((w.ticks - 1) * per + sub) % alive.length];
  if (!actor) return;
  // A hungry actor, for whom another site has more room per head, goes there far more often (native-power.ts); otherwise as before.
  const drive0 = hungerDrive(w, actor, id => capacityOf(w, id, dayOf(w))), trips = TRAVEL.on ? new Map(w.sites.filter(s => s.id !== actor.siteId).map(s => [s.id, trip(w, actor.siteId, s.id)])) : undefined;
  // TRAVEL: a site the people's own bodies cannot reach is not somewhere to go, and a long detour makes a visit proportionally less likely.
  const drive = trips && drive0.to && !trips.get(drive0.to)?.reachable ? { ...drive0, to: undefined, chance: 0 } as unknown as typeof drive0 : drive0, others = w.sites.filter(s => s.id !== actor.siteId && (!trips || trips.get(s.id)?.reachable));
  const ease0 = trips && others.length ? others.reduce((a, s) => a + 1 / trips.get(s.id)!.detour, 0) / others.length : 1, ease = TRAILS.on && others.length ? ease0 * others.reduce((a, s) => a + deterrence(actor, actor.siteId, s.id), 0) / others.length : ease0;
  stepTaste(w, actor, r);
  let why: { why: string; ref?: string } | undefined;
  const errand = ERRAND.on && !(drive.to && drive.chance > 0) ? (d: number) => { const x = errandOf(w, actor, others, d); if (x) why = { why: x.why, ...(x.ref ? { ref: x.ref } : {}) }; return x ? w.sites.find(s => s.id === x.id) : undefined; } : undefined;
  const sentTo = TASTE.on && actor.sent ? w.sites.find(s => s.id === actor.sent!.site && s.id !== actor.siteId) : undefined;
  const away = w.sites.length > 1 && (sentTo || r() < Math.max(0.12 * travelFactor(w, actor) * ease, drive.chance)) ? (sentTo ? (why = { why: 'sent', ref: actor.sent!.by }, sentTo) : drive.to && drive.chance > 0 ? (why = { why: 'food' }, w.sites.find(s => s.id === drive.to)) : errand ? errand(r()) : pick(others)) : undefined;
  const site = away ?? w.sites.find(s => s.id === actor.siteId);
  if (!site) return;
  if (TRAILS.on && away) walkLeg(w, actor, actor.siteId, away.id, r);
  const candidates = alive.filter(p => p.id !== actor.id && p.siteId === site.id);
  // One draw in either mode preserves the old stream's draw count; exploration never turns off.
  const draw = r(), choice = routing?.choose(w, actor, candidates, draw);
  const listener = routing ? choice?.person : candidates[Math.floor(draw * candidates.length)];
  if (!listener) return;
  if (HOSTING.on && away) receive(w, actor, listener, site.id);
  // What is physically here to be shown. Teaching what the actor already holds, finding something
  // neither has named, or working again on familiar things -- all limited to what is present.
  const env = conceptsAt(concepts, site.id).length ? conceptsAt(concepts, site.id) : [site.ecologyId, ...w.descent.tools.map(t => t.id)];
  const soft = scaffoldCalibration(w.descent).soft;
  // Who is here and where this is can be named too: the words coined for each person at birth and for each place at the founding are what the people come to use, by being shown, like any other.
  const lexOf = (id: string) => words.get(id) ?? (() => { const l = w.descent.lexicon.find(x => x.referent === id); if (l) words.set(id, l); return l; })();
  const scene = namingFlags.persons ? [...env, ...alive.filter(p => p.siteId === site.id).map(p => `name:${p.id}`).filter(id => lexOf(id)), ...(lexOf(`name:${site.id}`) ? [`name:${site.id}`] : [])] : env;
  const teach = scene.filter(k => actor.known[k] && !listener.known[k]), novel = scene.filter(k => !actor.known[k]), roll = r();
  // Telos guides only a tied choice among already-present concepts, never spawning a tool or
  // institution. Every selected thing is still encountered, learned and tested forward.
  const materials = env.filter(k => concepts.get(k)?.kind === 'tool' || concepts.get(k)?.kind === 'ground');
  const referentPool = soft.materialAttention > 0.5 && materials.length && r() < 0.1 ? materials : scene;
  const L0 = lensOf(w, actor), cur = curiosity(L0.openness, L0.security, (actor.store ?? 0) >= HUNGRY_BELOW);
  const importance = IMPORT.on ? (k: string) => IMPORT.W * importanceOf(w, k) : undefined;
  const referent = (roll < 0.4 + (soft.retentionAttention - 0.5) - CURIOUS.teach * cur && teach.length ? pickWorthy(teach, actor, r(), 0, importance) : roll < 0.78 + CURIOUS.novel * cur && novel.length ? pickWorthy(novel, actor, r(), cur, importance) : pickWorthy(referentPool, actor, r(), 0, importance)) ?? site.ecologyId;
  const id = sub ? `contact:${w.ticks}.${sub}` : `contact:${w.ticks}`;
  let word = words.get(referent);
  if (!word) {
    // First demonstration: the form is coined now, from the language already held.
    const c = concepts.get(referent);
    const coined = coinWord(ctx, { id: referent, features: c?.features ?? [`thing:${referent}`], frequency: 0.2 }, w.descent.lexicon, 8, howNamed(w, referent));
    // Only kept divisions are this word's descent; dropped trial forms are not saved with the world.
    word = { ...coined, trace: coined.trace.filter(d => d.kept) };
    w.descent.lexicon.push(word); words.set(referent, word);
    w.records.push({ id: `coined:${referent}`, parents: [referent, id, ...(word.parent.startsWith('need:') ? [] : [word.parent])], step: w.ticks, domain: 'usage', process: word.how === 'compound' ? 'form coined at first demonstration, as a compound of two words held' : 'form coined at first demonstration',
      parts: ['template', 'tether'], values: { distinct: word.homophone ? 0 : 1 }, reason: 'A co-present demonstration needs a contrastive form; it is copied and varied from the most related held word.' });
  }
  const tool = w.descent.tools.find(t => t.id === referent);
  // What has faded below a person's floor is no longer theirs to say or to check against.
  const recent = w.episodes.slice(-3).map(x => x.referent);
  recallOrForget(w, actor, referent, recent); recallOrForget(w, listener, referent, recent);
  const own = actor.known[referent], expected = listener.known[referent];
  // Direct demonstration licenses first learning: physical handling, not an omniscient teacher.
  const form = [...(own?.form ?? word.form.units)], pool = channelUnits(body, word.form.channel);
  const received = [...form];
  if (r() < 0.18 && pool.length > 1) received[Math.floor(r() * received.length)] = pool[Math.floor(r() * pool.length)] ?? received[0] ?? '';
  const repeated = form.join('|') === expected?.form.join('|');
  const prior = w.practices.filter(g => g.referent === referent && actor.games.includes(g.id));
  // A copying slip is sometimes retained for repeatability after participants can already work
  // together. The new criterion descends from an actual failed/changed form, not a game catalogue.
  const playful = prior.some(g => g.successes >= 2) && (received.join('|') !== form.join('|') || prior.some(g => g.criterion === 'repetition') || (soft.repetitionAttention > 0.5 && r() < soft.repetitionAttention - 0.5));
  const criterion = playful ? 'repetition' as const : 'outcome' as const;
  let practice = prior.find(g => g.criterion === criterion);
  if (!practice) {
    practice = { id: `practice:${w.practices.length}`, referent, parentIds: [referent, id, ...(prior.at(-1) ? [prior.at(-1)?.id ?? ''] : [])],
      sequence: [...(playful ? received : form)], criterion, usages: [], successes: 0 };
    w.practices.push(practice);
  }
  const success = criterion === 'repetition' ? expected?.form.join('|') === practice.sequence.join('|') : repeated;
  const effort = 1 / (1 + practice.successes * 0.15), outcome = success && !playful && !referent.startsWith('name:') ? (tool?.values['yield'] ?? 0.3) : 0; // naming a person or a place is not work
  const parentIds = [referent, site.ecologyId, actor.originEpisodeId, listener.originEpisodeId, ...(own ? [own.receiptId] : []), ...(expected ? [expected.receiptId] : [])];
  const e: NativeReceipt = { id, tick: w.ticks, actor: actor.id, listener: listener.id, referent, gameId: practice.id, parentIds: [...new Set(parentIds)],
    form, received, success: !!success, effort, response: playful ? 'repeat' : success ? 'coordinate' : 'repair', outcome, siteId: site.id, ...(expected ? { expectedId: expected.receiptId, mismatch: expected.form.join('|') !== form.join('|') } : {}), ...(choice ? { routing: choice.evidence } : {}), ...(away ? { visitSiteId: away.id, ...(why ? { visitWhy: why.why, ...(why.ref ? { visitRef: why.ref } : {}) } : {}) } : {}) };
  if (away) arrived(w, actor, away.id);
  w.episodes.push(e); index.set(id, e); practice.usages.push(id); if (success) practice.successes++;
  routing?.observe(e);
  const taught = playful ? practice.sequence : form;
  const au = actor.known[referent]?.uses, lu = listener.known[referent]?.uses;
  actor.known[referent] = { form: [...taught], receiptId: id, ...(au ? { uses: au } : {}) };
  listener.known[referent] = { form: [...(playful ? taught : received)], receiptId: id, ...(lu ? { uses: lu } : {}) };
  { const sal = !own ? SAL_FIRST_ : e.mismatch ? SAL_MISREAD_ : SAL_PLAIN_; touch(w, actor, referent, sal); touch(w, listener, referent, !expected ? SAL_FIRST_ : sal); for (const c of recent) if (c !== referent) { link(actor, referent, c); link(listener, referent, c); } }
  for (const p of [actor, listener]) {
    if (!p.games.includes(practice.id)) p.games.push(practice.id);
    p.stories.push({ id: `${id}:${p.id}`, episodeId: id, fromId: p.id, parentIds, kind: 'witnessed', retainedForm: [...(p === actor ? form : received)], explanationHeld: !playful, referent });
    // Actual telling of one earlier contact to the present partner, preferring something the hearer
    // has never met; the hearer learns the told form, and old forms can survive the reason.
    const hearer = p === actor ? listener : actor;
    const older = p.stories.filter(s => s.episodeId !== id && s.kind === 'witnessed');
    const unheard = older.filter(s => { const k = storyReferent(w, s, index); return k && !hearer.known[k]; });
    const story = pick(unheard.length && r() < 0.7 ? unheard : older);
    if (story && !hearer.stories.some(s => s.parentIds.includes(story.id))) {
      const k = storyReferent(w, story, index);
      hearer.stories.push({ ...story, id: `telling:${id}:${story.id}`, fromId: p.id, kind: 'received', parentIds: [story.id, id], explanationHeld: story.explanationHeld && r() > 0.25, ...(k ? { referent: k } : {}) });
      if (k && !hearer.known[k]) { hearer.known[k] = { form: [...story.retainedForm], receiptId: id, heard: true }; touch(w, hearer, k, SAL_FIRST_); }
    }
  }
  const seen = pickWitnesses(w, e, alive, site.id); if (seen.length) e.witnesses = seen;
  addMinds(w, e, actor, listener, expected, site.ecologyId, index);
  kinStep(w, ctx, actor.id, listener.id, e, r);
  const kindOf = new Map([...concepts].map(([k, c]) => [k, c.kind] as [string, string])); for (const k of scene) if (k.startsWith('name:')) kindOf.set(k, k.startsWith('name:site') ? 'place' : 'person');
  const gone = goneAt(w, concepts, site.id, env);
  const fare = env.filter(k => !gone.includes(k) && (concepts.get(k)?.features.includes('niche:harvester') || concepts.get(k)?.features.includes('niche:ingestor')));
  speak(w, actor, listener, e, gone.length ? env.filter(k => !gone.includes(k)) : env, kindOf, gone, fare);
  if (DISCOURSE.on) converse(w, actor, listener, rng(hash(`${w.descent.seed}:disc:${w.ticks}`)));
  // A person notes what she could see: in the rich radiation that leaves out the microbes and viruses of the same site (one world's ledgers held 3,656 such entries per person, 27 MB).
  sense(w, site.id, RADIATE.rich ? scene.filter(k => { const f = concepts.get(k)?.features; return !(f?.includes('niche:microbe') || f?.includes('niche:virus')); }) : scene, gone, fare, e);
  codex(w, actor, listener, e, kindOf);
  warn(w, actor, listener, e); warn(w, listener, actor, e);
  innerLife(w, actor, index); innerLife(w, listener, index);
  w.records.push({ id, parents: e.parentIds, step: w.ticks, domain: 'usage', process: e.response === 'repeat' ? 'a changed form retained in shared repetition' : e.success ? 'coordinated local material work' : 'material work interrupted; overt repair',
    parts: tool?.parts ?? ['template', 'matrix'], values: { success: e.success ? 1 : 0, effort, outcome }, reason: 'Two recorded co-present participants act on a descended material or organism; each learns and remembers their own contact.' });
}

const teacherOf = (w: NativeCivilization, receiptId: string, learner: string) => {
  const r = w.episodes.find(x => x.id === receiptId) ?? w.descent.episodes.find(x => x.id === receiptId);
  return r ? (r.actor === learner ? r.listener : r.actor) : undefined;
};
/** Public behaviour → posits about others → learned self-ascription → etiologies for orphaned forms. */
function addMinds(w: NativeCivilization, e: NativeReceipt, actor: NativePerson, listener: NativePerson, expected: { form: string[]; receiptId: string } | undefined, ecologyId: string, index: Map<string, NativeReceipt>) {
  const posit = (holder: NativePerson, about: NativePerson, state: PositState, grounds: string[], teacherId?: string) => {
    const list = holder.posits ?? (holder.posits = []);
    list.push({ id: `posit:${e.id}:${holder.id}:${about.id}`, aboutId: about.id, state, episodeId: e.id, grounds: [...new Set([e.id, ...grounds])], ...(teacherId ? { teacherId } : {}) });
  };
  const earlierFailures = w.episodes.filter(x => x.id !== e.id && !x.success && x.referent === e.referent && [x.actor, x.listener].includes(actor.id) && [x.actor, x.listener].includes(listener.id)).map(x => x.id);
  if (e.response === 'repair') {
    // The actor sees only a mismatched answer; the listener's earlier teacher is evidence only when a prior receipt exists.
    const prior = expected && expected.form.join('|') !== e.form.join('|') ? expected.receiptId : undefined;
    if (prior) posit(actor, listener, 'kept-other-way', [prior], teacherOf(w, prior, listener.id)); else posit(actor, listener, 'unattending', []);
    // Self-report is learned: a listener who already ascribes inattention to others may now say it of themselves.
    const learned = (listener.posits ?? []).filter(p => p.aboutId !== listener.id && (p.state === 'unattending' || p.state === 'kept-other-way'));
    const own = expected && expected.form.join('|') !== e.form.join('|');
    const st = own && learned.some(p => p.state === 'kept-other-way') ? 'kept-other-way' as const : learned.some(p => p.state === 'unattending') ? 'unattending' as const : undefined;
    if (st) posit(listener, listener, st, learned.filter(p => p.state === st).map(p => p.episodeId));
  } else if (e.response === 'coordinate') {
    if (earlierFailures.length) { posit(actor, listener, 'came-to-trust', earlierFailures); posit(listener, actor, 'came-to-trust', earlierFailures); }
    else posit(listener, actor, 'knows-the-work', []);
  } else posit(listener, actor, 'delights', [e.gameId]);
  // Those who saw it form their own belief about the one who acted or failed (the same readings as the partners', from outside).
  for (const id of e.witnesses ?? []) {
    const wit = w.people.find(q => q.id === id), about = e.response === 'repair' ? listener : actor; if (!wit) continue;
    posit(wit, about, e.response === 'repair' ? (e.mismatch ? 'kept-other-way' : 'unattending') : e.response === 'coordinate' ? 'knows-the-work' : 'delights', []);
    noteLife(w, 'witness', wit, 1, about.id, e.id);
  }
  // Forms outlive reasons: whoever holds a reasonless story or a repetition game invents a cause from what they actually know.
  const game = w.practices.find(g => g.id === e.gameId);
  for (const p of [actor, listener]) {
    const orphan = p.stories.find(s => !s.explanationHeld && index.get(s.episodeId)?.gameId === e.gameId);
    // Someone who keeps a use of this kind has a reason to hand: who found it, and where (native-uses.ts); that is a second source of reasons beside orphaned forms.
    const kept = game ? (w.uses ?? []).filter(x => x.ref === game.referent && x.keepers.includes(p.id)) : [];
    if (!game || (!orphan && !kept.length && !(game.criterion === 'repetition' && game.successes >= 3))) continue;
    const list = p.etiologies ?? (p.etiologies = []);
    if (list.some(x => x.practiceId === game.id)) continue;
    const teller = orphan && orphan.fromId !== p.id ? orphan.fromId : undefined;
    const options: NativeEtiology['causeKind'][] = [...(teller ? ['teller' as const] : []), ...(kept.length ? ['finder' as const] : []), 'organism', ...(w.descent.tools.some(t => t.id === game.referent) ? ['material' as const] : [])];
    // Milestone telos (philosophy): the choice of folk reason is underdetermined, so it leans toward a reason others do not hold, which is
    // what lets a dispute, and then the weighing of reasons, begin. Six times in ten when such a reason exists; history still decides who hears whom.
    const held = new Set(w.people.filter(q => q.id !== p.id).flatMap(q => (q.etiologies ?? []).filter(x => x.practiceId === game.id).map(x => x.causeKind)));
    const unlike = options.filter(o => !held.has(o)), h0 = hash(`${w.descent.seed}:etiology:${p.id}:${game.id}`);
    const kind = (held.size && unlike.length && h0 % 10 < 6 ? unlike[h0 % unlike.length] : options[h0 % options.length]) ?? 'organism';
    list.push({ id: `etiology:${p.id}:${game.id}`, practiceId: game.id, causeKind: kind, causeId: kind === 'teller' ? teller ?? '' : kind === 'finder' ? kept[h0 % kept.length]!.id : kind === 'organism' ? ecologyId : game.referent,
      grounds: [...new Set([e.id, ...(orphan ? [orphan.episodeId] : []), ...game.usages.slice(0, 3)])] });
  }
}

/** Ticks a world is given to produce competing theories before it is admitted without them (engine posit). Measured on 10 worlds with the agent layer: rival schools stood in 3/10 at 7000 ticks, 9/10 about 3500 ticks later and 10/10 about 7000 later, so the patience is twice the old one. */
export const THEORY_PATIENCE = 14000;
export function nativeReadiness(w: NativeCivilization, opts: { theories?: boolean; quick?: boolean } = {}) {
  const reasons: string[] = [];
  if (w.descent.faults.length) reasons.push(...w.descent.faults);
  if (!w.descent.body?.settled || !w.descent.signals) reasons.push('A descended body with working signals is required.');
  if (!w.people.length || !w.sites.length) reasons.push('No inhabited resource sites formed.');
  const names = [...w.people.map(p => p.name), ...w.sites.map(s => s.name)];
  if (new Set(names).size !== names.length) reasons.push('Identifying forms have not differentiated.');
  const ids = new Set(w.episodes.map(e => e.id));
  // Children born during the growth are still learning; the founders carry the readiness tests.
  const adults = w.people.filter(p => p.bornAt === undefined && p.diedAt === undefined);
  const unready = adults.filter(p => p.stories.filter(s => ids.has(s.episodeId)).length < 3 || p.games.filter(id => w.practices.some(g => g.id === id && g.successes >= 2 && g.usages.some(e => w.episodes.some(x => x.id === e && (x.actor === p.id || x.listener === p.id))))).length < 2);
  const minds = adults.filter(p => !unready.includes(p) && (
    (p.posits ?? []).filter(x => x.aboutId !== p.id).length < 2 || !p.stories.some(s => s.kind === 'received') || !(p.etiologies ?? []).length));
  if (unready.length) reasons.push(`${unready.length} inhabitants are still acquiring individual accounts and practiced games.`);
  if (minds.length) reasons.push(`${minds.length} inhabitants have not yet formed beliefs about others, heard stories and explanations for inherited forms.`);
  unready.push(...minds);
  // Hundreds of things each person can tell about: only things they met or were told of.
  const offered = nativeConcepts(w).size;
  if (w.people.length && offered < NATIVE_CONCEPT_FLOOR) reasons.push(`This world offers only ${offered} things to be shown and named.`);
  const index = new Map(w.episodes.map(e => [e.id, e]));
  const thin = adults.filter(p => !unready.includes(p) && (() => { const told = new Set(p.stories.map(s => storyReferent(w, s, index))); return Object.keys(p.known).filter(k => told.has(k)).length < NATIVE_CONCEPT_FLOOR; })());
  if (thin.length) reasons.push(`${thin.length} inhabitants can still tell of fewer than ${NATIVE_CONCEPT_FLOOR} things.`);
  unready.push(...thin);
  const causes = new Map<string, Set<string>>();
  for (const p of w.people) for (const x of p.etiologies ?? []) (causes.get(x.practiceId) ?? causes.set(x.practiceId, new Set()).get(x.practiceId))?.add(`${x.causeKind}:${x.causeId}`);
  if (w.people.length && ![...causes.values()].some(c => c.size > 1)) reasons.push('No two inhabitants yet disagree about why an inherited form is kept.');
  if (w.people.length && !w.people.some(p => (p.posits ?? []).some(x => x.aboutId === p.id))) reasons.push('No inhabitant has yet learned to say of themselves what they say of others.');
  // Philosophy has begun: someone examines the reach and the grounds of their own concepts.
  const phil = nativePhilosophy(w);
  if (w.people.length && !phil.begun && w.philosophyAt === undefined) reasons.push('No inhabitant has yet put their own concepts in question: questioned the reach of a word they use and weighed a reason they were told, while able to speak of themselves.');
  // Terminal telos: competing theories (measured over 60 worlds: the first school stands about 2000 ticks after philosophy begins, never before).
  // A world that has not produced one within the patience below is let in anyway and the lab report says so: history wins.
  if (opts.theories !== false && w.people.length && phil.begun && w.ticks < THEORY_PATIENCE && !theoriesOf(w, phil.inquiries).length) reasons.push('No practice is yet divided between rival theories, each held by several and argued between.');
  // Reproduction is real in this world: a child has been born by its recorded mode.
  const rp = w.descent.reproduction;
  if (rp && w.people.length && !w.people.some(p => p.bornAt !== undefined)) reasons.push(rp.mode === 'clonal' ? 'No clone has yet budded from another.' : 'No family has yet formed: no two have chosen to live among one another and had a child.');
  // Tellings with reasons: once the world runs the systems that give people things to care about, the player is not let in until most can speak of what they care for with a why and with more to follow.
  if (MUSING.on && w.people.length) { const t = richTellings(w); if (t.adults < 3) reasons.push('Too few inhabitants have worked for anything to have something to say of it.'); else { if (t.share < MUSING.SHARE) reasons.push(`Only ${t.rich} of ${t.adults} inhabitants can yet speak of what they care for with reasons and something more to follow.`); if (t.turns < MUSING.TURNS) reasons.push('No inhabitant has yet weighed one thing against another and settled on a plan.'); } }
  // The player is not placed in a world until it has lived what the top of the ladder needs: conventions of talking have settled between its people,
  // and events have called for every form of telling up to the epic (native-ladder.ts reads those from the record, not from a count of years).
  if (DISCOURSE.gate && w.people.length) { const d = discourseReport(w); if (!d.settled) reasons.push(`Conventions of greeting and explaining have not settled (${d.groups.filter(g => g.agree >= DISC.SETTLED_AGREE).length}/${DISC.SETTLED_GROUPS} groups agree).`); if (!ladderOf(w).world.includes(10)) reasons.push('Events here have not yet called for the epic form of telling.'); }
  // Quick checks skip the costly ontology projection while any cheaper test still fails; the verdict is unchanged (not ready).
  if (opts.quick && reasons.length) return { ready: false, reasons, unready: unready.map(p => p.id) };
  const graph = nativeOntology(w);
  reasons.push(...ontologyFaults(graph));
  const unanchored = adults.filter(p => !graph.edges.some(e => e.personId === p.id));
  if (unanchored.length) reasons.push(`${unanchored.length} inhabitants lack a complete grounded learning, verification and explanation chain.`);
  for (const p of unanchored) if (!unready.includes(p)) unready.push(p);
  return { ready: reasons.length === 0, reasons, unready: unready.map(p => p.id) };
}

export function canEnterNativeWorld(w: NativeCivilization) { return w.replayComplete && nativeReadiness(w).ready; }

const ontologyCache = new WeakMap<NativeCivilization, SemanticOntologyGraph>();
export function nativeOntology(w: NativeCivilization) {
  if (w.ontology?.tick === w.ticks) return w.ontology;
  const hit = ontologyCache.get(w); if (hit) return hit;
  const graph = projectNativeOntology(w, nativeConcepts(w)); ontologyCache.set(w, graph); return graph;
}

export interface AccountSegment { text: string; target?: string }
const STATE: Record<PositState, string> = {
  'kept-other-way': 'was holding to a form they had learned elsewhere', unattending: 'was not attending to me',
  'came-to-trust': 'had come to trust the work after we failed at it before', 'knows-the-work': 'knew the work better than I did',
  delights: 'cared more for the repeating itself than for any result' };
export const positPhrase = (w: NativeCivilization, holder: NativePerson, p: NativePosit, pronoun = false) => p.aboutId === holder.id
  ? `I ${p.state === 'kept-other-way' ? 'was holding to the form I first learned' : 'was not attending'}; I say of myself what I learned to say of others.`
  : `${pronoun ? 'they' : w.people.find(x => x.id === p.aboutId)?.name ?? p.aboutId} ${pronoun ? STATE[p.state].replace(/^was /, 'were ') : STATE[p.state]}${p.teacherId ? `, from ${w.people.find(x => x.id === p.teacherId)?.name ?? 'an earlier contact'}` : ''}.`;
/** A thing named for a second time: the maker's note and any "which ..." clause are dropped, so it reads as the plain name. */
export const plainThing = (s: string) => s.replace(/, made by hands like ours/g, '').replace(/, which I have felt give and resist in the [^,.;]+/g, '');
const shelfCache = new WeakMap<object, { f: ReturnType<typeof tellingForm>; lean: { harm: number; warning: number; wrong: number; deed: number } }>();
/** The shelf's average way of telling and leaning over a sample of residents, so a person's own reading can be read against it. */
function shelfMean(w: NativeCivilization) {
  const hit = shelfCache.get(w.descent); if (hit) return hit;
  const ps = w.people.slice(0, 40), fs = ps.map(p => tellingForm(w, p)), n = Math.max(1, ps.length), f = {} as ReturnType<typeof tellingForm>;
  for (const k of Object.keys(fs[0] ?? {}) as (keyof typeof f)[]) f[k] = fs.reduce((a, x) => a + x[k], 0) / n;
  const lean = { harm: 0, warning: 0, wrong: 0, deed: 0 }; for (const p of ps) for (const i of heldIdeas(w, p)) for (const k of Object.keys(lean) as (keyof typeof lean)[]) lean[k] += i.feel[k] / n;
  const out = { f, lean }; shelfCache.set(w.descent, out); return out;
}
export const etiologyPhrase = (w: NativeCivilization, x: NativeEtiology) => x.causeKind === 'finder'
  ? (() => {
    // How she says it comes from what she has taken from the shelf (native-reading.ts): her rates of telling as I, we, he or by report, her tense, and which way her held ideas lean. The facts are the record's; only the telling varies.
    const u = (w.uses ?? []).find(y => y.id === x.causeId), who = w.people.find(q => q.id === u?.by)?.name ?? 'one of the first', at = w.sites.find(t => t.id === u?.siteId)?.name, owner = w.people.find(q => (q.etiologies ?? []).some(e => e.id === x.id));
    if (!owner) return `because ${who} found it so${at ? ` at ${at}` : ''}, and we kept to what they found`;
    const f = tellingForm(w, owner), lean = heldIdeas(w, owner).reduce((a, i) => ({ harm: a.harm + i.feel.harm, warning: a.warning + i.feel.warning, wrong: a.wrong + i.feel.wrong, deed: a.deed + i.feel.deed }), { harm: 0, warning: 0, wrong: 0, deed: 0 });
    const m = shelfMean(w), dev = (v: number, k: number) => Math.max(0.05, 1 + 4 * (v - k) / (Math.abs(k) + 0.01)); // what is distinctive about her reading, not what every book shares
    const frames = [['said', dev(f.said, m.f.said)], ['I', dev(f.I, m.f.I)], ['we', dev(f.we, m.f.we)], ['he', dev(f.he, m.f.he)]] as const, tot = frames.reduce((a, [, v]) => a + v, 0);
    let r = (hash(`${w.descent.seed}:says:${x.id}`) % 10000) / 10000 * tot, frame: string = 'we'; for (const [k, v] of frames) { r -= v; if (r <= 0) { frame = k; break; } }
    const past = f.past >= f.now, where = at ? ` at ${at}` : '', top = (Object.entries(lean).sort((a, b) => (b[1] - m.lean[b[0] as keyof typeof lean]) / (m.lean[b[0] as keyof typeof lean] + 1) - (a[1] - m.lean[a[0] as keyof typeof lean]) / (m.lean[a[0] as keyof typeof lean] + 1))[0]?.[0] ?? 'deed') as keyof typeof lean;
    const tail = ({ warning: `, and we would be sorry to let it go`, wrong: `, and it would be wrong to leave it`, harm: `, for we have been hurt without it`, deed: `, and the deed is not forgotten` } as const)[top];
    return frame === 'said' ? `because it is said that ${who} ${past ? 'found' : 'finds'} it so${where}${tail}`
      : frame === 'I' ? `because ${who} found it${where}, and I ${past ? 'kept' : 'keep'} to it${tail}`
      : frame === 'he' ? `because ${who} found it${where}; it has been kept since${tail}`
      : `because ${who} found it so${where}, and we ${past ? 'kept' : 'keep'} to what they found${tail}`;
  })()
  : x.causeKind === 'teller'
  ? `because ${w.people.find(p => p.id === x.causeId)?.name ?? 'the one who told me'} did it that way`
  : x.causeKind === 'organism' ? `because ${({ harvester: 'the growers here give nothing without it', recycler: 'the rot-eaters here spoil what we lay by without it', ingestor: 'the beasts here take what we lay by without it', microbe: 'the scum on the water here makes us ill without it' } as Record<string, string>)[w.descent.radiation.nodes.find(n => n.id === x.causeId)?.niche ?? ''] ?? 'what lives here gives us nothing without it'}`
  : `because the ${w.descent.lexicon.find(l => l.referent === x.causeId)?.form.units.join(' ') ?? 'material'} gives way without it`;

// Embodied wording for testimony. Every phrase is read from recorded world facts (PAV fields,
// the concept's own features, the speaker's body, the site's ecology); no new entities or events.
// Engine posit: these word tables are display choices, not claims about native semantics.
const MEDIUM_WORD: Record<string, string> = { 'aqueous-rapid': 'quick water', 'viscous-hydrocarbon': 'slow oil', ammoniacal: 'sharp-smelling wash', 'vapor-sparse': 'thin air' };
const MINERAL_WORD: Record<string, string> = { 'carbon-neutral': 'soot-dark', 'silica-heavy': 'glass-scored', 'ferrous-alkaline': 'rust-veined', 'evaporite-brine': 'salt-crusted' };
const DECAY_WORD: Record<string, string> = { 'rapid-weathering': 'crumbling', 'mineralizing-preservation': 'stone-kept', 'glass-static': 'glazed' };
const SHAPE_WORD: Record<string, string> = { branching: 'root-vein', quick: 'track-mark', large: 'great husk', clustering: 'packed bed', watchful: 'eye-pit', grasping: 'hook-shell', pliant: 'coil-print', plain: 'imprint' };
const feature = (c: NativeConcept | undefined, pre: string) => c?.features.find(f => f.startsWith(pre))?.slice(pre.length);
export function embodiedReferentPhrase(w: NativeCivilization, personId: string, conceptId: string, c: NativeConcept | undefined): string {
  const pav = w.descent.pav;
  // A grounded semantic edge for this speaker means the thing was handled at a recorded site: speak of its texture there.
  const edge = nativeOntology(w).edges.find(e => e.personId === personId && e.embodiedRoot === conceptId);
  const mineral = MINERAL_WORD[pav.mineralPrecipitation] ?? 'worn', decay = DECAY_WORD[pav.dissipationRate] ?? 'old';
  if (!c) return conceptId.startsWith('tool:') ? 'a tool we had made' : conceptId.startsWith('ground:') ? 'the ground we worked' : conceptId.startsWith('site:') ? 'the place we lived' : conceptId.startsWith('life:') ? 'a living thing I had no word for yet' : 'a thing I had no word for yet';
  if (c.kind === 'remains') {
    const shape = SHAPE_WORD[c.describe.match(/older (\w+)/)?.[1] ?? 'plain'] ?? 'imprint';
    return edge ? `the ${mineral} ${shape} my hands learned in the ground, ${decay} remains of growers kin to those living now` : `a ${decay} ${shape}, what is left in the ground of an older growth`;
  }
  if (c.kind === 'organism') return edge ? `${c.describe}, which I have felt give and resist in the ${MEDIUM_WORD[pav.fluidMedium] ?? 'medium'}` : c.describe;
  if (c.kind === 'ground') return `${feature(c, 'ground:') === 'heavy' ? 'heavy' : 'light'}, ${mineral} ground${c.features.includes('ground:slow') ? ' that settles slowly' : ''}`;
  if (c.kind === 'tool') return `${c.describe}, made by hands like ours`;
  return c.describe;
}
const reachOf = (w: NativeCivilization) => w.descent.body?.hands ? 'hands' : w.descent.body?.mouth === 'teeth' ? 'jaws' : 'grip';
export function coordinationTexture(w: NativeCivilization, e: NativeReceipt, where: string, ground: string): string {
  const reach = reachOf(w), medium = MEDIUM_WORD[w.descent.pav.fluidMedium] ?? 'medium';
  if (e.response === 'repeat') return ` We went over the same sign again and again in the ${medium} at ${where}, until the repeating itself was the point and nothing in the ${ground} had to change.`;
  if (!e.success) return ` Our signs fell out of step against the ${ground}; we stopped at ${where} and shaped the form anew, slower.`;
  return ` Once our signs fell into step at ${where}, our ${reach} held firm against the ${ground}, and it came easier than on my first clumsy tries.`;
}
export function nativeAccount(w: NativeCivilization, person: NativePerson, story: NativeStory, variant = 0) {
  return renderNativeTestimony(w, person, story, variant);
}
