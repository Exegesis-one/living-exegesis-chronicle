// bun scripts/audit-fingerprint.ts [seed ...] -- the informational fingerprint (native-fingerprint.ts) of baked worlds, and the test the IAS framework asks for: do worlds with different fingerprints reach different solutions?
import { readFileSync, readdirSync } from 'fs';
import { gunzipSync } from 'zlib';
import { unpackWorld } from '../src/lib/world-pack';
import { fingerprintOf, fingerprintScale, distance, vectorOf, VECTOR_LABELS } from '../src/lib/native-fingerprint';
const dir = process.env.WD ?? 'public/worlds', given = process.argv.slice(2).map(Number).filter(Boolean);
const seeds = given.length ? given : readdirSync(dir).map(f => /^seed-(\d+)\.world$/.exec(f)?.[1]).filter(Boolean).map(Number).sort((a, b) => a - b);
const worlds = seeds.map(s => ({ s, w: unpackWorld(JSON.parse(gunzipSync(readFileSync(`${dir}/seed-${s}.world`)).toString())) }));
const fps = worlds.map(({ s, w }) => ({ ...fingerprintOf(w), seed: s }));
const scale = fingerprintScale(fps);
// What each world arrived at: the ways of living it found, the media it kept in, the customs it made, and what its shelters are made of.
const solution = (w: any) => new Set<string>([
  ...Object.values<any>(w.eco?.sites ?? {}).flatMap(e => e.access.map((a: any) => `way:${a.kind}`)),
  ...(w.keeps ?? []).map((k: any) => `keep:${k.medium}`), ...(w.mores?.norms ?? []).filter((n: any) => n.strength >= .25).map((n: any) => `norm:${n.kind}`),
  ...Object.values<any>(w.shelters?.at ?? {}).flatMap(s => [`shelter:${s.kind}`, ...s.materials.map((m: string) => `mat:${m}`)]), ...(w.rules ?? []).map((r: any) => `rule:${r.kind ?? r.id}`),
]);
const jac = (a: Set<string>, b: Set<string>) => { const u = new Set([...a, ...b]); let i = 0; for (const x of a) if (b.has(x)) i++; return u.size ? 1 - i / u.size : 0; };
const sols = worlds.map(x => solution(x.w));
const pairs: { fp: number; sol: number }[] = [];
for (let i = 0; i < fps.length; i++) for (let j = i + 1; j < fps.length; j++) pairs.push({ fp: distance(fps[i]!, fps[j]!, scale), sol: jac(sols[i]!, sols[j]!) });
const rank = (xs: number[]) => { const o = xs.map((x, i) => [x, i] as const).sort((a, b) => a[0] - b[0]), r = new Array(xs.length).fill(0); o.forEach(([, i], k) => r[i] = k); return r; };
const rho = (a: number[], b: number[]) => { const x = rank(a), y = rank(b), n = a.length, mx = (n - 1) / 2; let c = 0, vx = 0, vy = 0; for (let i = 0; i < n; i++) { c += (x[i]! - mx) * (y[i]! - mx); vx += (x[i]! - mx) ** 2; vy += (y[i]! - mx) ** 2; } return c / Math.sqrt(vx * vy); };
const parts = ['way', 'keep', 'norm', 'shelter', 'mat', 'rule'], pre = (S: Set<string>, k: string) => new Set([...S].filter(x => x.startsWith(k + ':')));
console.log('rank correlation of fingerprint distance with distance in: ' + parts.map(k => { const ds: number[] = [], fd: number[] = []; let i0 = 0; for (let i = 0; i < fps.length; i++) for (let j = i + 1; j < fps.length; j++) { ds.push(jac(pre(sols[i]!, k), pre(sols[j]!, k))); fd.push(pairs[i0++]!.fp); } return `${k} ${rho(fd, ds).toFixed(2)}`; }).join('  '));
console.log('seed  ticks  ppl  ' + VECTOR_LABELS.map(l => l.slice(0, 7).padEnd(8)).join(''));
for (const f of fps) console.log(`${String(f.seed).padEnd(5)} ${String(f.ticks).padEnd(6)} ${String(f.people).padEnd(4)} ` + vectorOf(f).map(v => (Math.abs(v) >= 100 ? v.toFixed(0) : v.toFixed(2)).padEnd(8)).join(''));
console.log('\nspread of each field across worlds (sd / |mean|; low = the worlds do not differ on it):');
const vs = fps.map(vectorOf); console.log(VECTOR_LABELS.map((l, i) => { const xs = vs.map(v => v[i]!), m = xs.reduce((a, b) => a + b, 0) / xs.length; return `${l} ${(scale[i]! / (Math.abs(m) || 1)).toFixed(2)}`; }).join('  '));
const fpd = pairs.map(p => p.fp), sod = pairs.map(p => p.sol);
console.log(`\n${fps.length} worlds, ${pairs.length} pairs. mean fingerprint distance ${(fpd.reduce((a, b) => a + b, 0) / fpd.length).toFixed(2)}; mean solution distance ${(sod.reduce((a, b) => a + b, 0) / sod.length).toFixed(2)}; rank correlation between them ${rho(fpd, sod).toFixed(2)}`);
