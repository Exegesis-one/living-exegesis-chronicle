// Random search over the six parameters found to matter for bodies (light, vent, disturb, mu, esym, hgt); the rest are Tony's hand-set values.
//   bun scripts/tree-envsearch.ts search <part 0|1> <settings=30> <seeds=8> [seedBlock=54001]   -> JSON lines
//   bun scripts/tree-envsearch.ts check '<json env six>' <firstSeed> <count>     -> validation on fresh seeds
import { runTree, TUNE, type TolEnv } from '../src/lib/tree-of-life';
import { hash } from '../src/lib/library';
const HIS = { light: 1.2, vent: 0.8, supply: 0.5, patch: 0.5, seasonAmp: 0.3, seasonPeriod: 100, seasonNoise: 0.3, disturb: 0.03, mu: 0.05, hgt: 0.01, esym: 0.006, oxSink: 0.004, disperse: 0.08 } as unknown as Record<string, number>;
Object.assign(TUNE, { diffLimit: 0.05, diffFrom: 1.5, bigNiche: 1, facultative: 0.01, gape: 0.9 });
const score = (env: Record<string, number>, s0: number, n: number) => { let body = 0, euk = 0, lin = 0, pred = 0, both = 0; for (let i = 0; i < n; i++) { const r = runTree(env as unknown as TolEnv, s0 + i, 2400, true); const m = r.roster.filter(q => Number(q['mc']) > 0.4 && Number(q['cmp']) > 0.4 && Number(q['pop']) > 0.3); const pr = r.roster.some(q => Number(q['pred']) > 0.3 && Number(q['pop']) > 0.03); if (m.length) body++; if (pr) pred++; if (pr && m.length) both++; lin += m.length; euk += r.roster.filter(q => Number(q['cmp']) > 0.5).length; } return { runsWithBody: body, runsWithPredator: pred, runsWithBoth: both, bodyLineages: lin, eukaryotes: +(euk / n).toFixed(1), runs: n }; };
const [mode, a, b, c, d] = process.argv.slice(2);
if (mode === 'search') { const part = +a!, N = +(b ?? 30), S = +(c ?? 8);
  for (let k = part; k < N; k += 2) { const u = (j: string) => (hash(`envsearch:${k}:${j}`) % 100000) / 100000, lerp = (lo: number, hi: number, j: string) => lo + (hi - lo) * u(j);
    const six = { light: +lerp(0.8, 3, 'l').toFixed(2), vent: +lerp(0.5, 2.5, 'v').toFixed(2), disturb: +lerp(0.01, 0.25, 'd').toFixed(3), mu: +lerp(0.03, 0.15, 'm').toFixed(3), esym: +lerp(0.004, 0.03, 'e').toFixed(4), hgt: +lerp(0, 0.02, 'h').toFixed(3) };
    console.log(JSON.stringify({ k, six, ...score({ ...HIS, ...six }, +(d ?? 54001), S) })); } }
else { const six = JSON.parse(a!); console.log(JSON.stringify({ six, seeds: `${b}+${c}`, ...score({ ...HIS, ...six }, +b!, +c!) })); }
