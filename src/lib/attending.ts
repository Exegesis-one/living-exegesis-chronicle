// The Scholar's attending quality: conditions earned by taking accounts apart, never by waiting.
// Pure and deterministic. Only the Scholar's record is saved (optional field, so old saves load).
import type { AmnesiacState, CharacterCard } from './amnesiac';
import type { SchemaKind } from './schemas';

export type AttendingCondition = 'map_portal_distinction' | 'angular_proportionality' | 'radial_harmonic_spacing' | 'phase_offset' | 'seed_potential';
export const ATTENDING_CONDITIONS_ORDERED: AttendingCondition[] = ['map_portal_distinction', 'angular_proportionality', 'radial_harmonic_spacing', 'phase_offset', 'seed_potential'];
export type LayerDepth = 'surface' | 'relational' | 'generational' | 'threshold' | 'origin';
export const LAYER_DEPTHS: LayerDepth[] = ['surface', 'relational', 'generational', 'threshold', 'origin'];
export type DiscoveryTrigger = 'sustained_practice' | 'thera_function';

export interface ResidentAttendingDevelopment {
  conditionsDiscovered: AttendingCondition[];
  /** Layer keys `${entryId}|${depth}` the Scholar has investigated. */
  investigated: string[];
  /** Schema patterns recognised across two settlements: `${schema}|${communityA}|${communityB}`. */
  recognitions: string[];
  /** Naming-function uses that met honest ignorance (the fast path). */
  namings: number;
}
export const freshAttending = (): ResidentAttendingDevelopment => ({ conditionsDiscovered: [], investigated: [], recognitions: [], namings: 0 });
export const attendingOf = (s: AmnesiacState): ResidentAttendingDevelopment => ({ ...freshAttending(), ...(s.attending ?? {}) });

/** Human-readable only: the Scholar never sees the system's names for what they develop. */
export const CONDITION_EVIDENCE_REQUIREMENTS: Record<AttendingCondition, { layerDepth: LayerDepth; minimumInvestigated: number; description: string; reads: string }> = {
  map_portal_distinction: { layerDepth: 'surface', minimumInvestigated: 3, reads: 'Reads the difference between myth and record', description: 'feel the difference between a myth and a record' },
  angular_proportionality: { layerDepth: 'relational', minimumInvestigated: 3, reads: 'Reads the ratio between certainty and hesitation', description: 'feel the ratio between certainty and hesitation' },
  radial_harmonic_spacing: { layerDepth: 'generational', minimumInvestigated: 2, reads: 'Reads generational depth', description: "feel the elder's childhood in the practice" },
  phase_offset: { layerDepth: 'threshold', minimumInvestigated: 2, reads: 'Feels when reaching is about to settle', description: 'feel when reaching is about to settle' },
  seed_potential: { layerDepth: 'origin', minimumInvestigated: 1, reads: 'Finds where the reaching first appeared', description: 'feel where the reaching first appeared' },
};
/** Which condition lets the Scholar perceive a layer at all. */
export const LAYER_REQUIRES: Record<LayerDepth, AttendingCondition | null> = { surface: null, relational: 'map_portal_distinction', generational: 'angular_proportionality', threshold: 'radial_harmonic_spacing', origin: 'phase_offset' };

/** Stage 1–7: conditions plus whether the taxonomy period and cross-domain recognition have been passed. */
export function deriveAttendingStage(dev: ResidentAttendingDevelopment): number {
  if (!dev.conditionsDiscovered.length) return dev.investigated.length >= 3 ? 2 : 1;
  return Math.min(7, 2 + dev.conditionsDiscovered.length + (dev.recognitions.length ? 1 : 0) - (dev.conditionsDiscovered.length === 5 && !dev.recognitions.length ? 0 : 0));
}
/** Taxonomy trap: classifying many surfaces of one kind without going deeper into any. */
export function deriveTaxonomyTrap(dev: ResidentAttendingDevelopment): boolean {
  const deep = dev.investigated.filter(k => !k.endsWith('|surface')).length;
  return dev.investigated.length >= 6 && deep === 0;
}
/** Shadow territory (critical pressure on the Scholar) and the taxonomy trap both block discovery. */
export function canDiscoverNextCondition(dev: ResidentAttendingDevelopment, blocked: { shadow: boolean }): boolean {
  return !blocked.shadow && !deriveTaxonomyTrap(dev) && dev.conditionsDiscovered.length < ATTENDING_CONDITIONS_ORDERED.length;
}

export interface DismantlingLayer { depth: LayerDepth; description: string; investigated: boolean }
export type DismantlingStatus = 'Noticed' | 'Dismantling' | 'At Threshold' | 'Origin Found' | 'Resolved';
export interface DismantlingEntry {
  id: string; title: string; communityId: string; communityName: string; residentId: string;
  practice: string; myth?: string | undefined; schema?: SchemaKind | undefined;
  layers: DismantlingLayer[]; question: string;
}

