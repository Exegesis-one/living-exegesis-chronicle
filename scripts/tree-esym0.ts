// Ablation: best multicellular setting with endosymbiosis switched off (env.esym = 0). Do eukaryotes / bodies still arise?
import { readFileSync } from 'node:fs';
import { runTree, TUNE, type TolEnv } from '../src/lib/tree-of-life';
const [inp, reps = '12', which = '2'] = process.argv.slice(2); const cands = (JSON.parse(readFileSync(inp!, 'utf8')).candidates as { env: TolEnv }[]).slice(0, +which);
Object.assign(TUNE, { diffLimit: 0.05, diffFrom: 1.5, bigNiche: 1, facultative: 0.01, gape: 0.9 });
for (const off of [false, true]) { let runs = 0, mcRuns = 0, euk = 0, sc = 0;
  for (const c of cands) for (let i = 0; i < +reps; i++) { const env = off ? { ...c.env, esym: 0 } : c.env; const r = runTree(env, 50000 + 19 * i, 2400, true); runs++; sc += r.score;
    const m = r.roster.filter(q => Number(q['mc']) > 0.4 && Number(q['cmp']) > 0.4).length; if (m) mcRuns++; euk += r.roster.filter(q => Number(q['cmp']) > 0.5).length; }
  console.log(JSON.stringify({ esym: off ? 0 : 'as candidate', runs, runsWithMc: mcRuns, eukaryotes: +(euk / runs).toFixed(2), score: +(sc / runs).toFixed(2) })); }
