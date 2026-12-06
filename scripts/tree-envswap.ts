// Which environment parameters let the multicellular scaffold produce bodies? Start from Tony's hand-set environment and move one group at a time to candidate 1's values.
//   bun scripts/tree-envswap.ts <group> [firstSeed=53001] [count=24] [epochs=2400]
import { readFileSync } from 'node:fs';
import { runTree, TUNE, type TolEnv } from '../src/lib/tree-of-life';
const [group = 'none', s0 = '53001', n = '24', ep = '2400'] = process.argv.slice(2);
const HIS = { light: 1.2, vent: 0.8, supply: 0.5, patch: 0.5, seasonAmp: 0.3, seasonPeriod: 100, seasonNoise: 0.3, disturb: 0.03, mu: 0.05, hgt: 0.01, esym: 0.006, oxSink: 0.004, disperse: 0.08 } as unknown as Record<string, number>;
const C1 = (JSON.parse(readFileSync('public/prebake/ecology-candidates.json', 'utf8')).candidates as { env: Record<string, number> }[])[1]!.env;
const GROUPS: Record<string, string[]> = { none: [], energy: ['light', 'vent'], space: ['supply', 'patch'], season: ['seasonAmp', 'seasonPeriod', 'seasonNoise'], disturb: ['disturb'], mutation: ['mu', 'esym', 'hgt'], gases: ['oxSink', 'disperse'], three: ['light', 'vent', 'disturb', 'mu', 'esym', 'hgt'], all: Object.keys(HIS) };
const env = { ...HIS }; for (const k of GROUPS[group]!) env[k] = C1[k]!;
Object.assign(TUNE, { diffLimit: 0.05, diffFrom: 1.5, bigNiche: 1, facultative: 0.01, gape: 0.9 });
let withMc = 0, euk = 0, runs = 0, lin = 0;
for (let i = 0; i < +n; i++) { const r = runTree(env as unknown as TolEnv, +s0 + i, +ep, true); runs++; const m = r.roster.filter(q => Number(q['mc']) > 0.4 && Number(q['cmp']) > 0.4 && Number(q['pop']) > 0.3); if (m.length) withMc++; lin += m.length; euk += r.roster.filter(q => Number(q['cmp']) > 0.5).length; }
console.log(JSON.stringify({ group, moved: GROUPS[group], runs, runsWithBody: withMc, bodyLineages: lin, eukaryotes: +(euk / runs).toFixed(1) }));
