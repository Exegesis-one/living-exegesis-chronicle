import { test } from 'vitest';
import { buildEvolutionaryWorld } from '@/lib/evolutionary-world';
import { emptyAmnesiac } from '@/lib/amnesiac';
test('diag', () => { for (const s of [7919,102947,158380]){ const w=buildEvolutionaryWorld({...emptyAmnesiac(), worldSeed:s},true);
  const alive=w.radiation.nodes.filter(n=>n.extinctAt===undefined&&n.niche!=='virus');
  console.log(s, alive.map(n=>n.niche+' '+['sensing','memory','manipulation','cohesion','mobility','ingestion','harvest','size'].map(k=>(n.traits as any)[k].toFixed(2)).join(',')).join(' | ')); } });
