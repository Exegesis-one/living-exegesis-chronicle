// Rewrites the baked snapshots in the packed (sparse flora) form without re-simulating anything: bun scripts/repack-worlds.ts
import { gunzipSync, gzipSync } from 'zlib';
import { readFileSync, writeFileSync } from 'fs';
import { packWorld, unpackWorld } from '../src/lib/world-pack';
import { stampPacked } from '../src/lib/world-migrate';
const dir = 'public/worlds', mpath = `${dir}/manifest.json`, manifest = JSON.parse(readFileSync(mpath, 'utf8'));
for (const s of manifest.seeds) {
  const w = unpackWorld(JSON.parse(gunzipSync(readFileSync(`${dir}/${s.file}`)).toString())), gz = gzipSync(Buffer.from(JSON.stringify(stampPacked(packWorld(w)))));
  console.log(s.seed, s.sizeBytes, '->', gz.length); writeFileSync(`${dir}/${s.file}`, gz); s.sizeBytes = gz.length;
}
writeFileSync(mpath, JSON.stringify(manifest, null, 1));
