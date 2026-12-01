// bun scripts/bake-play.ts <seed ...> -- writes public/worlds/seed-<seed>.play (gzipped JSON of playWorld(), see play-pack.ts) beside each baked world and prints sizes. WD overrides the folder.
import { readFileSync, writeFileSync } from 'fs';
import { gunzipSync, gzipSync } from 'zlib';
import '../src/lib/native-civilization';
import { unpackWorld, packWorld } from '../src/lib/world-pack';
import { playPack } from '../src/lib/play-pack';
import { EARTH, earthFrom } from '../src/lib/native-earth';
if (process.env.EARTH) { EARTH.grid = earthFrom(JSON.parse(readFileSync(process.env.EARTH, 'utf8'))); EARTH.on = true; }
const dir = process.env.WD ?? 'public/worlds';
for (const s of process.argv.slice(2).map(Number)) {
  const full = unpackWorld(JSON.parse(gunzipSync(readFileSync(`${dir}/seed-${s}.world`)).toString())), map = JSON.parse(readFileSync(`${dir}/map-${s}.json`, 'utf8')), pk = playPack(full, map, { talk: !process.env.LIGHT }), play = gzipSync(JSON.stringify({ ...pk, world: packWorld(pk.world) }), { level: 9 });
  writeFileSync(`${dir}/seed-${s}.play`, play); console.log(`seed ${s}: play ${(play.length / 1e6).toFixed(1)} MB gz`);
}
