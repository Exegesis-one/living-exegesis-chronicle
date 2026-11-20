// bun scripts/diag-chunks.ts [seed]
// Do bundles of facts predict an outcome beyond their parts? Rows: (person, kind) with ≥MINW works; outcome = her success rate with it (ok+.5)/(work+1).
// Features: the kind, her main site, each use of the kind she keeps. A bundle is a pair/triple of features held by ≥MINP rows; it passes if its mean outcome
// beats the best of its parts by LIFT with z>2. The same count is made on outcomes shuffled across rows, as the false-positive baseline.
import { gunzipSync } from 'zlib'; import { readFileSync } from 'fs';
import { migrateWorld } from '../src/lib/world-migrate';
const seed = process.argv[2] ?? '19', w: any = migrateWorld(JSON.parse(gunzipSync(readFileSync(`public/worlds/seed-${seed}.world`)).toString()));
const MINW = 3, MINP = 4, LIFT = 0.08;
type Row = { f: string[]; y: number; w: number; p: string };
const rows: Row[] = [];
for (const p of w.people) for (const [k, s] of Object.entries<any>(p.ledger ?? {})) {
  if (!k.startsWith('life:') || s.work < MINW) continue;
  const top = Object.entries<number>(s.at).sort((a, b) => b[1] - a[1])[0]?.[0] ?? p.siteId;
  const us = (w.uses ?? []).filter((u: any) => u.ref === k && u.keepers.includes(p.id)).map((u: any) => `use:${u.use}`);
  rows.push({ f: [`kind:${k}`, `site:${top}`, ...us], y: (Math.min(s.ok, s.work) + 0.5) / (s.work + 1), w: s.work, p: p.id });
}
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
function run(ys: number[]) {
  const sets = new Map<string, number[]>(); const add = (key: string, i: number) => (sets.get(key) ?? sets.set(key, []).get(key)!).push(i);
  rows.forEach((r, i) => { const f = [...new Set(r.f)]; for (const a of f) add(a, i); for (let x = 0; x < f.length; x++) for (let z = x + 1; z < f.length; z++) add(f[x] + '&' + f[z], i); });
  const m = (idx: number[]) => mean(idx.map(i => ys[i]!)); let pass = 0, tested = 0; const out: string[] = [];
  for (const [key, idx] of sets) { if (!key.includes('&') || idx.length < MINP) continue; tested++;
    const parts = key.split('&').map(p => sets.get(p)!), best = Math.max(...parts.map(m)), b = m(idx), sd = Math.sqrt(mean(idx.map(i => (ys[i]! - b) ** 2))) || 1e-9, z = (b - best) / (sd / Math.sqrt(idx.length));
    if (b - best >= LIFT && z > 2) { pass++; out.push(`${key} n=${idx.length} bundle ${b.toFixed(2)} best part ${best.toFixed(2)}`); } }
  return { pass, tested, out };
}
const bucket = (n: number) => Math.min(6, Math.floor(Math.log2(n)));
const grp = (key: (r: Row) => string, ys: number[]) => { const g = new Map<string, number[]>(); rows.forEach((r, i) => (g.get(key(r)) ?? g.set(key(r), []).get(key(r))!).push(ys[i]!)); const gm = new Map([...g].map(([k, v]) => [k, mean(v)])); return rows.map((r, i) => ys[i]! - gm.get(key(r))! + mean(ys)); };
const y0 = rows.map(r => r.y), yW = grp(r => String(bucket(r.w)), y0), yP = grp(r => r.p, yW);
for (const [name, ys] of [['raw', y0], ['work-matched', yW], ['work+person', yP]] as const) { const r = run(ys); const w2 = r.out.filter(l => l.includes('use:')).length; console.log(`${name.padEnd(13)} pass ${r.pass}/${r.tested}, with a use ${w2}`); }
const real = run(y0); const nulls: number[] = [];
for (let t = 0; t < 20; t++) { const ys = rows.map(r => r.y); for (let i = ys.length - 1; i > 0; i--) { const j = Math.floor(((Math.sin(t * 9301 + i * 49297) + 1) / 2) * (i + 1)) % (i + 1); [ys[i], ys[j]] = [ys[j]!, ys[i]!]; } nulls.push(run(ys).pass); }
console.log(`seed ${seed}: ${rows.length} person×kind rows; bundles tested ${real.tested}, passing ${real.pass}; shuffled-outcome baseline mean ${mean(nulls).toFixed(1)} (max ${Math.max(...nulls)})`);
console.log("  with a use:", real.out.filter(l => l.includes("use:")).length, "of", real.out.length); for (const l of real.out.filter(l => l.includes("use:")).slice(0, 8)) console.log('  ' + l);
