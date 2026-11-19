// Calibration scorecard: grow seeds headless and print one row per seed of what the systems actually did, so a change can be judged on worlds, not on paper.
//   bun scripts/audit-worlds.ts --ticks 8192 --seeds 19 15 5 16
//   bun scripts/audit-worlds.ts --ticks 8192 --seeds 19 15 5 --diff coupling      (each seed twice: flag on, then off, with the change shown)
//   options: --off name[,name]   switch flags off for every run (property, coupling, concepts, hosting)
//            --on name[,name]    switch flags on (hosting is off by default)
//            --trace             also print, for each seed, how each pair of places split and what tipped it
//            --json file         also write the rows as JSON
// What each column answers: does the world survive (alive, born, ready); is a basin too deep (rules = distinct inheritance rules across places, orders = distinct word orders, sayings = distinct closing lines used);
// is a loop alive (tight/hold = places a coupling moves, pulls = places leaning on each pull); do concepts form (chunk%, weigh%, axes = qualities in use); what custom arose (norms, fears, gini, contested).
import { writeFileSync } from 'fs';
import { buildEvolutionaryWorld } from '../src/lib/evolutionary-world';
import { emptyAmnesiac } from '../src/lib/amnesiac';
import { foundNativeCivilization, growNativeCivilization, nativeReadiness } from '../src/lib/native-civilization';
import { enableSystems } from '../src/lib/native-systems';
import { PROPERTY, ruleOf, propertyReport } from '../src/lib/native-property';
import { COUPLING, tightenOf, holdOf, gainsOf } from '../src/lib/native-coupling';
import { CONCEPTS, conceptsOf, symbolOf } from '../src/lib/native-concepts';
import { HOSTING, hostingRule } from '../src/lib/native-hosting';
import { basinsOf } from '../src/lib/native-basins';
import { gramOf } from '../src/lib/native-idiom';
import { divergenceOf, sayDivergence } from '../src/lib/native-divergence';
import { deedAccounts } from '../src/lib/native-deed-testimony';

const FLAGS: Record<string, { on: boolean }> = { property: PROPERTY, coupling: COUPLING, concepts: CONCEPTS, hosting: HOSTING };
const argv = process.argv.slice(2), take = (k: string) => { const i = argv.indexOf(k); return i < 0 ? undefined : argv[i + 1]; };
const ticks = Number(take('--ticks') ?? 8192), diff = take('--diff'), jsonOut = take('--json');
const list = (k: string) => (take(k) ?? '').split(',').filter(Boolean);
const seeds: number[] = []; { const i = argv.indexOf('--seeds'); if (i >= 0) for (let j = i + 1; j < argv.length && !argv[j]!.startsWith('--'); j++) seeds.push(Number(argv[j])); }
if (!seeds.length) { console.error('usage: bun scripts/audit-worlds.ts --ticks N --seeds a b c [--diff flag] [--off flags] [--on flags] [--json file]'); process.exit(1); }

