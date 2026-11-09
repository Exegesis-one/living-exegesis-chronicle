// World Event Ledger — the one objective history of the survey.
// Residents never store hundreds of memories; they store none. A memory is an interpretation
// derived from a shared event by the witness's age, trade and school of thought, so two people
// who lived through the same year remember it differently, and their grandchildren only hear of it.
// Pure, deterministic, offline: event wording is drawn from the same six books as everything else.
import { hash, rng, getBook, getParagraph, cite as citeOf, motifs, type Motif } from './library';
import type { AmnesiacState, Citation } from './amnesiac';
import type { Thinker } from './philosophy';
import { calculateIntelligibility } from './community-text';
import { conversationRecord, isConversationEvent, recordConversation, separateConversationHistory } from './conversation-archive';

export type EventKind = 'founding' | 'blight' | 'flood' | 'harvest' | 'death' | 'dispute' | 'ruling' | 'wreck' | 'omen' | 'birth' | 'craft' | 'trade' | 'marriage' | 'raid' | 'creed' | 'crime' | 'invention' | 'repurpose' | 'custom' | 'salvage';
export interface ArbitrationEpisode { domain: import('./objections').ConcernDomain; pair: string[]; outcome: 'self-help' | 'informal' | 'formal' | 'appointment'; actorId?: string; winnerId?: string | undefined; arbiterId?: string; questionId: string; reasons?: string[]; proceedings?: { by: string; text: string }[]; deceptive?: boolean; exposed?: boolean; precedentIds?: string[]; /** Self-help only: grievance snapshot taken before the act. */ provenance?: { mode: 'direct' | 'displaced' | 'mixed'; toward: number; total: number } }
export interface WorldEvent { pressure?: import('./signal-extraction').PressureEvidence[]; id: string; year: number; kind: EventKind; text: string; motifs: Motif[]; citation: Citation; settlementId?: string | undefined; witnesses?: string[]; /** Explicit roles; absent on legacy events. */ actorId?: string; targetId?: string; tick?: number; arbitration?: ArbitrationEpisode; textInteraction?: import('./text-interactions').TextInteraction }

/** Two full generations live and die before the player wakes. */
export const PREHISTORY_YEARS = 60;

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** A cited sentence fragment, chosen deterministically for one event. */
function eventCitation(seed: string): Citation {
  const h = hash(seed);
  const book = getBook(h % 6);
  const page = 1 + ((h >>> 3) % book.pages);
  const paragraph = 1 + ((h >>> 7) % 4);
  const sentences = getParagraph(book, page, paragraph);
  const text = sentences[(h >>> 11) % Math.max(1, sentences.length)] ?? '';
  return { text, cite: citeOf({ book, page, paragraph, sentence: ((h >>> 11) % Math.max(1, sentences.length)) + 1 }), note: '' };
}

const TEMPLATES: Record<Exclude<EventKind, 'craft' | 'trade' | 'marriage' | 'raid' | 'creed' | 'crime' | 'invention' | 'repurpose' | 'custom' | 'salvage'>, string[]> = {
  founding: ['the first households raised their roofs along the survey line', 'the founders marked the boundary with stones and called it enough'],
  blight: ['a blight took the stores and the leanest winter in memory followed', 'the grain failed black in the ear and neighbours weighed every crust'],
  flood: ['the water came up over the lower fields and stayed three days', 'the tide took the eastern path and gave back a beach of wrack'],
  harvest: ['a harvest came in so heavy that even the strangers ate', 'the nets and the fields returned more than the stores could hold'],
  death: ['the eldest of the settlement died, and the tools were lent, not sold', 'a child was lost to the fever year, and the lamp was lit for a twelvemonth'],
  dispute: ['two households quarrelled over the boundary stones until the whole settlement had to speak', 'a stranger\'s catch was claimed by the water\'s nearest neighbour, and neither would yield'],
  ruling: ['the settlement ruled that what the water gives, the water\'s nearest may keep', 'the elders ruled that a debt of labour outlives the one who owed it'],
  wreck: ['a boat came in bottom-up and its crew were buried above the tide line', 'wrack came ashore that no one claimed, and the claiming of it made enemies'],
  omen: ['the stars went out one by one over the ridge, or so the watchers swore', 'a bird no one could name sat on the meeting stone for a day and a night'],
  birth: ['three children were born in one week and the settlement counted itself growing', 'a child was born on the night of the storm and named for it'],
};

/** Ground that carries real water (same set `hydrology.ts`'s `humidity` treats as wet). */
const WET_TERRAIN = new Set(['marsh', 'coast', 'river', 'lake']);
const DRY_TERRAIN = new Set(['mountain', 'hill']);

