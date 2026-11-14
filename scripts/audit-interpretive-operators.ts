/** Run one seed per process to isolate the legacy biological caches. */
import { writeFileSync } from 'node:fs';
import { emptyAmnesiac } from '../src/lib/amnesiac';
import { buildEvolutionaryWorld } from '../src/lib/evolutionary-world';
import { foundNativeCivilization, growNativeCivilization } from '../src/lib/native-civilization';
import { detectAnomalies } from '../src/lib/anomaly-archive';
import { cohortsOf } from '../src/lib/controversy-network';
import { evaluateOperatorPredictions, OPERATORS, traceOperatorHistory } from '../src/lib/interpretive-operators';

const seed = Number(process.argv[2]);
if (![23, 42].includes(seed)) throw new Error('Supply seed 23 or 42; one seed per process.');
let w = foundNativeCivilization(buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: seed }, true));
w = growNativeCivilization(w, 12000, false);
const anomalies = detectAnomalies(w), cohorts = cohortsOf(w.people);
const rows = w.people.map(p => {
  const t = traceOperatorHistory(w, p, { anomalies });
  const evaluation = evaluateOperatorPredictions(t);
  return { personId: p.id, cohort: cohorts.get(p.id), dead: p.diedAt !== undefined,
    contacts: t.applications.length, contradictions: anomalies.filter(a => a.holderId === p.id).length,
    states: t.states.map(({ sourceIds, ...s }) => ({ ...s, citations: sourceIds.length })),
    transitions: t.transitions, evaluation,
    observed: Object.fromEntries(OPERATORS.map(o => [o, t.applications.filter(a => a.observedCandidates.includes(o)).length])),
    modelledApplications: t.applications.filter(a => a.basis === 'modelled').length,
    unresolvedApplications: t.applications.filter(a => a.basis === 'unresolved').length,
    gaps: t.gaps };
});
const total = (key: 'evaluated' | 'covered' | 'correct' | 'majorityCorrect' | 'persistenceCorrect') => rows.reduce((s, r) => s + r.evaluation[key], 0);
const report = { seed, ticks: w.ticks, people: rows.length, living: rows.filter(r => !r.dead).length,
  evaluation: Object.fromEntries(['evaluated', 'covered', 'correct', 'majorityCorrect', 'persistenceCorrect'].map(k => [k, total(k as Parameters<typeof total>[0])])),
  cohorts: ['Founders', 'Early-born', 'Middle-born', 'Late-born'].map(cohort => {
    const rs = rows.filter(r => r.cohort === cohort);
    return { cohort, people: rs.length, contacts: rs.reduce((s, r) => s + r.contacts, 0),
      exhausted: rs.flatMap(r => r.transitions).filter(t => t.to === 'Exhausted').length,
      friction: Object.fromEntries(OPERATORS.map(o => [o, rs.reduce((s, r) => s + (r.states.find(x => x.operator === o)?.friction ?? 0), 0)])),
      observed: Object.fromEntries(OPERATORS.map(o => [o, rs.reduce((s, r) => s + r.observed[o], 0)])) };
  }), rows,
  boundary: 'Proxy classifications, not observed inner philosophy. Exhaustion is modelled. No motives or testimony generated.' };
const output = `.lovable/operator-audit-seed-${seed}.json`;
writeFileSync(output, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ output, ...report, rows: undefined }, null, 2));