import { test } from 'vitest';
import { buildEvolutionaryWorld } from '@/lib/evolutionary-world';
import { emptyAmnesiac } from '@/lib/amnesiac';
test('diag', () => { for (const s of [7919,15838,23757]){ const w=buildEvolutionaryWorld({...emptyAmnesiac(), worldSeed:s},true);
  const ns=w.radiation.nodes; const alive=ns.filter(n=>n.extinctAt===undefined);
  const maxGen=Math.max(...ns.map(n=>n.generation));
  console.log(s,'gen',maxGen, alive.map(n=>n.niche+' '+['sensing','memory','manipulation','cohesion','mobility','ingestion','harvest'].map(k=>(n.traits as any)[k].toFixed(2)).join(',')).join(' | ')); } });
