// Where each baked world sits on the ladder of story forms: bun scripts/audit-ladder.ts 19 15 5 ...
import { gunzipSync } from 'zlib'; import { readFileSync } from 'fs';
import { migrateWorld } from '../src/lib/world-migrate';
import { ladderOf, LEVELS } from '../src/lib/native-ladder';
const seeds = process.argv.slice(2).map(Number).filter(Number.isInteger); const tot = Array(10).fill(0); const dist: number[][] = Array.from({ length: 7 }, () => []);
for (const seed of seeds) {
  const w: any = migrateWorld(JSON.parse(gunzipSync(readFileSync(`public/worlds/seed-${seed}.world`)).toString())), r = ladderOf(w), sites = r.sites.length, cnt = Array(10).fill(0);
  for (const s of r.sites) for (const l of s.crossed) cnt[l - 1]++; if (r.world.includes(10)) cnt[9]++;
  for (const r2 of r.sites) for (let l = 1; l <= 7; l++) dist[l - 1]!.push(r2.need[l] ?? 0);
  console.log(`seed ${String(seed).padStart(10)}  settlements ${String(sites).padStart(2)}  ` + cnt.map((c, i) => `${i + 1}:${c}`).join(' ')); cnt.forEach((c, i) => { if (c) tot[i]++; });
}
console.log('\nworlds reaching each level (of ' + seeds.length + '):'); LEVELS.forEach((l, i) => console.log(`  ${String(i + 1).padStart(2)} ${l.padEnd(30)} ${tot[i]}`));

console.log('\nevents that call for each form, per settlement (min / median / p90 / max, share >0):'); dist.forEach((d, i) => { d.sort((a, b) => a - b); const q = (f: number) => d[Math.min(d.length - 1, Math.floor(f * d.length))]; console.log(`  ${i + 1} ${LEVELS[i]!.padEnd(30)} ${d[0]} / ${q(0.5)} / ${q(0.9)} / ${d[d.length - 1]}   ${(100 * d.filter(x => x > 0).length / d.length).toFixed(0)}%`); });
