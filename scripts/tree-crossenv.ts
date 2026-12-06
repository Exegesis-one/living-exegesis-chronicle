// Cross-check of the multicellular scaffold in another environment and on another seed set, with both counting rules.
//   bun scripts/tree-crossenv.ts <env: porter|cand0|cand1> <firstSeed> <count> <epochs>
import { readFileSync } from 'node:fs';
import { runTree, TUNE, type TolEnv } from '../src/lib/tree-of-life';
const [which = 'porter', s0 = '53001', n = '24', ep = '2400'] = process.argv.slice(2);
const PORTER: TolEnv = { light: 1.2, vent: 0.8, supply: 0.5, patch: 0.5, seasonAmp: 0.3, seasonPeriod: 100, seasonNoise: 0.3, disturb: 0.03, mu: 0.05, hgt: 0.01, esym: 0.006, oxSink: 0.004, disperse: 0.08 } as TolEnv;
const cands = (JSON.parse(readFileSync('public/prebake/ecology-candidates.json', 'utf8')).candidates as { env: TolEnv }[]);
const env = which === 'porter' ? PORTER : cands[+which.replace('cand', '')]!.env;
Object.assign(TUNE, { diffLimit: 0.05, diffFrom: 1.5, bigNiche: 1, facultative: 0.01, gape: 0.9 });
let mine = 0, his = 0, euk = 0, runs = 0; const per: string[] = [];
for (let i = 0; i < +n; i++) { const seed = +s0 + i, r = runTree(env, seed, +ep, true); runs++;
  const m = r.roster.filter(q => Number(q['mc']) > 0.4 && Number(q['cmp']) > 0.4), h = m.filter(q => Number(q['pop']) > 0.3); if (m.length) mine++; if (h.length) his++; euk += r.roster.filter(q => Number(q['cmp']) > 0.5).length; per.push(`${seed}:${m.length}/${h.length}/${Math.max(0, ...m.map(q => Number(q['pop']))).toFixed(2)}`); }
console.log(JSON.stringify({ env: which, seeds: `${s0}+${n}`, epochs: +ep, runs, withMc_anyAlive: mine, withMc_tot0_3: his, eukaryotes: +(euk / runs).toFixed(1), perSeed_any_tot03_maxTot: per.join(' ') }));
