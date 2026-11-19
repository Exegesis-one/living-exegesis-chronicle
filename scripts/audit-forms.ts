// Which story form each baked world leans to: bun scripts/audit-forms.ts 19 15 5 ...
import { gunzipSync } from 'zlib'; import { readFileSync } from 'fs';
import { migrateWorld } from '../src/lib/world-migrate';
import { formsOf, FORMS } from '../src/lib/native-forms';
const seeds = process.argv.slice(2).map(Number).filter(Number.isInteger); const win: Record<string, number> = {};
console.log('seed        ' + FORMS.map(f => f.slice(0, 5).padStart(6)).join(' ') + '   world leans   settlements leaning');
for (const seed of seeds) {
  const w: any = migrateWorld(JSON.parse(gunzipSync(readFileSync(`public/worlds/seed-${seed}.world`)).toString())), r = formsOf(w), c: Record<string, number> = {};
  for (const s of r.sites) c[s.dominant] = (c[s.dominant] ?? 0) + 1; win[r.dominant] = (win[r.dominant] ?? 0) + 1;
  console.log(String(seed).padEnd(11) + FORMS.map(f => r.world[f].toFixed(2).padStart(6)).join(' ') + '   ' + r.dominant.padEnd(12) + Object.entries(c).map(([k, v]) => `${k}:${v}`).join(' '));
}
console.log('\nworld leans:', JSON.stringify(win));
