// bun scripts/measure-information.ts [hunt-trace.json]
// Learnable information: how much a world lets knowledge change outcomes, and how much of it the agents can reach.
//  A. Patch descent: for each persistence × cue-noise setting, the best mean gain over an even share (1.0) that any strategy (sensing, memory, mobility) can get, which strategy that is,
//     and what remembering adds (best with memory vs best without).
//  B. Hunting: mutual information between the site herd level (a cue) and hunt success, from a hunt trace, and the share of it the agents can observe (none: herd level is not sensed).
import { readFileSync } from 'fs';
import { hash } from '../src/lib/library';
import { PATCH, patchGainOf, patchesFor } from '../src/lib/trophic-fork';
const grid = [0, 0.25, 0.5, 0.75, 1], mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
PATCH.on = true;
console.log('A. patch descent — gain over an even share (1.00) a strategy can reach; "worth" is what adding a trait at its best setting of the others is worth (no upkeep counted)');
console.log('persist noise  best gain  best strategy [sens mem mob]   worth of sensing   memory   mobility');
for (const rho of [0.05, 0.5, 0.95]) for (const noise of [0.1, 1.2, 3]) {
  PATCH.RHO = rho; PATCH.NOISE = noise; const GENS = 40, CH = 12, gens: { now: number[]; prev: number[]; u: (t: string) => number }[] = [];
  for (let c = 0; c < CH; c++) { let raw: number[] = [], prev: number[] = []; for (let g = 1; g <= GENS; g++) { const u = (t: string) => (hash(`info:${c}:${g}:${t}`) % 100000) / 100000, pf = patchesFor(raw, u); gens.push({ now: pf.now, prev, u }); prev = pf.now; raw = pf.raw; } }
  const gain = new Map<string, number>(); for (const s of grid) for (const m of grid) for (const v of grid) gain.set(`${s}|${m}|${v}`, mean(gens.map(G => patchGainOf(G.now, G.prev, { sensing: s, memory: m, mobility: v }, G.u))));
  const all = [...gain], best = all.reduce((a, b) => (b[1] > a[1] ? b : a)), top = (i: number, val: string) => Math.max(...all.filter(([k]) => k.split('|')[i] === val).map(x => x[1]));
  const worth = [0, 1, 2].map(i => top(i, '1') - top(i, '0'));
  console.log(`${String(rho).padEnd(7)} ${String(noise).padEnd(6)} ${best[1].toFixed(3).padEnd(10)} [${best[0].split('|').join(' ')}]`.padEnd(46) + worth.map(x => x.toFixed(3).padStart(8)).join('      '));
}
const tr = process.argv[2]; if (tr) {
  const rows: { herb: number; ok: boolean }[] = JSON.parse(readFileSync(tr, 'utf8')), srt = rows.map(r => r.herb).sort((a, b) => a - b), cut = [srt[Math.floor(srt.length / 3)]!, srt[Math.floor(2 * srt.length / 3)]!], bin = (h: number) => (h < cut[0]! ? 0 : h < cut[1]! ? 1 : 2);
  const H = (ps: number[]) => -ps.filter(p => p > 0).reduce((s, p) => s + p * Math.log2(p), 0), n = rows.length, pOk = rows.filter(r => r.ok).length / n, hOut = H([pOk, 1 - pOk]);
  let cond = 0; for (let b = 0; b < 3; b++) { const rs = rows.filter(r => bin(r.herb) === b), p = rs.filter(r => r.ok).length / Math.max(1, rs.length); cond += rs.length / n * H([p, 1 - p]); }
  console.log(`\nB. hunting — ${n} hunts; success ${(100 * pOk).toFixed(0)}%; H(outcome) ${hOut.toFixed(3)} bits; I(herd level; outcome) ${(hOut - cond).toFixed(3)} bits (${(100 * (hOut - cond) / hOut).toFixed(0)}% of the outcome); reachable by agents: 0 (herd level is not sensed)`);
}
