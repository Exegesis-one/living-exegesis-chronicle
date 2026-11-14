import type { NativeCivilization, NativeEtiology, NativePerson, NativeReceipt } from './native-civilization';
import type { ContestedCause } from './contested-causes';
import type { UnforcedAnomaly } from './world-thread-types';

/** Analytical only. A lens compresses recorded access, not omniscient world history.
 * No psychological archetype, prose generator, new memory or behavioral feedback. */
export interface LensInterpretation {
  recordId: string; kind: 'posit' | 'attribution'; subjectId: string;
  reading: string; sourceIds: string[];
}
export interface EventReading {
  eventId: string; tick: number; referent: string;
  access: 'participated' | 'received'; storyIds: string[]; fromIds: string[];
  explanation: 'held' | 'lost' | 'mixed' | 'unrecorded';
  interpretations: LensInterpretation[]; limits: string[];
}
export interface CompressionMeasure {
  label: string; count: number; denominator: number; sourceIds: string[];
}
export interface LifeTrace { id: string; tick: number; kind: string; subjectIds: string[]; sourceIds: string[] }
export interface CompressionSignature {
  personId: string; events: EventReading[]; attribution: CompressionMeasure[];
  strategies: CompressionMeasure[]; contradictions: number; groundDivergences: number;
  storyCounts: { witnessed: number; received: number; lostReason: number };
  positCounts: CompressionMeasure[]; traces: LifeTrace[];
  disposition: { attachment: number | undefined; ressentiment: number | undefined; willShift: number | undefined; scars: number | undefined; trials: number | undefined; craft: number | undefined };
  gaps: string[];
}

const unique = (ids: string[]) => [...new Set(ids)];
const attributionReading = (x: NativeEtiology) => `Credits the practice to a ${x.causeKind}; a conjecture, not an observed cause.`;

/** Shared event → personal access → explicit interpretation, preserving unknowns.
 * Supplied lookup is only an optimization for signature construction. */
export function readEventThroughLens(w: NativeCivilization, p: NativePerson, event: NativeReceipt,
  index = new Map(w.episodes.map(e => [e.id, e]))): EventReading | undefined {
  const stories = p.stories.filter(s => s.episodeId === event.id);
  const participated = event.actor === p.id || event.listener === p.id;
  if (!participated && !stories.length) return undefined;
  const posits = (p.posits ?? []).filter(x => x.episodeId === event.id);
  // These etiologies have no creation timestamp. All their grounds must exist and predate
  // this reading; otherwise do not backdate a later attribution into an earlier mind.
  const attributions = (p.etiologies ?? []).filter(x => x.practiceId === event.gameId && x.grounds.length > 0 &&
    x.grounds.every(id => { const e = index.get(id); return e !== undefined && e.tick <= event.tick; }));
  const held = stories.filter(s => s.explanationHeld).length;
  return {
    eventId: event.id, tick: event.tick, referent: event.referent,
    access: participated ? 'participated' : 'received', storyIds: stories.map(s => s.id),
    fromIds: unique(stories.filter(s => s.kind === 'received').map(s => s.fromId)),
    explanation: !stories.length ? 'unrecorded' : !held ? 'lost' : held === stories.length ? 'held' : 'mixed',
    interpretations: [
      ...posits.map(x => ({ recordId: x.id, kind: 'posit' as const, subjectId: x.aboutId,
        reading: x.state, sourceIds: unique([x.episodeId, ...x.grounds]) })),
      ...attributions.map(x => ({ recordId: x.id, kind: 'attribution' as const, subjectId: x.causeId,
        reading: attributionReading(x), sourceIds: [...x.grounds] })),
    ],
    limits: [
      ...(!participated ? ['Received account; not an eyewitness to the shared event.'] : []),
      ...(stories.some(s => !s.explanationHeld) ? ['A form survives without its received reason.'] : []),
      ...(!posits.length && !attributions.length ? ['No event-linked interpretation is recorded.'] : []),
      'Emotional response and narrative intent were not recorded for this event.',
    ],
  };
}

