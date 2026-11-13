import { startFlow, stepFlow, PROLOGUE_SECONDS } from '@/lib/primordial-flow';
import { settleTerrain } from '@/lib/world-canvas';
import { fertileCradle, replayInkEcology } from '@/lib/ink-ecology';
import { emptyAmnesiac } from '@/lib/amnesiac';
import { buildEvolutionaryWorld } from '@/lib/evolutionary-world';
const gini = (xs: number[]) => { const s = [...xs].sort((a,b)=>a-b), n=s.length, t=s.reduce((a,b)=>a+b,0); if(!t) return 0; let c=0; s.forEach((x,i)=>c+=(2*(i+1)-n-1)*x); return c/(n*t); };
import { it } from 'vitest';
it('probe',()=>{
const rows:any[]=[];
const seeds=[777,11,23,...Array.from({length:37},(_,i)=>1000+i*97)];
for (const seed of seeds) {
  let f = startFlow(seed); const t0=Date.now(); while (f.time < PROLOGUE_SECONDS) f = stepFlow(f, 1/30);
  const t = settleTerrain(f); const cells = (t as any).cells ?? t;
  const land = cells.filter((c:any)=>!c.sea);
  const res = land.map((c:any)=>c.moist*Math.log1p(c.acc));
  const cr = fertileCradle(t);
  const keys = Object.keys(cells[0]??{});
  const sorted=[...res].sort((a,b)=>b-a), top = sorted.slice(0,Math.ceil(sorted.length*0.2)).reduce((a,b)=>a+b,0)/Math.max(1e-9,sorted.reduce((a,b)=>a+b,0));
  let d:any; try { d = buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: seed }, true); } catch(e){ d=undefined; }
  const nodes = d?.radiation?.nodes ?? [];
  const ink = nodes.length ? replayInkEcology(t, nodes, seed, d.pav) : undefined;
  const cr2 = ink?.cradle;
  const chem = d?.origin?.chemistry?.records?.length ?? 0;
  // second cradle: count wet high-flow cells far apart
  const wet = land.filter((c:any)=>c.moist>0.6 && c.acc>2);
  let clusters:any[]=[]; for(const c of wet){ if(!clusters.some(k=>Math.hypot(k.x-c.x,k.y-c.y)<20)) clusters.push(c); }
  rows.push({seed, cells:cells.length, land:land.length, divisions:f.divisions, blobs:f.blobs.length, gini:+gini(res).toFixed(2), top20:+top.toFixed(2), cradle:cr, inkCradle:cr2, cradleRift:cr!==undefined?(cells[cr] as any).rift??null:null, chemRecords:chem, protocell:!!d?.origin?.chemistry?.protocell, lineages:nodes.length, sapient:!!d?.radiation?.sapientId, wetClusters:clusters.length, ms:Date.now()-t0, keys: seed===777?keys.join(','):undefined});
}
require('fs').writeFileSync('/tmp/probe/terrain.json',JSON.stringify(rows));},280000);
