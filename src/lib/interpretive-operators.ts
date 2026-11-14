import type { NativeCivilization, NativePerson, NativeReceipt, NativeStory } from './native-civilization';
import { detectAnomalies } from './anomaly-archive';
import type { UnforcedAnomaly } from './world-thread-types';

/** Experimental analytical model, NOT historical facts or a gameplay psychology.
 * An operator name is a scholar's reading of a recorded move. Neither material
 * success nor a copying repair proves that an explanation was true or believed.
 * All coefficients below are exposed hypotheses, not fitted anthropology. */
export const OPERATORS = ['Qualification', 'Authority Substitution', 'Radical Empiricism',
  'Ritual Preservation', 'Genealogical Suspicion', 'Return to Origins'] as const;
export type InterpretiveOperator = typeof OPERATORS[number];
export type OperatorStatus = 'Unavailable' | 'Emerging' | 'Active' | 'Reinforced' | 'Strained' | 'Exhausted';
export interface OperatorCalibration {
  availabilityCap: number; reinforcementGain: number; frictionCost: number;
  strainAt: number; exhaustionAt: number; reinforcementRelief: number;
}
export const OPERATOR_CALIBRATION: Readonly<OperatorCalibration> = {
  availabilityCap: 4, reinforcementGain: 0.25, frictionCost: 0.5,
  strainAt: 5, exhaustionAt: 12, reinforcementRelief: 0.25,
};
export interface OperatorState {
  operator: InterpretiveOperator; availability: number; lubrication: number;
  reinforcement: number; friction: number; reachability: number;
  reachabilityBand: 'None' | 'Low' | 'Medium' | 'High'; status: OperatorStatus;
  sourceIds: string[];
}
export interface OperatorTransition {
  tick: number; operator: InterpretiveOperator; from: OperatorStatus; to: OperatorStatus;
  sourceIds: string[]; basis: 'modelled';
}
export interface OperatorApplication {
  tick: number; eventId: string; practiceId: string;
  predicted?: InterpretiveOperator | undefined;
  /** Independent archive classification; never filled from the prediction. */
  observedCandidates: InterpretiveOperator[]; sourceIds: string[];
  deployed?: InterpretiveOperator | undefined; basis: 'recorded-proxy' | 'modelled' | 'unresolved';
  feedback?: { operator: InterpretiveOperator; result: 'reinforcement' | 'friction'; sourceIds: string[] };
}
export interface OperatorTrajectory {
  personId: string; throughTick: number; states: OperatorState[];
  applications: OperatorApplication[]; transitions: OperatorTransition[];
  gaps: string[];
}
interface Counter { exposure: number; reinforcement: number; friction: number; sources: Set<string> }
const distinct = <T,>(xs: T[]) => [...new Set(xs)];

/** Conservative proxy catalog. Multi-match receipts are ambiguous, not forced
 * into a single school. Suspicion needs an explicit motive-reading the old archive
 * lacks; being robbed licenses availability, NEVER proves suspicion was deployed.
 * Likewise disagreement with a credited teacher is NOT proof of changing allegiance. */
export function observedOperatorCandidates(w: NativeCivilization, p: NativePerson, e: NativeReceipt,
  index: ReadonlyMap<string, NativeReceipt> = new Map(w.episodes.map(x => [x.id, x])),
  eventPosits = (p.posits ?? []).filter(x => x.episodeId === e.id)): InterpretiveOperator[] {
  if (e.actor !== p.id && e.listener !== p.id) return [];
  const posits = eventPosits;
  const out: InterpretiveOperator[] = [];
  if (e.response === 'repair' && posits.some(x => x.aboutId === p.id && x.state === 'unattending')) out.push('Qualification');
  if (posits.some(x => x.state === 'kept-other-way' && x.teacherId)) out.push('Authority Substitution');
  if (e.response === 'coordinate' && posits.some(x => x.state === 'came-to-trust' || x.state === 'knows-the-work')) out.push('Radical Empiricism');
  if (e.response === 'repeat') out.push('Ritual Preservation');
  // A visible return to the form of a cited earlier contact, following a changed
  // intervening form. Merely having ancestry is not a return to origins.
  const parents = e.parentIds.flatMap(id => { const r = index.get(id); return r && r.tick < e.tick && r.gameId === e.gameId ? [r] : []; });
  if (parents.some(old => old.form.join('|') === e.form.join('|') && parents.some(recent =>
    recent.tick > old.tick && recent.form.join('|') !== e.form.join('|')))) out.push('Return to Origins');
  return distinct(out);
}

/** Reconstruct only a prefix. Story access starts at the actual telling contact,
 * never at the date of the older event being told. Current attachment, resentment,
 * plasticity, craft and standing are NOT backdated as emotional films. */