export function checkEvidenceForDiscovery(dev: ResidentAttendingDevelopment, entries: DismantlingEntry[], blocked: { shadow: boolean }, trigger: DiscoveryTrigger = 'sustained_practice'): { ready: boolean; nextCondition: AttendingCondition | null } {
  if (!canDiscoverNextCondition(dev, blocked)) return { ready: false, nextCondition: null };
  const next = ATTENDING_CONDITIONS_ORDERED[dev.conditionsDiscovered.length];
  if (!next) return { ready: false, nextCondition: null };
  const req = CONDITION_EVIDENCE_REQUIREMENTS[next];
  const count = entries.flatMap(e => e.layers).filter(l => l.depth === req.layerDepth && l.investigated).length;
  // Naming what is already present counts as one more layer: the fast path.
  const need = Math.max(1, req.minimumInvestigated - (trigger === 'thera_function' ? 1 : 0));
  return count >= need ? { ready: true, nextCondition: next } : { ready: false, nextCondition: null };
}
export function discoverNextCondition(dev: ResidentAttendingDevelopment, condition: AttendingCondition): ResidentAttendingDevelopment {
  return dev.conditionsDiscovered.includes(condition) ? dev : { ...dev, conditionsDiscovered: [...dev.conditionsDiscovered, condition] };
}
/** A cross-domain recognition: the same schema found at origin depth in two different settlements. */
export function isCrossDomainRecognition(entry: DismantlingEntry, others: DismantlingEntry[]): DismantlingEntry | undefined {
  if (!entry.schema || !entry.layers.some(l => l.depth === 'origin' && l.investigated)) return undefined;
  return others.find(o => o.id !== entry.id && o.communityId !== entry.communityId && o.schema === entry.schema && o.layers.some(l => l.depth === 'origin' && l.investigated));
}
export function recordCrossDomainRecognition(dev: ResidentAttendingDevelopment, a: DismantlingEntry, b: DismantlingEntry): ResidentAttendingDevelopment {
  const key = `${a.schema}|${[a.communityId, b.communityId].sort().join('|')}`;
  return dev.recognitions.includes(key) ? dev : { ...dev, recognitions: [...dev.recognitions, key] };
}

export const canPerceiveLayer = (depth: LayerDepth, conditions: AttendingCondition[]) => { const r = LAYER_REQUIRES[depth]; return !r || conditions.includes(r); };
export const visibleLayers = (e: DismantlingEntry, conditions: AttendingCondition[]) => e.layers.filter(l => canPerceiveLayer(l.depth, conditions));
export function dismantlingStatus(e: DismantlingEntry): DismantlingStatus {
  const done = new Set(e.layers.filter(l => l.investigated).map(l => l.depth));
  if (done.size === LAYER_DEPTHS.length) return 'Resolved';
  if (done.has('origin')) return 'Origin Found';
  if (done.has('threshold')) return 'At Threshold';
  return done.size ? 'Dismantling' : 'Noticed';
}
export const LAYER_LABEL: Record<LayerDepth, string> = { surface: 'Surface', relational: 'Second layer', generational: 'Third layer', threshold: 'Fourth layer', origin: 'Origin' };

export interface DismantlingDisplay {
  id: string; title: string; status: DismantlingStatus; ground: string; practice: string; myth?: string | undefined;
  layers: { depth: LayerDepth; label: string; state: 'investigated' | 'visible' | 'hidden'; description?: string | undefined }[];
  reachingStopped?: string | undefined; crossDomain?: string | undefined; residentId: string; question: string;
}
export function toDismantlingDisplay(e: DismantlingEntry, conditions: AttendingCondition[], others: DismantlingEntry[], communityName: (id: string) => string = id => id): DismantlingDisplay {
  const deepest = [...e.layers].reverse().find(l => l.investigated);
  const match = isCrossDomainRecognition(e, others);
  return {
    id: e.id, title: e.title, status: dismantlingStatus(e), ground: deepest ? LAYER_LABEL[deepest.depth] : 'Not yet broken',
    practice: e.practice, myth: e.myth, residentId: e.residentId, question: e.question,
    layers: e.layers.map(l => !canPerceiveLayer(l.depth, conditions) ? { depth: l.depth, label: LAYER_LABEL[l.depth], state: 'hidden' as const } : { depth: l.depth, label: LAYER_LABEL[l.depth], state: l.investigated ? 'investigated' as const : 'visible' as const, description: l.description }),
    reachingStopped: e.layers.find(l => l.depth === 'threshold' && l.investigated)?.description,
    crossDomain: match && e.schema ? `Same pattern found in ${communityName(match.communityId)} — ${e.schema} schema` : undefined,
  };
}
/** Plain-text progress toward the next condition; no bar, no system names. */
export function attendingProgress(dev: ResidentAttendingDevelopment, entries: DismantlingEntry[]): string | undefined {
  const next = ATTENDING_CONDITIONS_ORDERED[dev.conditionsDiscovered.length];
  if (!next) return undefined;
  if (deriveTaxonomyTrap(dev)) return 'Every account is being sorted, none taken apart. Go deeper into one.';
  const req = CONDITION_EVIDENCE_REQUIREMENTS[next];
  const have = entries.flatMap(e => e.layers).filter(l => l.depth === req.layerDepth && l.investigated).length;
  const left = Math.max(1, req.minimumInvestigated - have);
  return `Investigate ${left} more ${LAYER_LABEL[req.layerDepth].toLowerCase()} layer${left === 1 ? '' : 's'} to ${req.description}.`;
}

// ---- Naming-function -------------------------------------------------------------------------
export const NAMING_PARTIAL = 2, NAMING_FULL = 3;
/** Names what is already present; never demands. Rapport 2 names the observable, 3 the felt quality. */
export function namingPrompt(c: CharacterCard, entry: DismantlingEntry, rapport: number): string | undefined {
  if (rapport < NAMING_PARTIAL) return undefined;
  const h = [...(c.id + entry.id)].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);
  if (rapport >= NAMING_FULL) return entry.myth ? ['You know it isn’t only what the story says.', 'Someone before you knew something you don’t.'][h % 2] : 'Someone before you knew something you don’t.';
  return ['You paused before you said that.', 'You started to say something else.', 'You’ve said that before, exactly that way.'][h % 3];
}
/** Reaching: demands, accusations, pressing past what someone can say. Never advances rapport. */
export const isReaching = (text: string) => /\b(tell me the truth|what are you hiding|you'?re lying|i know you|admit|confess|stop lying|be honest with me)\b/i.test(text.replace(/[’]/g, "'"));
