// bun scripts/seed-potential.ts <seed...>   (PATCH=1 for the patchy-food descent)
// A fast, descent-only reading of how much a seed offers people to exploit and learn from, before any world is baked. A vector, not a score:
//  gate     a land-dwelling sapient lineage stands (without it nothing else matters)
//  land     share of living kinds on dry ground, and the spread of habitats (a gradient to read)
//  game     living eaters that people can hunt (smaller than they are, mobile) and eaters that hunt them (larger)
//  makers   living makers on land (something to gather)
//  diverse  how much the living eaters differ in sensing, memory and mobility (strategies), and how far three groups explain it beyond a normal blob
import { buildEvolutionaryWorld } from '../src/lib/evolutionary-world';
import { emptyAmnesiac } from '../src/lib/amnesiac';
import { RADIATE, PATCH, LAND } from '../src/lib/trophic-fork';
RADIATE.rich = true; RADIATE.RETURN = 1; RADIATE.SETTLE = 60; if (process.env.PATCH) { PATCH.on = true; RADIATE.SENSE = 0.05; }
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length), sd = (a: number[]) => { const m = mean(a); return Math.sqrt(mean(a.map(x => (x - m) ** 2))); };
const D = ['sensing', 'memory', 'mobility'];
function kmeans(pts: number[][], k = 3) {
  const d2 = (a: number[], b: number[]) => a.reduce((s, x, i) => s + (x - b[i]!) ** 2, 0), cs = [pts[0]!];
  while (cs.length < k) cs.push(pts.reduce((b, p) => Math.min(...cs.map(c => d2(p, c))) > Math.min(...cs.map(c => d2(b, c))) ? p : b));
  let asg: number[] = [];
  for (let it = 0; it < 30; it++) { asg = pts.map(p => cs.reduce((bi, c, i) => d2(p, c) < d2(p, cs[bi]!) ? i : bi, 0)); for (let i = 0; i < k; i++) { const m = pts.filter((_, j) => asg[j] === i); if (m.length) cs[i] = D.map((_, d) => mean(m.map(p => p[d]!))); } }
  const mu = D.map((_, d) => mean(pts.map(p => p[d]!))), tot = pts.reduce((s, p) => s + d2(p, mu), 0), within = pts.reduce((s, p, j) => s + d2(p, cs[asg[j]!]!), 0);
  return 1 - within / Math.max(1e-9, tot);
}
console.log('seed   gate  kinds(eat/make/rec)  land  habSd  game  hunters  landMakers  diverse(sd)  groups>null');
for (const seed of process.argv.slice(2)) {
  try {
    const d: any = buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: +seed } as any, true), r = (d.descent ?? d).radiation, nodes = r.nodes as any[], live = nodes.filter(n => n.extinctAt === undefined);
    const sap = nodes.find(n => n.id === r.sapientId), mine = sap?.traits.size ?? 0.5, eat = live.filter(n => n.niche === 'ingestor'), mk = live.filter(n => n.niche === 'harvester'), rec = live.filter(n => n.niche === 'recycler');
    const gate = !!sap && sap.extinctAt === undefined && (sap.habitat ?? 0) >= LAND, hab = live.map(n => n.habitat ?? 0);
    const game = eat.filter(n => n.traits.size < mine * 0.8 && n.traits.mobility > 0.3 && (n.habitat ?? 0) >= 0.4).length, hunters = eat.filter(n => n.traits.size > mine && (n.habitat ?? 0) >= 0.4).length, landMk = mk.filter(n => (n.habitat ?? 0) >= 0.5).length;
    const pts = eat.map(n => D.map(k => n.traits[k] as number)), div = mean(D.map((_, i) => sd(pts.map(p => p[i]!)))), R = pts.length >= 6 ? kmeans(pts) : 0;
    let u = 777, nullR = 0; const rnd = () => (u = (u * 1664525 + 1013904223) % 4294967296) / 4294967296, g = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(6.2831853 * rnd());
    if (pts.length >= 6) { const mu = D.map((_, i) => mean(pts.map(p => p[i]!))), s = D.map((_, i) => sd(pts.map(p => p[i]!))); nullR = mean(Array.from({ length: 10 }, () => kmeans(pts.map(() => D.map((_, i) => Math.max(0, Math.min(1, mu[i]! + s[i]! * g()))))))); }
    console.log(`${String(seed).padEnd(6)} ${gate ? 'yes ' : 'NO  '}  ${eat.length}/${mk.length}/${rec.length}`.padEnd(30) + `${(hab.filter(h => h >= 0.5).length / Math.max(1, hab.length)).toFixed(2)}  ${sd(hab).toFixed(2)}   ${String(game).padStart(3)}   ${String(hunters).padStart(5)}   ${String(landMk).padStart(7)}      ${div.toFixed(2)}        ${(R - nullR).toFixed(2)}`);
  } catch (e) { console.log(`${seed} failed: ${(e as Error).message.slice(0, 80)}`); }
}
