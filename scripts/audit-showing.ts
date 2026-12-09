// Run the showing game forward on a baked world and report. bun scripts/audit-showing.ts <seed> [steps]. Read-only on disk.
import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { unpackWorld } from '../src/lib/world-pack';
import { growNativeCivilization } from '../src/lib/native-civilization';
import { SHOWING, SHSTATS } from '../src/lib/native-showing';
import { ENCOUNTERS } from '../src/lib/native-encounters';
import { SLOTS } from '../src/lib/native-slots';
const seed = +(process.argv[2] ?? 26), steps = +(process.argv[3] ?? 4), start: any = unpackWorld(JSON.parse(gunzipSync(readFileSync(`public/worlds/seed-${seed}.world`)).toString()));
SHOWING.on = true; ENCOUNTERS.on = true; SLOTS.on = true;
let w: any = start;
const alive = () => w.people.filter((p: any) => p.diedAt === undefined);
const t0 = Date.now(); let ok = 0;
for (let i = 0; i < steps; i++) { try { const n = growNativeCivilization(w, 512, false); if (n === w) break; w = n; ok++; } catch (e: any) { console.log('step error', e.message.slice(0, 160)); break; } if (Date.now() - t0 > 240000) break; }
const enc = (w.encounters ?? []).length, verbs = alive().filter((p: any) => p.verbs && Object.keys(p.verbs).length).length, guess = alive().reduce((n: number, p: any) => n + Object.keys(p.guess ?? {}).length, 0);
console.log(`seed ${seed}: steps ${ok}, ticks ${w.ticks}, people ${alive().length}, encounters ${enc}, people with verbs ${verbs}, open guesses ${guess}, ${((Date.now() - t0) / 1000) | 0}s`);
console.log('SHSTATS', JSON.stringify({ ...SHSTATS, log: undefined }));
const words = new Map<string, Set<string>>(); for (const p of alive()) for (const [k, v] of Object.entries<any>(p.verbs ?? {})) (words.get(k) ?? words.set(k, new Set()).get(k)!).add(v.form.join(' '));
for (const [k, s] of words) console.log('verb', k, 'forms in use', s.size, [...s].slice(0, 6).join(' | '));
for (const l of SHSTATS.log.slice(0, 12)) console.log(JSON.stringify(l));
import { showOpening } from '../src/lib/native-showing';
console.log('--- what the player meets');
for (const p of alive().slice(0, 12)) { const o = showOpening(w, p); if (o) console.log(o.segments[0]!.text); }
