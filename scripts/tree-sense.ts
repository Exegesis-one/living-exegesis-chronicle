// Rung: a nervous system (sensing that steers movement). Does `sen` arise and persist, and is it selected or just drifting? Arms vary the upkeep cost; sen is read among lineages with pop > 0.3.
//   bun scripts/tree-sense.ts <env s2|his> <firstSeed> <count> <epochs> <senseCost> <senseGain>
import { runTree, TUNE, type TolEnv } from '../src/lib/tree-of-life';
const [name = 's2', s0 = '58001', n = '12', ep = '4000', cost = '0.02', gain = '6', disperse = '0.08', patch = '0.5'] = process.argv.slice(2);
const HIS = { light: 1.2, vent: 0.8, supply: 0.5, patch: 0.5, seasonAmp: 0.3, seasonPeriod: 100, seasonNoise: 0.3, disturb: 0.03, mu: 0.05, hgt: 0.01, esym: 0.006, oxSink: 0.004, disperse: 0.08 } as unknown as Record<string, number>;
const SIX: Record<string, object> = { s2: { light: 2.25, vent: 1.67, disturb: 0.118, mu: 0.136, esym: 0.0215, hgt: 0.015 } };
Object.assign(TUNE, { diffLimit: 0.05, diffFrom: 1.5, bigNiche: 1, facultative: 0.01, gape: 0.9, sense: +gain > 0 ? 1 : 0, senseCost: +cost, senseGain: +gain });
let runs = 0, anySen = 0, senMover = 0, nervBody = 0, L = 0, Ls = 0, wsen = 0, wtot = 0, bodyN = 0, bodyS = 0, nonN = 0, nonS = 0;
for (let i = 0; i < +n; i++) { const r = runTree({ ...HIS, ...SIX[name], disperse: +disperse, patch: +patch } as unknown as TolEnv, +s0 + i, +ep, true); runs++;
  const R = r.roster.filter(q => Number(q['pop']) > 0.3), S = R.filter(q => Number(q['sen']) > 0.3); if (S.length) anySen++; if (S.some(q => Number(q['mot']) > 0.3)) senMover++;
  const body = R.filter(q => Number(q['mc']) > 0.4 && Number(q['cmp']) > 0.4); if (body.some(q => Number(q['sen']) > 0.3)) nervBody++;
  L += R.length; Ls += S.length; for (const q of R) { wsen += Number(q['sen']) * Number(q['pop']); wtot += Number(q['pop']); } bodyN += body.length; bodyS += body.filter(q => Number(q['sen']) > 0.3).length; nonN += R.length - body.length; nonS += S.length - body.filter(q => Number(q['sen']) > 0.3).length; }
console.log(JSON.stringify({ env: name, epochs: +ep, senseCost: +cost, senseGain: +gain, disperse: +disperse, patch: +patch, runs, runsWithSensing: anySen, runsWithSensingMover: senMover, runsWithNervousBody: nervBody, shareLineagesSensing: +(Ls / Math.max(1, L)).toFixed(2), abundanceWeightedSen: +(wsen / Math.max(1, wtot)).toFixed(3), shareBodiesSensing: +(bodyS / Math.max(1, bodyN)).toFixed(2), shareNonBodySensing: +(nonS / Math.max(1, nonN)).toFixed(2) }));
