// Rung check: do multicellular lineages carry stable endosymbionts (mitochondria/plastids)? Best multicellular setting, natural runs.
//   bun scripts/tree-mito.ts <candidates.json> [reps=12] [which=2]
import { readFileSync } from 'node:fs';
import { runTree, TUNE, type TolEnv } from '../src/lib/tree-of-life';
const [inp, reps = '12', which = '2'] = process.argv.slice(2); const cands = (JSON.parse(readFileSync(inp!, 'utf8')).candidates as { env: TolEnv }[]).slice(0, +which);
Object.assign(TUNE, { diffLimit: 0.05, diffFrom: 1.5, bigNiche: 1, facultative: 0.01, gape: 0.9 });
let runs = 0, withMc = 0, mcSym = 0, mcTot = 0, eukSym = 0, eukTot = 0, mitoEv = 0, mcAfterSym = 0;
for (const c of cands) for (let i = 0; i < +reps; i++) { const r = runTree(c.env, 50000 + 19 * i, 2400, true); runs++;
  const mc = r.roster.filter(q => Number(q['mc']) > 0.4 && Number(q['cmp']) > 0.4), euk = r.roster.filter(q => Number(q['cmp']) > 0.5);
  if (mc.length) withMc++; mcTot += mc.length; mcSym += mc.filter(q => Number(q['sym']) >= 1).length; eukTot += euk.length; eukSym += euk.filter(q => Number(q['sym']) >= 1).length; }
console.log(JSON.stringify({ runs, runsWithMc: withMc, mcLineages: mcTot, mcWithSymbiont: mcSym, eukLineages: eukTot, eukWithSymbiont: eukSym }));