export function traceOperatorHistory(w: NativeCivilization, p: NativePerson,
  options: { throughTick?: number; anomalies?: readonly UnforcedAnomaly[]; calibration?: OperatorCalibration } = {}): OperatorTrajectory {
  const throughTick = Math.min(options.throughTick ?? w.ticks, w.ticks, p.diedAt ?? Infinity);
  const c = options.calibration ?? OPERATOR_CALIBRATION;
  const index = new Map(w.episodes.map(e => [e.id, e]));
  const counters = new Map<InterpretiveOperator, Counter>(OPERATORS.map(o => [o, { exposure: 0, reinforcement: 0, friction: 0, sources: new Set() }]));
  const posits = new Map<string, NonNullable<NativePerson['posits']>>();
  const teacherPosits = new Map(w.people.map(q => {
    const byEvent = new Map<string, NonNullable<NativePerson['posits']>>();
    for (const x of q.posits ?? []) { const xs = byEvent.get(x.episodeId) ?? []; xs.push(x); byEvent.set(x.episodeId, xs); }
    return [q.id, byEvent] as const;
  }));
  for (const x of p.posits ?? []) {
    const list = posits.get(x.episodeId) ?? []; list.push(x); posits.set(x.episodeId, list);
  }
  const told = new Map<string, NativeStory[]>();
  let undatedStories = 0;
  for (const s of p.stories) if (s.kind === 'received') {
    const contact = s.parentIds.flatMap(id => { const e = index.get(id); return e &&
      (e.actor === p.id || e.listener === p.id) && e.tick >= (index.get(s.episodeId)?.tick ?? Infinity) ? [e] : []; })
      .sort((a, b) => b.tick - a.tick)[0];
    if (!contact) { undatedStories++; continue; }
    const list = told.get(contact.id) ?? []; list.push(s); told.set(contact.id, list);
  }
  const anomalies = new Map<string, string[]>();
  for (const a of options.anomalies ?? detectAnomalies(w)) if (a.holderId === p.id) {
    const list = anomalies.get(a.contradiction.receiptId) ?? [];
    list.push(a.id); anomalies.set(a.contradiction.receiptId, distinct(list));
  }
  const takings = (w.takings ?? []).filter(t => (t.hostId === p.id || t.takerId === p.id) && t.tick <= throughTick)
    .sort((a, b) => a.tick - b.tick || a.id.localeCompare(b.id));
  let takingIndex = 0, trust = 0, repair = 0, practical = 0, losses = 0;
  const pending = new Map<string, InterpretiveOperator>();
  const applications: OperatorApplication[] = [], transitions: OperatorTransition[] = [];
  const stateOf = (operator: InterpretiveOperator): OperatorState => {
    const a = counters.get(operator) ?? { exposure: 0, reinforcement: 0, friction: 0, sources: new Set<string>() };
    const availability = Math.min(c.availabilityCap, a.exposure);
    // Lubrication is accumulated, dated practice/relationship evidence, not a trait.
    const film = operator === 'Qualification' ? repair + trust : operator === 'Authority Substitution' ? trust :
      operator === 'Radical Empiricism' ? practical : operator === 'Genealogical Suspicion' ? losses : 0;
    const lubrication = Math.min(2, Math.log1p(film) / 3) + Math.log1p(a.reinforcement) * c.reinforcementGain;
    const reachability = availability ? availability + lubrication - a.friction * c.frictionCost : 0;
    const burden = a.friction - a.reinforcement * c.reinforcementRelief;
    const status: OperatorStatus = !availability ? 'Unavailable' : burden >= c.exhaustionAt ? 'Exhausted' :
      burden >= c.strainAt ? 'Strained' : a.reinforcement >= 3 ? 'Reinforced' : a.reinforcement ? 'Active' : 'Emerging';
    return { operator, availability, lubrication, reinforcement: a.reinforcement, friction: a.friction, reachability,
      reachabilityBand: !availability ? 'None' : reachability <= 1 ? 'Low' : reachability < 4 ? 'Medium' : 'High', status, sourceIds: [...a.sources] };
  };
  const beforeStatuses = () => new Map(OPERATORS.map(o => [o, stateOf(o).status]));
  const recordTransitions = (before: Map<InterpretiveOperator, OperatorStatus>, tick: number, ids: string[]) => {
    for (const operator of OPERATORS) { const from = before.get(operator), to = stateOf(operator).status;
      if (from && from !== to) transitions.push({ tick, operator, from, to, sourceIds: distinct(ids), basis: 'modelled' }); }
  };
  const expose = (operator: InterpretiveOperator, ids: string[]) => {
    const a = counters.get(operator); if (!a) return;
    a.exposure++; for (const id of ids) a.sources.add(id);
  };
  const applyTaking = (t: (typeof takings)[number]) => {
    const before = beforeStatuses();
    if (t.hostId === p.id) { losses++; expose('Genealogical Suspicion', [t.id]); }
    recordTransitions(before, t.tick, [t.id]);
  };
  const events = w.episodes.filter(e => e.tick <= throughTick && e.tick >= (p.bornAt ?? 0) &&
    (e.actor === p.id || e.listener === p.id)).sort((a, b) => a.tick - b.tick || a.id.localeCompare(b.id));
  for (const e of events) {
    while (takingIndex < takings.length && (takings[takingIndex]?.tick ?? Infinity) < e.tick) {
      const t = takings[takingIndex++]; if (t) applyTaking(t);
    }
    const before = beforeStatuses();
    const available = OPERATORS.map(stateOf).filter(a => a.availability && a.status !== 'Exhausted' && a.reachability > 0)
      .sort((a, b) => b.reachability - a.reachability || OPERATORS.indexOf(a.operator) - OPERATORS.indexOf(b.operator));
    const predicted = available[0]?.operator;
    const observedCandidates = observedOperatorCandidates(w, p, e, index, posits.get(e.id) ?? []);
    const sourceIds = distinct([e.id, ...(posits.get(e.id) ?? []).map(x => x.id)]);
    const row: OperatorApplication = { tick: e.tick, eventId: e.id, practiceId: e.gameId, predicted, observedCandidates, sourceIds,
      deployed: observedCandidates.length === 1 ? observedCandidates[0] : predicted,
      basis: observedCandidates.length === 1 ? 'recorded-proxy' : predicted ? 'modelled' : 'unresolved' };
    // Feedback is for the PREVIOUS application to this same practice, not the
    // move chosen after seeing this result. Each contact gives at most one cost.
    const previous = pending.get(e.gameId);
    if (previous) {
      const a = counters.get(previous);
      const contradictionIds = anomalies.get(e.id) ?? [];
      const result = !e.success || contradictionIds.length ? 'friction' : 'reinforcement';
      if (a) { a[result]++; for (const id of [e.id, ...contradictionIds]) a.sources.add(id); }
      row.feedback = { operator: previous, result, sourceIds: [e.id, ...contradictionIds] };
    }
    for (const operator of observedCandidates) expose(operator, sourceIds);
    for (const s of told.get(e.id) ?? []) {
      const older = index.get(s.episodeId), teacher = w.people.find(q => q.id === s.fromId);
      if (!older || !teacher) continue;
      for (const operator of observedOperatorCandidates(w, teacher, older, index, teacherPosits.get(teacher.id)?.get(older.id) ?? [])) expose(operator, [s.id, e.id, older.id]);
      if (!s.explanationHeld) expose('Ritual Preservation', [s.id, e.id]);
    }
    const xs = posits.get(e.id) ?? [];
    trust += xs.filter(x => x.state === 'came-to-trust').length;
    repair += xs.filter(x => x.aboutId === p.id && x.state === 'unattending').length;
    practical += xs.filter(x => x.state === 'knows-the-work' || x.state === 'came-to-trust').length;
    if (row.deployed) pending.set(e.gameId, row.deployed);
    applications.push(row);
    recordTransitions(before, e.tick, [...sourceIds, ...(row.feedback?.sourceIds ?? [])]);
  }
  while (takingIndex < takings.length) { const t = takings[takingIndex++]; if (t) applyTaking(t); }
  return { personId: p.id, throughTick, states: OPERATORS.map(stateOf), applications,
    transitions: transitions.sort((a, b) => a.tick - b.tick), gaps: [
      'Deployments and exhaustion are analytical hypotheses, not newly discovered historical decisions.',
      'Successful work/repetition reinforces a habit; it does not establish causal truth or normative acceptance.',
      'Qualification proxies self-ascribed inattention, not a recorded doctrine narrowed by conditions.',
      'Authority Substitution proxies teacher-attributed disagreement, not a recorded change of allegiance.',
      'Radical Empiricism proxies practical trust, not proof that etiologies were discarded.',
      'No explicit genealogical motive-reading is archived; takings only open a possible habit.',
      'Current emotional and status aggregates cannot reconstruct earlier films; no childhood is invented.',
      ...(undatedStories ? [`${undatedStories} received stories lack a dated personal telling and are excluded.`] : []),
    ] };
}

