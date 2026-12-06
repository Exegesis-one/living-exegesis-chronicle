// Rung: sexual reproduction. Best multicellular setting; arms sex off/on, with and without parasites. Natural runs.
import { readFileSync } from 'node:fs';
import { runTree, TUNE, type TolEnv } from '../src/lib/tree-of-life';
const [inp, reps = '8', which = '2'] = process.argv.slice(2); const cands = (JSON.parse(readFileSync(inp!, 'utf8')).candidates as { env: TolEnv }[]).slice(0, +which);
Object.assign(TUNE, { diffLimit: 0.05, diffFrom: 1.5, bigNiche: 1, facultative: 0.01, gape: 0.9 });
const arms = [{ n: 'sex off', sex: 0, kill: undefined }, { n: 'sex on', sex: 1, kill: undefined }, { n: 'sex on, no parasites', sex: 1, kill: 'par' as const }, { n: 'sex off, no parasites', sex: 0, kill: 'par' as const }];
for (const a of arms) { TUNE.sex = a.sex; let runs = 0, sc = 0, rich = 0, mc = 0, sexL = 0, euk = 0, sx = 0, sexKind = 0;
  for (const c of cands) for (let i = 0; i < +reps; i++) { const env: TolEnv = a.kill ? { ...c.env, kill: a.kill } : c.env; const r = runTree(env, 50000 + 19 * i, 2400, true); runs++; sc += r.score;
    const e = r.roster.filter(q => Number(q['cmp']) > 0.5); euk += e.length; sexL += e.filter(q => Number(q['sx'] ?? 0) > 0.3).length; sexKind += r.roster.filter(q => q['kind'] === 'sex').length; if (r.roster.some(q => Number(q['mc']) > 0.4 && Number(q['cmp']) > 0.4)) mc++; }
  console.log(JSON.stringify({ arm: a.n, runs, runsWithMc: mc, eukaryotes: +(euk / runs).toFixed(2), eukWithSx: +(sexL / runs).toFixed(2), recombinantLineages: +(sexKind / runs).toFixed(2), score: +(sc / runs).toFixed(2) })); }
