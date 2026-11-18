// bun scripts/bake-detail.ts [--size 384] seed...   writes public/worlds/detail-<seed>.map (gzip; not .gz, hosts would decode it twice).
// Needs the baked public/worlds/seed-<seed>.world. Systems flags follow the world's own `systems` mark.
import { gunzipSync, gzipSync } from 'zlib'; import { readFileSync, writeFileSync } from 'fs';
import { mapOf } from '../src/lib/native-map';
import { enableSystems } from '../src/lib/native-systems';
import { packDetail } from '../src/lib/terrain-detail';
import { MAP } from '../src/lib/native-map';
const args = process.argv.slice(2), si = args.indexOf('--size'), size = si >= 0 ? Number(args.splice(si, 2)[1]) : 384;
for (const seed of args.map(Number)) {
  const w = JSON.parse(gunzipSync(readFileSync(`public/worlds/seed-${seed}.world`)).toString()); if (w.systems) enableSystems();
  const t = Date.now(), m = mapOf(w, size), packed = packDetail(m, size / MAP.size), gz = gzipSync(Buffer.from(packed), { level: 9 });
  writeFileSync(`public/worlds/detail-${seed}.map`, gz); console.log(`seed ${seed}: ${size}x${size} ${(gz.length / 1e6).toFixed(1)} MB in ${((Date.now() - t) / 1000).toFixed(0)}s`);
}
