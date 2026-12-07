// Rungs beyond the body, posited from the traits a lineage already has (nothing is added or favoured): motile body, predatory body, large body, body high in the food chain.
//   bun scripts/tree-beyond.ts <env s2|s3> <firstSeed> <count> <epochs>
import { runTree, TUNE, type TolEnv } from '../src/lib/tree-of-life';
const [name = 's2', s0 = '57001', n = '8', ep = '12000'] = process.argv.slice(2);
const HIS = { light: 1.2, vent: 0.8, supply: 0.5, patch: 0.5, seasonAmp: 0.3, seasonPeriod: 100, seasonNoise: 0.3, disturb: 0.03, mu: 0.05, hgt: 0.01, esym: 0.006, oxSink: 0.004, disperse: 0.08 } as unknown as Record<string, number>;
const SIX: Record<string, object> = { s2: { light: 2.25, vent: 1.67, disturb: 0.118, mu: 0.136, esym: 0.0215, hgt: 0.015 }, s3: { light: 1.76, vent: 1.85, disturb: 0.165, mu: 0.109, esym: 0.0266, hgt: 0.011 } };
Object.assign(TUNE, { diffLimit: 0.05, diffFrom: 1.5, bigNiche: 1, facultative: 0.01, gape: 0.9, sex: 1 });
const out: Record<string, number> = { runs: 0, body: 0, motileBody: 0, predBody: 0, largeBody: 0, topBody: 0, motilePredBody: 0, anyPredator: 0, anyMotile: 0, anyMotilePredator: 0, bodyEaten: 0 };
for (let i = 0; i < +n; i++) { const r = runTree({ ...HIS, ...SIX[name]! } as unknown as TolEnv, +s0 + i, +ep, true); out.runs!++;
  const body = r.roster.filter(q => Number(q['pop']) > 0.3 && Number(q['mc']) > 0.4 && Number(q['cmp']) > 0.4); if (body.length) out.body!++;
  const f = (g: (q: Record<string, unknown>) => boolean) => body.some(q => g(q as Record<string, unknown>));
  const all = r.roster.filter(q => Number(q['pop']) > 0.3); if (all.some(q => Number(q['pred']) > 0.3)) out.anyPredator!++; if (all.some(q => Number(q['mot']) > 0.3)) out.anyMotile!++; if (all.some(q => Number(q['mot']) > 0.3 && Number(q['pred']) > 0.3)) out.anyMotilePredator!++;
  if (f(q => Number(q['mot']) > 0.4)) out.motileBody!++; if (f(q => Number(q['pred']) > 0.3)) out.predBody!++; if (f(q => Number(q['size']) > 3)) out.largeBody!++; if (f(q => Number(q['tl']) > 3)) out.topBody!++; if (f(q => Number(q['mot']) > 0.4 && Number(q['pred']) > 0.3)) out.motilePredBody!++; }
console.log(JSON.stringify({ env: name, epochs: +ep, ...out }));