export function compressionSignature(w: NativeCivilization, p: NativePerson, causes: readonly ContestedCause[]): CompressionSignature {
  const index = new Map(w.episodes.map(e => [e.id, e]));
  const storyEvents = new Set(p.stories.map(s => s.episodeId));
  const events = w.episodes.filter(e => e.actor === p.id || e.listener === p.id || storyEvents.has(e.id))
    .flatMap(e => { const r = readEventThroughLens(w, p, e, index); return r ? [r] : []; })
    .sort((a, b) => a.tick - b.tick || a.eventId.localeCompare(b.eventId));
  const anomalies = new Map<string, UnforcedAnomaly>();
  for (const c of causes) for (const a of c.anomalies) if (a.holderId === p.id) anomalies.set(a.id, a);
  const own = [...anomalies.values()];
  const etiologies = p.etiologies ?? [];
  const measure = (label: string, ids: string[], denominator: number): CompressionMeasure =>
    ({ label, count: ids.length, denominator, sourceIds: ids });
  const attribution = (['material', 'organism', 'teller'] as const).map(kind =>
    measure(kind, etiologies.filter(x => x.causeKind === kind).map(x => x.id), etiologies.length));
  // Strategies describe evidence configurations, not claimed decisions or inferred motives.
  const same = own.filter(a => etiologies.some(x => x.id === a.etiologyId && x.causeId === a.expectation.causeId));
  const grounded = same.filter(a => a.kind === 'GROUND_DIVERGENCE');
  const contradicted = new Set(own.map(a => a.etiologyId));
  const other = etiologies.filter(x => !contradicted.has(x.id));
  const strategies = [
    measure('Attribution retained beside contradiction', unique(same.map(a => a.contradiction.receiptId)), unique(own.map(a => a.contradiction.receiptId)).length),
    measure('Retained attribution on divergent ground', unique(grounded.map(a => a.contradiction.receiptId)), unique(same.map(a => a.contradiction.receiptId)).length),
    measure('Held attribution with no archived contradiction', other.map(x => x.id), etiologies.length),
  ];
  const posits = p.posits ?? [];
  const positCounts = (['kept-other-way', 'unattending', 'came-to-trust', 'knows-the-work', 'delights'] as const)
    .map(state => measure(state, posits.filter(x => x.state === state).map(x => x.id), posits.length));
  const traces: LifeTrace[] = [];
  for (const t of w.takings ?? []) if (t.hostId === p.id || t.takerId === p.id)
    traces.push({ id: t.id, tick: t.tick, kind: t.hostId === p.id ? 'Store taken from' : 'Took from another store', subjectIds: [t.hostId === p.id ? t.takerId : t.hostId], sourceIds: [t.id] });
  const firstByClaim = new Map<string, UnforcedAnomaly>();
  for (const a of own.sort((a, b) => a.contradiction.tick - b.contradiction.tick)) if (!firstByClaim.has(a.etiologyId)) firstByClaim.set(a.etiologyId, a);
  for (const a of firstByClaim.values()) traces.push({ id: a.id, tick: a.contradiction.tick, kind: 'First archived contradiction of this attribution', subjectIds: [a.expectation.causeId], sourceIds: [a.etiologyId, a.contradiction.receiptId] });
  const teachers = new Set(posits.flatMap(x => x.teacherId ? [x.teacherId] : []));
  for (const q of w.people) if (q.diedAt !== undefined && ((p.parentIds ?? []).includes(q.id) || teachers.has(q.id))) {
    // A relationship is not proof this person heard of the death. Keep it contextual.
    const deathId = w.records.find(r => r.id === `death:${q.id}`)?.id;
    traces.push({ id: `relationship-death:${q.id}`, tick: q.diedAt, kind: (p.parentIds ?? []).includes(q.id) ? 'Recorded parent died; personal response unknown' : 'Credited source died; personal response unknown', subjectIds: [q.id], sourceIds: deathId ? [deathId] : [q.id] });
  }
  const gaps = ['Current dispositions are saved aggregates, not dated emotional memories.', 'No recorded intention establishes lying, deflection, self-blame or a literary register.'];
  if (p.bornAt === undefined) gaps.push('No recorded birth or childhood for this founder.');
  if (!events.length) gaps.push('No accessible contact or story receipt.');
  if (!etiologies.length) gaps.push('No recorded causal attribution.');
  if (!own.length) gaps.push('No personal contradiction in the supplied archive; not proof of certainty.');
  return { personId: p.id, events, attribution, strategies, contradictions: own.length,
    groundDivergences: own.filter(a => a.kind === 'GROUND_DIVERGENCE').length,
    storyCounts: { witnessed: p.stories.filter(s => s.kind === 'witnessed').length, received: p.stories.filter(s => s.kind === 'received').length, lostReason: p.stories.filter(s => !s.explanationHeld).length },
    positCounts, traces: traces.sort((a, b) => a.tick - b.tick || a.id.localeCompare(b.id)),
    disposition: { attachment: p.attach, ressentiment: p.resent, willShift: p.willShift, scars: p.scars, trials: p.trials, craft: p.craft }, gaps };
}