/** Held-out evaluation against independent, unambiguous action proxies. Baselines
 * are learned from the training prefix only. This is NOT a test of actual inner
 * philosophy, and never scores predictions against its own inferred deployments. */
export function evaluateOperatorPredictions(trace: OperatorTrajectory, holdoutTick = 9000) {
  const train = trace.applications.filter(a => a.tick < holdoutTick && a.observedCandidates.length === 1);
  const counts = new Map<InterpretiveOperator, number>();
  for (const a of train) { const o = a.observedCandidates[0]; if (o) counts.set(o, (counts.get(o) ?? 0) + 1); }
  const majority = [...counts].sort((a, b) => b[1] - a[1] || OPERATORS.indexOf(a[0]) - OPERATORS.indexOf(b[0]))[0]?.[0];
  let last = train.at(-1)?.observedCandidates[0];
  let evaluated = 0, correct = 0, covered = 0, majorityCorrect = 0, persistenceCorrect = 0;
  for (const a of trace.applications.filter(a => a.tick >= holdoutTick)) {
    if (a.observedCandidates.length !== 1) continue;
    const actual = a.observedCandidates[0]; evaluated++;
    if (a.predicted) covered++;
    if (a.predicted === actual) correct++;
    if (majority === actual) majorityCorrect++;
    if (last === actual) persistenceCorrect++;
    last = actual;
  }
  return { holdoutTick, evaluated, covered, correct, majorityCorrect, persistenceCorrect };
}