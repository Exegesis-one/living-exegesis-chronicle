// bun scripts/audit-probes.ts [seed ...] -- which posited beings (native-probe.ts) each baked world affords, what binds, and what the worlds that afford a being share.
import { readFileSync, readdirSync } from 'fs'; import { gunzipSync } from 'zlib';
import { unpackWorld } from '../src/lib/world-pack';
import { fingerprintOf, vectorOf, VECTOR_LABELS } from '../src/lib/native-fingerprint';
import { affordances, probeVerdict, PROBES, CAPS } from '../src/lib/native-probe';
const dir = process.env.WD ?? 'public/worlds', given = process.argv.slice(2).map(Number).filter(Boolean);
const seeds = given.length ? given : readdirSync(dir).map(f => /^seed-(\d+)\.world$/.exec(f)?.[1]).filter(Boolean).map(Number).sort((a, b) => a - b);
const rows = seeds.map(s => { const w = unpackWorld(JSON.parse(gunzipSync(readFileSync(`${dir}/seed-${s}.world`)).toString())), f = fingerprintOf(w); return { s, f, a: affordances(w, f) }; });
const sur = rows.map(r => r.a.surplus).sort((a, b) => a - b), SCALE = (sur[sur.length >> 1] || 1) / 0.9; // median surplus pays a 0.9-cost being; a posit, so verdicts are read relative to the cohort
console.log(`surplus median ${sur[sur.length >> 1]!.toFixed(2)} (scale ${SCALE.toFixed(2)}); support per capability, then verdicts\nseed        surplus ` + CAPS.map(c => c.slice(0, 6).padEnd(7)).join('') + PROBES.map(p => p.id.padEnd(22)).join(''));
const vs = rows.map(r => PROBES.map(p => probeVerdict(p, r.a, SCALE)));
rows.forEach((r, i) => console.log(`${String(r.s).padEnd(11)} ${r.a.surplus.toFixed(2).padEnd(7)} ` + CAPS.map(c => r.a.support[c].toFixed(2).padEnd(7)).join('') + vs[i]!.map(v => (v.ok ? 'YES' : `no:${v.binding}`).padEnd(22)).join('')));
console.log('\nper being: worlds that afford it, what binds elsewhere, and how the affording worlds differ from the rest (fingerprint, in sd of the whole set)');
const all = rows.map(r => vectorOf(r.f)), mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / (xs.length || 1);
PROBES.forEach((p, j) => {
  const yes = rows.filter((_, i) => vs[i]![j]!.ok), bind: Record<string, number> = {}; vs.forEach(v => { if (!v[j]!.ok) bind[String(v[j]!.binding)] = (bind[String(v[j]!.binding)] ?? 0) + 1; });
  const ds = VECTOR_LABELS.map((l, k) => { const xs = all.map(v => v[k]!), m = mean(xs), sd = Math.sqrt(mean(xs.map(x => (x - m) ** 2))) || 1; return { l, d: yes.length && yes.length < rows.length ? (mean(yes.map(r => vectorOf(r.f)[k]!)) - m) / sd : 0 }; }).sort((a, b) => Math.abs(b.d) - Math.abs(a.d)).slice(0, 4);
  console.log(`${p.id.padEnd(10)} affords ${yes.length}/${rows.length} [${yes.map(r => r.s).join(' ')}]  binding elsewhere: ${JSON.stringify(bind)}  shared: ${ds.map(x => `${x.l} ${x.d >= 0 ? '+' : ''}${x.d.toFixed(1)}`).join(', ')}`);
});
