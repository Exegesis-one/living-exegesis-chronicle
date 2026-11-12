import { test } from 'vitest';
import { buildEvolutionaryWorld } from '@/lib/evolutionary-world';
import { emptyAmnesiac } from '@/lib/amnesiac';
test('survey', () => { let ok=0, fails:string[]=[]; const t=Date.now();
  for (let s=1;s<=60;s++){ const w=buildEvolutionaryWorld({...emptyAmnesiac(), worldSeed:s*7919},true); if(!w.faults.length) ok++; else fails.push(s*7919+': '+w.faults[0]); }
  console.log('OK', ok, '/60', (Date.now()-t)+'ms', fails.slice(0,8)); }, 120000);
