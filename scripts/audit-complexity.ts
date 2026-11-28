// bun scripts/audit-complexity.ts [seed ...] -- the social-complexity profile (native-complexity.ts) of baked worlds, one row each, with the dimensions no mechanism can yet reach marked '·'.
import { readFileSync, readdirSync } from 'fs';
import { gunzipSync } from 'zlib';
import { unpackWorld } from '../src/lib/world-pack';
import { complexityOf } from '../src/lib/native-complexity';
const seeds = process.argv.slice(2).map(Number).filter(Boolean), all = seeds.length ? seeds : readdirSync('public/worlds').map(f => /^seed-(\d+)\.world$/.exec(f)?.[1]).filter(Boolean).map(Number).sort((a, b) => a - b);
const rows: string[] = []; let head = ''; const total: number[] = [];
for (const s of all) {
  const w = unpackWorld(JSON.parse(gunzipSync(readFileSync(`${process.env.WD ?? 'public/worlds'}/seed-${s}.world`)).toString())), d = complexityOf(w);
  head ||= 'seed  ticks  ' + d.map(x => x.id.slice(0, 5).padEnd(6)).join('');
  rows.push(`${String(s).padEnd(5)} ${String(w.ticks).padEnd(6)} ` + d.map(x => `${x.has ? x.level : '·'}`.padEnd(6)).join('')); total.push(d.filter(x => x.has).reduce((n, x) => n + x.level, 0));
}
console.log(head); console.log(rows.join('\n')); console.log(`\n${all.length} worlds; mean level sum over reachable dimensions ${(total.reduce((a, b) => a + b, 0) / total.length).toFixed(1)}`);
if (all.length === 1) for (const x of complexityOf(unpackWorld(JSON.parse(gunzipSync(readFileSync(`${process.env.WD ?? "public/worlds"}/seed-${all[0]}.world`)).toString())))) console.log(`  ${x.label.padEnd(24)} L${x.level}${x.has ? ' ' : '·'} ${x.note}`);