type Row = Record<string, number | string>;
const distinct = (xs: (string | number)[]) => new Set(xs).size;
function run(seed: number, override: Record<string, boolean>): Row {
  const t0 = Date.now(); enableSystems(); for (const f of list('--off')) if (FLAGS[f]) FLAGS[f]!.on = false; for (const f of list('--on')) if (FLAGS[f]) FLAGS[f]!.on = true; for (const [f, v] of Object.entries(override)) if (FLAGS[f]) FLAGS[f]!.on = v;
  let w = foundNativeCivilization(buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: seed } as any, true)); w = growNativeCivilization(w, ticks, false);
  const live = w.people.filter(p => p.diedAt === undefined), md = w.mores, ids = w.sites.map(s => s.id), g = gainsOf(w);
  const rules = ids.map(s => ruleOf(w, s)?.leading[0]).filter(Boolean) as string[], orders = live.map(p => gramOf(w, p).order);
  const pulls = basinsOf(w), lean: Record<string, number> = {}; for (const ls of Object.values(pulls)) for (const l of ls) lean[l.pull] = (lean[l.pull] ?? 0) + 1;
  const closings = new Set<string>(); let accounts = 0; for (const p of live) for (const a of deedAccounts(w, p)) { accounts++; const last = a.text.split(/(?<=[.?!])\s/).pop() ?? ''; if (last.length > 8) closings.add(last); }
  let chunk = 0, weigh = 0, people = 0; const axes = new Set<string>(); for (const p of live) { const cs = conceptsOf(w, p); if (!cs.length) continue; people++; if (cs.some(c => c.level === 1)) chunk++; if (cs.some(c => c.level === 2)) weigh++; for (const c of cs) { const q = symbolOf(w, p, c.a).q; const i = q.reduce((b, x, k) => Math.abs(x) > Math.abs(q[b]!) ? k : b, 0); axes.add(String(i)); } }
  const sp = divergenceOf(w), split = sp.filter(x => x.at !== undefined), med = split.map(x => x.at!).sort((a, b) => a - b)[Math.floor(split.length / 2)];
  if (argv.includes('--trace')) { console.error(`== seed ${seed}`); for (const x of sp) console.error('  ' + sayDivergence(w, x)); }
  const prop = w.property ? propertyReport(w) : undefined, ready = nativeReadiness(w, { quick: true }).ready;
  return {
    seed, secs: Math.round((Date.now() - t0) / 1000), alive: live.length, born: w.people.filter(p => p.bornAt !== undefined).length, ready: ready ? 'yes' : 'no', sites: ids.length,
    deeds: md?.deeds.length ?? 0, found: md?.deeds.filter(d => d.found).length ?? 0, norms: md?.norms.length ?? 0, exiled: md?.exiled ?? 0, fears: (w.fixations ?? []).filter(f => f.kind === 'fear').length, rites: (w.fixations ?? []).filter(f => f.kind !== 'fear').length,
    rules: `${distinct(rules)}/${rules.length}`, gini: prop?.world ?? 0, contested: prop?.contested ?? 0, orders: distinct(orders), sayings: closings.size, accounts,
    tight: ids.filter(s => tightenOf(w, s) !== 0).length, hold: ids.filter(s => holdOf(w, s) !== 0).length, close: +g.close.toFixed(2), keep: +g.hold.toFixed(2), taking: lean.taking ?? 0, telling: lean.telling ?? 0, hurt: lean.hurt ?? 0,
    'chunk%': people ? Math.round(100 * chunk / people) : 0, 'weigh%': people ? Math.round(100 * weigh / people) : 0, axes: axes.size, split: `${split.length}/${sp.length}`, 'split@': med ?? '-', hostRules: ids.filter(s => hostingRule(w, s)).length,
  };
}
const rows: Row[] = [];
for (const s of seeds) {
  if (diff) { if (!FLAGS[diff]) { console.error(`unknown flag ${diff}`); process.exit(1); } const a = run(s, { [diff]: true }), b = run(s, { [diff]: false }); a.run = `${diff}:on`; b.run = `${diff}:off`; rows.push(a, b); }
  else rows.push(run(s, {}));
  console.error(`seed ${s} done`);
}
const cols = Object.keys(rows[0]!).filter(k => k !== 'run'); if (diff) cols.unshift('run');
const width = cols.map(c => Math.max(c.length, ...rows.map(r => String(r[c] ?? '').length)));
const line = (r: Row) => cols.map((c, i) => String(r[c] ?? '').padEnd(width[i]!)).join('  ');
console.log(cols.map((c, i) => c.padEnd(width[i]!)).join('  ')); for (const r of rows) console.log(line(r));
if (diff) { console.log('\nchange (on minus off):'); for (let i = 0; i < rows.length; i += 2) { const a = rows[i]!, b = rows[i + 1]!, d = cols.filter(c => typeof a[c] === 'number' && a[c] !== b[c] && !['secs', 'seed'].includes(c)).map(c => `${c} ${(a[c] as number) - (b[c] as number) > 0 ? '+' : ''}${+((a[c] as number) - (b[c] as number)).toFixed(2)}`); console.log(`seed ${a.seed}: ${d.join(', ') || 'no difference'}`); } }
if (jsonOut) writeFileSync(jsonOut, JSON.stringify(rows, null, 1));
