// Print a world's accumulation by year and say whether it ratchets or plateaus.   bun scripts/ratchet.ts public/worlds/seed-34.world
import { gunzipSync } from 'node:zlib'; import { readFileSync } from 'node:fs';
const j = JSON.parse(gunzipSync(readFileSync(process.argv[2] ?? 'public/worlds/seed-34.world')).toString()), w = j.world ?? j, R: Record<string, number>[] = w.ratchet ?? [];
if (!R.length) { console.log('no ratchet rows (baked before the measure existed)'); process.exit(0); }
const keys = ['pop', 'words', 'known', 'sitWords', 'innovations', 'fit', 'shapes', 'tales', 'maxGen', 'principles', 'readers', 'studied', 'rules', 'rulers', 'win', 'transfers', 'found', 'sought', 'taught', 'offered', 'frames', 'analogic', 'analogicWin', 'plainWin', 'texts', 'norms'];
console.log(['year', ...keys].map(k => k.padStart(9)).join('')); for (const r of R) console.log([Math.round(r.t! / 960), ...keys.map(k => r[k])].map(x => String(x).padStart(9)).join(''));
const h = Math.floor(R.length / 2), a = R.slice(0, h), b = R.slice(h);
console.log('\nper-year growth, first half -> second half (per head in brackets):');
for (const k of ['words', 'known', 'sitWords', 'innovations', 'fit', 'shapes', 'principles', 'texts', 'norms']) { const g = (x: Record<string, number>[], per: boolean) => { const f = (r: Record<string, number>) => (per ? r[k]! / r.pop! : r[k]!); return (f(x.at(-1)!) - f(x[0]!)) / Math.max(1, x.length - 1); }; const g1 = g(a, false), g2 = g(b, false), p1 = g(a, true), p2 = g(b, true);
  console.log(k.padEnd(12), g1.toFixed(3).padStart(8), '->', g2.toFixed(3).padStart(8), g2 > g1 * 1.15 ? 'accelerating' : g2 < g1 * 0.7 ? 'flattening' : 'steady', `  (per head ${p1.toFixed(4)} -> ${p2.toFixed(4)})`); }
