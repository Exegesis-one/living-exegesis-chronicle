// bun scripts/bake-detail.ts [--size 384] [--chunk 192] seed...
// Whole fine map:  public/worlds/detail-<seed>.map  (gzip; not .gz, hosts would decode it twice).
// With --chunk C, the map is also cut into C x C pieces (with a few tiles of apron so slopes are lit across the seams):
// public/worlds/detail-<seed>/index.json and c<cx>_<cy>.map. The globe loads only the pieces in view.
// Needs the baked public/worlds/seed-<seed>.world. Systems flags follow the world's own `systems` mark.
import { unpackWorld } from '../src/lib/world-pack';
import { gunzipSync, gzipSync } from 'zlib'; import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { EARTH, earthFrom } from '../src/lib/native-earth';
import { mapOf, MAP } from '../src/lib/native-map';
import { enableSystems, enableLiving } from '../src/lib/native-systems';
import { cutDetail, packDetail } from '../src/lib/terrain-detail';
const args = process.argv.slice(2), take = (k: string) => { const i = args.indexOf(k); return i >= 0 ? Number(args.splice(i, 2)[1]) : 0; };
const WD = process.env.WORLDS_DIR ?? 'public/worlds';
if (process.env.EARTH) { EARTH.grid = earthFrom(JSON.parse(readFileSync(process.env.EARTH, 'utf8'))); EARTH.on = true; }
const size = take('--size') || 384, chunk = take('--chunk'), APRON = 4;
for (const seed of args.map(Number)) {
  const w = unpackWorld(JSON.parse(gunzipSync(readFileSync(`${WD}/seed-${seed}.world`)).toString())); if (w.systems) enableSystems(); if (w.systems === 'living') enableLiving();
  const t = Date.now(), m = mapOf(w, size), scale = size / MAP.size;
  if (!chunk) { const gz = gzipSync(Buffer.from(packDetail(m, scale)), { level: 9 }); writeFileSync(`${WD}/detail-${seed}.map`, gz); console.log(`seed ${seed}: ${size}x${size} ${(gz.length / 1e6).toFixed(1)} MB in ${((Date.now() - t) / 1000).toFixed(0)}s`); continue; }
  const dir = `${WD}/detail-${seed}`; mkdirSync(dir, { recursive: true }); const per = Math.ceil(size / chunk); let total = 0;
  for (let cy = 0; cy < per; cy++) for (let cx = 0; cx < per; cx++) {
    const x0 = Math.max(0, cx * chunk - APRON), y0 = Math.max(0, cy * chunk - APRON), x1 = Math.min(size, (cx + 1) * chunk + APRON), y1 = Math.min(size, (cy + 1) * chunk + APRON);
    const gz = gzipSync(Buffer.from(packDetail(cutDetail(m, x0, y0, x1 - x0, y1 - y0), scale)), { level: 9 }); total += gz.length; writeFileSync(`${dir}/c${cx}_${cy}.map`, gz);
  }
  writeFileSync(`${dir}/index.json`, JSON.stringify({ size, chunk, per, apron: APRON, scale, seaLevel: m.seaLevel }));
  console.log(`seed ${seed}: ${size}x${size} in ${per * per} pieces, ${(total / 1e6).toFixed(1)} MB, ${((Date.now() - t) / 1000).toFixed(0)}s`);
}