/**
 * Event-kind weights for a landscape: `terrains` is the real terrain of every surveyed site (an
 * empty list, the pre-fix default, yields the flat 9-way split every kind used to get). A
 * water-heavy survey rolls more floods and wrecks and fewer blights; a dry, upland one the reverse.
 * Purely social kinds (death/dispute/ruling/omen/birth) stay terrain-blind, as they should.
 */
function kindWeights(terrains: string[]): Record<Exclude<EventKind, 'founding'>, number> {
  const wet = terrains.length ? terrains.filter(t => WET_TERRAIN.has(t)).length / terrains.length : 0;
  const dry = terrains.length ? terrains.filter(t => DRY_TERRAIN.has(t)).length / terrains.length : 0;
  return {
    blight: 1 + dry, flood: 0.15 + wet * 3, harvest: 1 + wet * 0.3, death: 1, dispute: 1, ruling: 1,
    wreck: 0.1 + wet * 3, omen: 1, birth: 1,
    craft: 0, trade: 0, marriage: 0, raid: 0, creed: 0, crime: 0, invention: 0, repurpose: 0, custom: 0, salvage: 0,
  };
}

/** Deterministic weighted pick over the kinds `worldEvents` actually draws (weight 0 excluded). */
function weightedKind(r: () => number, weights: Record<Exclude<EventKind, 'founding'>, number>): EventKind {
  const entries = (Object.entries(weights) as [EventKind, number][]).filter(([, w]) => w > 0);
  const total = entries.reduce((sum, [, w]) => sum + w, 0);
  let x = r() * total;
  for (const [kind, w] of entries) { if (x < w) return kind; x -= w; }
  return entries[entries.length - 1]?.[0] ?? 'harvest';
}

/** The full objective history: founding, then a cited event every two to four years.
 *  `terrains` (every surveyed site's real terrain) weights which kind of event is likely here;
 *  omitting it (legacy callers) falls back to the pre-fix, terrain-blind flat split. */
export function worldEvents(seed: string, years = PREHISTORY_YEARS, terrains: string[] = []): WorldEvent[] {
  const events: WorldEvent[] = [];
  const weights = kindWeights(terrains);
  let year = 0;
  const founding: Citation = eventCitation(`${seed}#founding`);
  events.push({ id: 'ev-0', year: 0, kind: 'founding', text: TEMPLATES.founding[hash(seed) % 2]!, motifs: motifs(founding.text), citation: founding });
  while (year < years) {
    const r = rng(hash(`${seed}#gap#${year}`));
    year += 2 + Math.floor(r() * 3);
    if (year > years) break;
    const kind = weightedKind(r, weights);
    const citation = eventCitation(`${seed}#ev#${year}`);
    const text = TEMPLATES[kind as keyof typeof TEMPLATES][Math.floor(r() * 2)] ?? '';
    events.push({ id: `ev-${year}`, year, kind, text, motifs: motifs(text), citation });
  }
  return events;
}

export type Distance = 'witnessed' | 'childhood' | 'heard' | 'ancestral';

/** How one person stands in relation to one event, fixed by their age when it happened. */
export function distanceTo(eventYear: number, age: number, currentYear: number): Distance {
  const ageThen = age - (currentYear - eventYear);
  if (ageThen < -20) return 'ancestral';
  if (ageThen < 0) return 'heard';
  if (ageThen < 8) return 'childhood';
  return 'witnessed';
}

const LESSON: Record<Thinker, string[]> = {
  socrates: ['and I have never since been able to answer what we owed them', 'and nobody who explained it could survive a second question'],
  hume: ['and I noticed everyone had predicted it afterwards, and nobody before', 'and the surest voices that season were the wrongest'],
  kant: ['and I decided then that a rule worth keeping must hold in the bad years too', 'and I learned that a promise is only tested when keeping it costs'],
  spinoza: ['and once I saw how it had to happen, my anger had nowhere to stand', 'and I stopped asking who was to blame and started asking what caused it'],
  james: ['and what saved us was not the belief but the doing of it', 'and I keep the lesson because acting on it has never yet failed me'],
  leibniz: ['and ruin though it was, it made room for what came after', 'and I have since seen how even that year fitted into a larger order'],
};

/** The lesson a person drew from an event — the causal link between what happened and what they believe. */
export function lessonOf(e: WorldEvent, thinker: Thinker, seed: number): string {
  return LESSON[thinker][(seed >>> 0) % 2] ?? LESSON[thinker][0] ?? '';
}

