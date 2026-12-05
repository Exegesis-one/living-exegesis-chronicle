// Search environments for the ones that let complexity accumulate, then validate the winners on fresh seeds.
//   bun scripts/tree-sweep.ts search <shard> <out.json> [initial=40] [gens=2] [epochs=2400]
//   bun scripts/tree-sweep.ts validate <out.json> <reps=8> <in1.json> [in2.json ...]
import { writeFileSync, readFileSync } from 'node:fs';
import { runTree, ENV_KEYS, ENV_RANGE, DEFAULT_ENV, type TolEnv } from '../src/lib/tree-of-life';

function rng(a: number) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const [mode, ...args] = process.argv.slice(2);
const stat = (v: number[]) => { const m = v.reduce((a, b) => a + b, 0) / v.length; return { m, sd: Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length) }; };
const evalEnv = (env: TolEnv, seeds: number[], epochs: number) => { const rs = seeds.map(s => runTree(env, s, epochs, false)); const sc = rs.map(r => r.score); const { m, sd } = stat(sc); return { env, mean: m, sd, robust: m - 0.5 * sd, scores: sc, parts: rs.map(r => r.parts) }; };
const clampEnv = (e: TolEnv) => { for (const k of ENV_KEYS) { const [lo, hi] = ENV_RANGE[k]; e[k] = Math.min(hi, Math.max(lo, e[k])); } return e; };

if (mode === 'search') {
  const shard = +args[0]!, out = args[1]!, n0 = +(args[2] ?? 40), gens = +(args[3] ?? 2), epochs = +(args[4] ?? 2400);
  const r = rng(shard * 1000003 + 17); const seeds = (g: number) => [shard * 100 + g * 7 + 1, shard * 100 + g * 7 + 2];
  const rand = (): TolEnv => { const e = { ...DEFAULT_ENV }; for (const k of ENV_KEYS) { const [lo, hi] = ENV_RANGE[k]; e[k] = lo + r() * (hi - lo); } return e; };
  let pool = Array.from({ length: n0 }, () => evalEnv(rand(), seeds(0), epochs)); const all = [...pool];
  const log = () => { const b = [...all].sort((a, c) => c.robust - a.robust)[0]!; console.log(`shard ${shard} evaluated ${all.length} best robust ${b.robust.toFixed(3)} mean ${b.mean.toFixed(3)}`); };
  log();
  for (let g = 1; g <= gens; g++) {
    const parents = [...all].sort((a, b) => b.robust - a.robust).slice(0, 6); const kids: typeof pool = [];
    for (const p of parents) for (let c = 0; c < 4; c++) { const e = { ...p.env }; for (const k of ENV_KEYS) { const [lo, hi] = ENV_RANGE[k]; if (r() < 0.5) e[k] += (r() - 0.5) * (hi - lo) * 0.3 / g; } kids.push(evalEnv(clampEnv(e), seeds(g), epochs)); }
    all.push(...kids); log();
  }
  const top = [...all].sort((a, b) => b.robust - a.robust).slice(0, 8).map(x => ({ env: x.env, mean: x.mean, sd: x.sd, parts: x.parts }));
  writeFileSync(out, JSON.stringify({ shard, evaluated: all.length, top, all: all.map(x => ({ env: x.env, mean: x.mean, sd: x.sd })) }));
} else if (mode === 'validate') {
  const out = args[0]!, reps = +args[1]!, ins = args.slice(2); const epochs = 2400;
  const cands = ins.flatMap(f => (JSON.parse(readFileSync(f, 'utf8')).top as { env: TolEnv }[]).slice(0, 5).map(t => t.env));
  const seeds = Array.from({ length: reps }, (_, i) => 90000 + i * 13);
  const rows = cands.map((env, i) => { const v = evalEnv(env, seeds, epochs); console.log(`cand ${i}/${cands.length} mean ${v.mean.toFixed(3)} sd ${v.sd.toFixed(3)}`); return v; }).sort((a, b) => b.robust - a.robust);
  const best = rows.slice(0, 8).map((v, i) => { const reps2 = seeds.slice(0, 2).map(s => runTree(v.env, s, epochs, true)); const rep = reps2[0]!; return { rank: i + 1, env: v.env, mean: +v.mean.toFixed(4), sd: +v.sd.toFixed(4), scores: v.scores, parts: v.parts, pressure: rep.pressure, events: rep.events, series: rep.series, roster: rep.roster }; });
  // a control: default environment and the median candidate on the same seeds
  const ctrl = evalEnv({ ...DEFAULT_ENV }, seeds, epochs);
  writeFileSync(out, JSON.stringify({ reps, epochs, control: { env: DEFAULT_ENV, mean: ctrl.mean, sd: ctrl.sd }, candidates: best, tested: rows.length, allMeans: rows.map(r => +r.mean.toFixed(3)) }));
  console.log('control default', ctrl.mean.toFixed(3), 'best', best[0]!.mean, 'tested', rows.length);
}
