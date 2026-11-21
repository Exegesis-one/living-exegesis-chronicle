// bun scripts/diag-patch.ts <seed...>   PATCH=1 turns patchy persistent food on. Compares the traits of the eaters that stand at the end of the descent.
import { buildEvolutionaryWorld } from '../src/lib/evolutionary-world';
import { emptyAmnesiac } from '../src/lib/amnesiac';
import { RADIATE } from '../src/lib/trophic-fork'; import { PATCH, DANGER, SEASON, FLOCK } from '../src/lib/trophic-fork'; import { calendarOf } from '../src/lib/calendar'; import { worldSeedOf } from '../src/lib/community-text';
FLOCK.on = !!process.env.FLOCK; if (process.env.FLOCKCFG) Object.assign(FLOCK, JSON.parse(process.env.FLOCKCFG)); SEASON.on = !!process.env.SEASON; if (process.env.SEASONCFG) Object.assign(SEASON, JSON.parse(process.env.SEASONCFG)); RADIATE.rich = true; RADIATE.RETURN = 1; RADIATE.SETTLE = 60; PATCH.on = !!process.env.PATCH; if (process.env.RHO) PATCH.RHO = +process.env.RHO; DANGER.on = !!process.env.DANGER; if (process.env.DANGERCFG) Object.assign(DANGER, JSON.parse(process.env.DANGERCFG)); if (process.env.RAD) Object.assign(RADIATE, JSON.parse(process.env.RAD)); if (process.env.PATCHCFG) Object.assign(PATCH, JSON.parse(process.env.PATCHCFG));
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
// k-means (k=3, farthest-point start) on (sensing, memory, mobility); R2 = share of variance the three groups hold, against the same count of draws from independent normals with the same means and sds.
const D = ['sensing', 'memory', 'mobility'];
function kmeans(pts: number[][], k = 3) {
  const d2 = (a: number[], b: number[]) => a.reduce((s, x, i) => s + (x - b[i]!) ** 2, 0), cs = [pts[0]!];
  while (cs.length < k) cs.push(pts.reduce((b, p) => Math.min(...cs.map(c => d2(p, c))) > Math.min(...cs.map(c => d2(b, c))) ? p : b));
  let asg: number[] = [];
  for (let it = 0; it < 30; it++) { asg = pts.map(p => cs.reduce((bi, c, i) => d2(p, c) < d2(p, cs[bi]!) ? i : bi, 0)); for (let i = 0; i < k; i++) { const m = pts.filter((_, j) => asg[j] === i); if (m.length) cs[i] = D.map((_, d) => mean(m.map(p => p[d]!))); } }
  const mu = D.map((_, d) => mean(pts.map(p => p[d]!))), tot = pts.reduce((s, p) => s + d2(p, mu), 0), within = pts.reduce((s, p, j) => s + d2(p, cs[asg[j]!]!), 0);
  return { r2: 1 - within / Math.max(1e-9, tot), cs, sizes: cs.map((_, i) => asg.filter(a => a === i).length) };
}
for (const seed of process.argv.slice(2)) {
  if (process.env.SEASONCAL) { SEASON.on = true; SEASON.AMP = 0.8 * calendarOf(worldSeedOf({ ...emptyAmnesiac(), worldSeed: +seed } as any)).amp; console.log(`  calendar amp -> SEASON.AMP ${SEASON.AMP.toFixed(2)}`); }
  const d: any = buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: +seed } as any, true), nodes = (d.descent ?? d).radiation.nodes as any[];
  const live = nodes.filter(n => n.extinctAt === undefined && n.niche === 'ingestor'), hv = nodes.filter(n => n.extinctAt === undefined && n.niche === 'harvester');
  const f = (k: string) => { const a = live.map(n => n.traits[k] as number), m = mean(a); return `${m.toFixed(2)}±${Math.sqrt(mean(a.map(x => (x - m) ** 2))).toFixed(2)}`; };
  const pts = live.map(n => D.map(k => n.traits[k] as number)), km = kmeans(pts), mu = D.map((_, d) => mean(pts.map(p => p[d]!))), sd = D.map((_, d) => Math.sqrt(mean(pts.map(p => (p[d]! - mu[d]!) ** 2))));
  let u = 12345; const rnd = () => (u = (u * 1664525 + 1013904223) % 4294967296) / 4294967296, gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(6.2831853 * rnd());
  const nullR = mean(Array.from({ length: 20 }, () => kmeans(pts.map(() => D.map((_, d) => Math.max(0, Math.min(1, mu[d]! + sd[d]! * gauss())))) ).r2));
  console.log(`  groups R2 ${km.r2.toFixed(2)} (null ${nullR.toFixed(2)}): ` + km.cs.map((c, i) => `[${c.map(x => x.toFixed(2)).join(' ')}]x${km.sizes[i]}`).join(' '));
  console.log(`seed ${seed} patch=${PATCH.on}: ${nodes.length} nodes, ${live.length} eaters, ${hv.length} makers | sensing ${f('sensing')} memory ${f('memory')} mobility ${f('mobility')} cohesion ${f('cohesion')} manip ${f('manipulation')} size ${f('size')} | gens ${Math.max(...nodes.map(n => n.generation))}`);
}
