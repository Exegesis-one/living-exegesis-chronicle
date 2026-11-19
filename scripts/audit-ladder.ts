// Where each baked world sits on the ladder of story forms: bun scripts/audit-ladder.ts 19 15 5 ...
import { gunzipSync } from 'zlib'; import { readFileSync } from 'fs';
import { migrateWorld } from '../src/lib/world-migrate';
import { ladderOf, LEVELS } from '../src/lib/native-ladder';
const seeds = process.argv.slice(2).map(Number).filter(Number.isInteger); const tot = Array(10).fill(0);
for (const seed of seeds) {
  const w: any = migrateWorld(JSON.parse(gunzipSync(readFileSync(`public/worlds/seed-${seed}.world`)).toString())), r = ladderOf(w), sites = r.sites.length, cnt = Array(10).fill(0);
  for (const s of r.sites) for (const l of s.crossed) cnt[l - 1]++; if (r.world.includes(10)) cnt[9]++;
  console.log(`seed ${String(seed).padStart(10)}  settlements ${String(sites).padStart(2)}  ` + cnt.map((c, i) => `${i + 1}:${c}`).join(' ')); cnt.forEach((c, i) => { if (c) tot[i]++; });
}
console.log('\nworlds reaching each level (of ' + seeds.length + '):'); LEVELS.forEach((l, i) => console.log(`  ${String(i + 1).padStart(2)} ${l.padEnd(30)} ${tot[i]}`));
