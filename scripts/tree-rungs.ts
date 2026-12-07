// How far up the ladder does each unaided run get? Per run: which rungs are present at the horizon, and the highest.
//   bun scripts/tree-rungs.ts <envname> <firstSeed> <count> <epochs>     envname: his | s2 | s3 | s1 | cand1
import { readFileSync } from 'node:fs';
import { runTree, TUNE, type TolEnv } from '../src/lib/tree-of-life';
const [name = 'his', s0 = '56001', n = '24', ep = '4000'] = process.argv.slice(2);
const HIS = { light: 1.2, vent: 0.8, supply: 0.5, patch: 0.5, seasonAmp: 0.3, seasonPeriod: 100, seasonNoise: 0.3, disturb: 0.03, mu: 0.05, hgt: 0.01, esym: 0.006, oxSink: 0.004, disperse: 0.08 } as unknown as Record<string, number>;
const SIX: Record<string, object> = { s1: { light: 2.37, vent: 1.45, disturb: 0.131, mu: 0.143, esym: 0.023, hgt: 0.012 }, s2: { light: 2.25, vent: 1.67, disturb: 0.118, mu: 0.136, esym: 0.0215, hgt: 0.015 }, s3: { light: 1.76, vent: 1.85, disturb: 0.165, mu: 0.109, esym: 0.0266, hgt: 0.011 } };
const env = name === 'cand1' ? (JSON.parse(readFileSync('public/prebake/ecology-candidates.json', 'utf8')).candidates[1].env) : { ...HIS, ...(SIX[name] ?? {}) };
Object.assign(TUNE, { diffLimit: 0.05, diffFrom: 1.5, bigNiche: 1, facultative: 0.01, gape: 0.9, sex: 1 });
const RUNGS = ['none', 'eukaryote', 'mitochondria', 'body', 'sexual body'] as const;
const reach = new Array(RUNGS.length).fill(0), top = new Array(RUNGS.length).fill(0); let runs = 0, eukN = 0, eukSx = 0, nbN = 0, nbSx = 0, bN = 0, bSx = 0;
for (let i = 0; i < +n; i++) { const r = runTree(env as unknown as TolEnv, +s0 + i, +ep, true); runs++;
  const R = r.roster.filter(q => Number(q['pop']) > 0.3), euk = R.filter(q => Number(q['cmp']) > 0.5), mito = euk.filter(q => Number(q['sym']) >= 1), body = R.filter(q => Number(q['mc']) > 0.4 && Number(q['cmp']) > 0.4), sexBody = body.filter(q => Number(q['sx'] ?? 0) > 0.3);
  const nb = euk.filter(q => !body.includes(q)); eukN += euk.length; eukSx += euk.filter(q => Number(q['sx'] ?? 0) > 0.3).length; nbN += nb.length; nbSx += nb.filter(q => Number(q['sx'] ?? 0) > 0.3).length; bN += body.length; bSx += body.filter(q => Number(q['sx'] ?? 0) > 0.3).length;
  const has = [true, euk.length > 0, mito.length > 0, body.length > 0, sexBody.length > 0]; has.forEach((h, k) => { if (h) reach[k]++; }); let hi = 0; has.forEach((h, k) => { if (h) hi = k; }); top[hi]++; }
console.log(JSON.stringify({ env: name, epochs: +ep, runs, reached: Object.fromEntries(RUNGS.map((r, k) => [r, reach[k]])), highest: Object.fromEntries(RUNGS.map((r, k) => [r, top[k]])), sxShare: { allEuk: +(eukSx / Math.max(1, eukN)).toFixed(2), nonBodyEuk: +(nbSx / Math.max(1, nbN)).toFixed(2), bodyLineages: +(bSx / Math.max(1, bN)).toFixed(2) } }));
