// bun scripts/audit-earth-rivers.ts WORLD GRID.json STREAMS.json RIVERS.json t1 t2 ... -- derived rivers on real ground against the county's real streams and wide rivers, per river threshold.
import { readFileSync } from 'fs';
import { gunzipSync } from 'zlib';
import { unpackWorld } from '../src/lib/world-pack';
import { mapOf } from '../src/lib/native-map';
import { EARTH, earthFrom } from '../src/lib/native-earth';
const [wf, gf, sf, rf, ...ts] = process.argv.slice(2), n = +(process.env.SIZE ?? 96);
EARTH.grid = earthFrom(JSON.parse(readFileSync(gf!, 'utf8'))); EARTH.on = true;
const S = JSON.parse(readFileSync(sf!, 'utf8')) as number[], R = JSON.parse(readFileSync(rf!, 'utf8')) as number[];
const near = (a: ArrayLike<number>, i: number, j: number) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const x = i + dx, y = j + dy; if (x >= 0 && y >= 0 && x < n && y < n && a[y * n + x]) return true; } return false; };
for (const t of ts) {
  EARTH.riverAt = +t; const m = mapOf(unpackWorld(JSON.parse(gunzipSync(readFileSync(wf!)).toString())), n);
  let d = 0, onS = 0, nbS = 0, sCells = 0, sHit = 0, rCells = 0, rHit = 0;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i;
    if (m.river[k]) { d++; if (S[k]) onS++; if (near(S, i, j)) nbS++; }
    if (S[k]) { sCells++; if (near(m.river, i, j)) sHit++; } if (R[k]) { rCells++; if (near(m.river, i, j)) rHit++; } }
  console.log(`riverAt ${t}: ${d} tiles | on real stream ${(onS / d * 100).toFixed(0)}%, beside ${(nbS / d * 100).toFixed(0)}% | real streams reached ${(sHit / sCells * 100).toFixed(0)}% | wide rivers reached ${(rHit / rCells * 100).toFixed(0)}%`);
}
