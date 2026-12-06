// Compartment and heredity rungs: from many random starts, how many distinct compositional attractors does a chemistry have, do they grow at different rates, and do daughters stay on their parent's attractor?
//   bun scripts/chem-gard.ts [chemistries=10] [starts=10] [splits=25]
import { buildGard, lineage, cosine } from '../src/lib/substrate-gard';
const [nc = '10', ns = '10', sp = '25'] = process.argv.slice(2);
for (const scale of [1, 3, 10, 30]) {
  let base = 0, baseN = 0, withTwo = 0, atts = 0, fid = 0, fidN = 0, gap = 0, gapN = 0;
  for (let c = 1; c <= +nc; c++) { const g = buildGard(c * 17, { types: 30, density: 0.15, scale, N0: 60, kf: 1, kb: 0.1 });
    const ends: { comp: number[]; time: number }[] = [], runs: number[][][] = [];
    for (let s = 0; s < +ns; s++) { const L = lineage(g, c * 1000 + s, +sp); if (L.comps.length < +sp - 2) continue; const tail = L.comps.slice(-5), mean = tail[0]!.map((_, i) => tail.reduce((a, v) => a + v[i]!, 0) / tail.length); ends.push({ comp: mean, time: L.times.slice(-5).reduce((a, b) => a + b, 0) / 5 }); runs.push(L.comps); }
    const cl: { comp: number[]; times: number[] }[] = []; for (const e of ends) { const f = cl.find(q => cosine(q.comp, e.comp) > 0.9); if (f) f.times.push(e.time); else cl.push({ comp: e.comp, times: [e.time] }); }
    atts += cl.length; if (cl.length >= 2) { withTwo++; const m = cl.map(q => q.times.reduce((a, b) => a + b, 0) / q.times.length); gap += Math.max(...m) / Math.min(...m); gapN++; }
    for (let a = 0; a + 1 < runs.length; a += 2) for (let i = 10; i < runs[a]!.length && i < runs[a + 1]!.length; i++) { baseN++; if (cosine(runs[a]![i]!, runs[a + 1]![i]!) > 0.9) base++; }
    for (const comps of runs) for (let i = 10; i < comps.length - 1; i++) { fidN++; if (cosine(comps[i]!, comps[i + 1]!) > 0.9) fid++; } }
  console.log(JSON.stringify({ scale, chemistries: +nc, meanAttractors: +(atts / +nc).toFixed(2), withTwoOrMore: withTwo, growthGap: gapN ? +(gap / gapN).toFixed(2) : 0, daughterFidelity: fidN ? +(fid / fidN).toFixed(2) : 0, unrelatedBaseline: baseN ? +(base / baseN).toFixed(2) : 0 }));
}
