// bun scripts/bake-play.ts <seed ...> -- writes public/worlds/seed-<seed>.play (gzipped JSON of playWorld(), see play-pack.ts) beside each baked world and prints sizes. WD overrides the folder.
import { readFileSync, writeFileSync } from 'fs';
import { gunzipSync, gzipSync } from 'zlib';
import { unpackWorld, packWorld } from '../src/lib/world-pack';
import { playWorld } from '../src/lib/play-pack';
const dir = process.env.WD ?? 'public/worlds';
for (const s of process.argv.slice(2).map(Number)) {
  const full = unpackWorld(JSON.parse(gunzipSync(readFileSync(`${dir}/seed-${s}.world`)).toString())), play = gzipSync(JSON.stringify(packWorld(playWorld(full))), { level: 9 });
  writeFileSync(`${dir}/seed-${s}.play`, play); console.log(`seed ${s}: play ${(play.length / 1e6).toFixed(1)} MB gz`);
}
