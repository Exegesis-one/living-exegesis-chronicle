// bun scripts/audit-earth.ts WORLD GRID.json -- the map of one baked world with and without a real-elevation grid: off must be unchanged, on must follow the grid.
import { readFileSync } from 'fs';
import { gunzipSync } from 'zlib';
import { unpackWorld } from '../src/lib/world-pack';
import { mapOf, MAP } from '../src/lib/native-map';
if (process.env.NOERODE) MAP.erode = false;
import { EARTH, earthFrom } from '../src/lib/native-earth';
const [wf, gf] = process.argv.slice(2), w = unpackWorld(JSON.parse(gunzipSync(readFileSync(wf!)).toString()));
const sum = (m: ReturnType<typeof mapOf>) => ({ sea: m.sea.reduce((a, b) => a + b, 0), river: m.river.reduce((a, b) => a + b, 0), hash: m.height.reduce((a, b, i) => (a + b * (i % 97 + 1)) % 1e6, 0).toFixed(3), covers: [...new Set(m.cover)].map(c => m.covers[c]).join(',') });
const off = sum(mapOf(w)); console.log('off', off);
EARTH.grid = earthFrom(JSON.parse(readFileSync(gf!, 'utf8'))); EARTH.on = false; console.log('off again (grid loaded, switch off)', JSON.stringify(sum(mapOf(w))) === JSON.stringify(off) ? 'identical' : 'DIFFERENT');
EARTH.on = true; if (process.env.RIVERAT) EARTH.riverAt = +process.env.RIVERAT; const w2 = unpackWorld(JSON.parse(gunzipSync(readFileSync(wf!)).toString())); const m = mapOf(w2); console.log('on', sum(m));
// does the height follow the grid? correlation of tile height with the grid at the same place
const g = EARTH.grid, n = m.w; let sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0, N = 0; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = m.height[j * n + i]!, b = (g.metres[Math.floor((j + .5) / n * g.h) * g.w + Math.floor((i + .5) / n * g.w)]! - g.lo) / (g.hi - g.lo); sx += a; sy += b; sxx += a * a; syy += b * b; sxy += a * b; N++; }
console.log('height vs grid correlation', ((sxy - sx * sy / N) / Math.sqrt((sxx - sx * sx / N) * (syy - sy * sy / N))).toFixed(3));
let ln = ''; for (let j = 0; j < n; j += 4) { ln += '\n'; for (let i = 0; i < n; i += 2) ln += m.river[j * n + i] ? '~' : ' .:-=+*#%@'[Math.min(9, Math.floor(m.height[j * n + i]! * 10))]; } console.log(ln);
// With a real-streams mask (96x96, north row first, from the county's stream lines): how many derived river tiles lie on or beside a real stream.
if (process.env.STREAMS) { const mask = JSON.parse(readFileSync(process.env.STREAMS, 'utf8')) as number[]; let r = 0, hit = 0, hit2 = 0; const at = (i: number, j: number) => i >= 0 && j >= 0 && i < n && j < n && mask[j * n + i]; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (m.river[j * n + i]) { r++; if (at(i, j)) hit++; let near = false; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (at(i + dx, j + dy)) near = true; if (near) hit2++; }
  const base = mask.reduce((a, b) => a + b, 0) / mask.length; console.log(`derived river tiles ${r}: on a real stream ${(hit / r * 100).toFixed(0)}%, on or beside ${(hit2 / r * 100).toFixed(0)}% (chance: ${(base * 100).toFixed(0)}% of tiles hold one)`); }