/** One person's derived memory of one event: the same fact, interpreted by distance and school. */
export function recallEvent(e: WorldEvent, age: number, currentYear: number, thinker: Thinker, seed: number): { text: string; distance: Distance } {
  const distance = distanceTo(e.year, age, currentYear);
  const lesson = lessonOf(e, thinker, seed);
  switch (distance) {
    case 'ancestral': return { distance, text: `My grandmother's mother told of the year ${e.text}` };
    case 'heard': return { distance, text: `The elders tell of the year ${e.text}` };
    case 'childhood': return { distance, text: `I was small when ${e.text}` };
    default: return { distance, text: `I was there when ${e.text}, ${lesson}` };
  }
}

/** The epistemic chain: belief ← lesson ← event. Every "why" can be walked back to a dated, cited year. */
export interface EventChain { event: WorldEvent; distance: Distance; memory: string; lesson: string }
export function chainFor(events: WorldEvent[], age: number, currentYear: number, thinker: Thinker, seed: number): EventChain | null {
  const lived = events.filter(e => e.kind !== 'founding' && distanceTo(e.year, age, currentYear) !== 'ancestral');
  if (!lived.length) return null;
  // The formative event is the weightiest kind they actually witnessed, or the most salient they heard of.
  const weight = (e: WorldEvent) => (distanceTo(e.year, age, currentYear) === 'witnessed' ? 4 : distanceTo(e.year, age, currentYear) === 'childhood' ? 3 : 2)
    + (e.kind === 'blight' || e.kind === 'death' || e.kind === 'flood' ? 2 : e.kind === 'dispute' || e.kind === 'ruling' ? 1.5 : 1);
  const event = [...lived].sort((a, b) => weight(b) - weight(a) || a.year - b.year)[(seed >>> 4) % Math.min(3, lived.length)] ?? lived[0];
  if (!event) return null;
  const distance = distanceTo(event.year, age, currentYear);
  const recalled = recallEvent(event, age, currentYear, thinker, seed);
  return { event, distance, memory: recalled.text, lesson: lessonOf(event, thinker, seed) };
}

/** Events touching a topic, for councils: what the speakers can actually cite from shared history. */
export function eventsAbout(events: WorldEvent[], topic: Motif[], limit = 3): WorldEvent[] {
  const hits = events.filter(e => e.motifs.some(m => topic.includes(m)));
  return (hits.length ? hits : events.filter(e => e.kind === 'dispute' || e.kind === 'ruling')).slice(-limit);
}

/** A one-line chronicle rendering of the ledger, oldest first. */
export const eventLine = (e: WorldEvent) => `Year ${e.year}: ${cap(e.text)}.`;

/** Snapshot the old derived history once; subsequent episodes are actual simulated outcomes. */
const ledgerCache = new WeakMap<WorldEvent[], WorldEvent[]>();
export function ledgerOf(s: AmnesiacState): WorldEvent[] {
  const events = s.world?.events ?? worldEvents(s.places.slice(0, 3).map(p => p.id).join('|') || 'empty-survey', Math.floor((s.world?.ticks ?? 0) / 12) + 1, s.world?.infill.map(p => p.terrain ?? '') ?? []);
  const hit = ledgerCache.get(events); if (hit) return hit;
  const clean = events.some(isConversationEvent) ? events.filter(e => !isConversationEvent(e)) : events;
  ledgerCache.set(events, clean); return clean;
}
/** The event's own witness still living in this world, or undefined. Shared by etiology genesis and
 *  transmission so both agree on what "a living witness remains" actually means, rather than each
 *  reimplementing its own (possibly inconsistent) check. */
export function livingWitnessOf(e: WorldEvent, s: AmnesiacState): string | undefined {
  return e.witnesses?.find(id => { const c = s.characters.find(c => c.id === id); return c !== undefined && c.diedAt === undefined; });
}
export function recordWorldEvent(s: AmnesiacState, event: WorldEvent): AmnesiacState {
  if (isConversationEvent(event)) return recordConversation(s, conversationRecord(event));
  s = separateConversationHistory(s);
  if (!s.world || s.world.events?.some(e => e.id === event.id)) return s;
  const ids = [...new Set((event.witnesses ?? []).flatMap(id => { const c = s.characters.find(c => c.id === id); return c?.communityId ? [c.communityId] : []; }))];
  const A = s.world.communities.find(g => g.id === ids[0]), B = s.world.communities.find(g => g.id === ids[1]);
  let recorded = event;
  if (!event.textInteraction && A && B && /^(trade|raid|marriage|dispute|ruling)$/.test(event.kind)) {
    const result = calculateIntelligibility(A, B);
    recorded = { ...event, textInteraction: { communities: [A.id, B.id], score: result.score, degreeLabel: result.degreeLabel, conflicts: result.semanticFalseMatches, unstable: event.kind === 'ruling' && result.semanticFalseMatches.some(c => c.dangerLevel === 'dangerous') } };
  }
  return { ...s, world: { ...s.world, events: [...ledgerOf(s), recorded] } };
}
