// Does a person tell the player the same thing twice? Simulate repeated visits to one NPC, adding what she says to the told set each time. bun scripts/audit-told-player.ts <seed> [personIndex]
import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { unpackWorld } from '../src/lib/world-pack';
import { openingOf, nextFresh, remarkOpening, unitOf } from '../src/lib/native-opening';
const seed = +(process.argv[2] ?? 26), w: any = unpackWorld(JSON.parse(gunzipSync(readFileSync(`public/worlds/seed-${seed}.world`)).toString()));
const alive = w.people.filter((p: any) => p.diedAt === undefined), p = alive[+(process.argv[3] ?? 0)];
const told = new Set<string>(); let v = nextFresh(w, p, told, 0), n = 0;
console.log(p.name, 'people alive', alive.length);
while (v >= 0 && n < 30) { const o = openingOf(w, p, v); console.log(`told #${++n} (variant ${v}):`, o.segments.map((s: any) => s.text).join('').slice(0, 110)); told.add(unitOf(o)); v = nextFresh(w, p, told, v + 1); }
for (const since of [undefined, 100]) { const r = remarkOpening(w, p, told, since); console.log(`then (since ${since}):`, r.segments.map((s: any) => s.text).join('')); }
