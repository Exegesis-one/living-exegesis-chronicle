// bun scripts/bake-view.ts seed...   Writes public/worlds/view-<seed>.bin (gzip): the whole-world watershed, so the iso view builds no ground at play time.
// Needs public/worlds/map-<seed>.json (the coarse map the view already loads). Check: territoryOf on the unpacked pack must equal territoryOf built fresh.
import { readFileSync, writeFileSync } from 'fs'; import { gzipSync } from 'zlib';
import { watershedOf, territoryOf, type CoarseIn } from '../src/lib/native-territory'; import { packView, unpackView } from '../src/lib/view-pack';
for (const seed of process.argv.slice(2).map(Number)) {
  const c = JSON.parse(readFileSync(`public/worlds/map-${seed}.json`, 'utf8')) as CoarseIn, t0 = Date.now(), whole = watershedOf(c, seed), t1 = Date.now(), raw = packView(whole), gz = gzipSync(Buffer.from(raw), { level: 9 });
  const back = unpackView(raw), a = territoryOf(c, seed, 40, 40, { span: 20, n: 240 }); let diff = 0; for (let i = 0; i < whole.height.length; i++) if (whole.height[i] !== back.height[i] || whole.sea[i] !== back.sea[i] || whole.cover[i] !== back.cover[i] || (Number.isNaN(whole.water[i]) !== Number.isNaN(back.water[i]))) diff++;
  writeFileSync(`public/worlds/view-${seed}.bin`, gz); console.log(`seed ${seed}: watershed ${(t1 - t0)}ms, ${(raw.length / 1e6).toFixed(1)} MB raw, ${(gz.length / 1e6).toFixed(2)} MB gz, roundtrip diffs ${diff}, crop ${a.n}`);
}
