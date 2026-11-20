// bun scripts/measure-density.ts [seed]
// Referential density: for each thing a world's people can be asked about, how many distinct things it is connected to (links to people,
// places, kinds, events, deeds), how many kinds of beat its story has, and how many different people tell it differently. A development-time
// instrument: the claim to check is that richer memory structures, not richer vocabulary, are what make richer tellings.
import { gunzipSync } from 'zlib'; import { readFileSync } from 'fs';
import { migrateWorld } from '../src/lib/world-migrate';
import { storyOf, tellStory } from '../src/lib/native-story';
const seed = process.argv[2] ?? '19', w: any = migrateWorld(JSON.parse(gunzipSync(readFileSync(`public/worlds/seed-${seed}.world`)).toString()));
const adults = w.people.filter((p: any) => p.diedAt === undefined && p.bornAt !== undefined), nodes = new Map<string, any>(w.descent.radiation.nodes.map((n: any) => [n.id, n]));
const rows = new Map<string, { cls: string; links: Set<string>; beats: Set<string>; tellers: number; versions: Set<string> }>();
for (const p of adults) for (const k of [...Object.keys(p.ledger ?? {}).filter(k => k.startsWith('life:')), 'place:' + p.siteId]) {
  const s = storyOf(w, p, k); if (!s) continue; const n = nodes.get(k), cls = k.startsWith('place:') ? 'place' : n?.extinctAt !== undefined ? 'fossil' : n?.niche === 'harvester' ? 'living plant' : 'living animal/other';
  const r = rows.get(k) ?? rows.set(k, { cls, links: new Set(), beats: new Set(), tellers: 0, versions: new Set() }).get(k)!;
  for (const l of s.links) r.links.add(l.ref); for (const b of s.beats) if (b.kind !== 'little') r.beats.add(b.kind); r.tellers++; r.versions.add(tellStory(w, p, s).replace(/\b[\wäëåöïü]{2,}\s[\wäëåöïü]{2,}\b/g, ''));
}
const by = new Map<string, typeof rows extends Map<string, infer V> ? V[] : never>(); for (const r of rows.values()) (by.get(r.cls) ?? by.set(r.cls, []).get(r.cls)!).push(r);
const mean = (a: number[]) => (a.reduce((x, y) => x + y, 0) / Math.max(1, a.length)).toFixed(1);
console.log(`seed ${seed}: ${rows.size} subjects asked about by ${adults.length} adults`);
console.log('class'.padEnd(22), 'subjects'.padStart(8), 'links'.padStart(7), 'beat kinds'.padStart(11), 'tellers'.padStart(8), 'different versions'.padStart(19));
for (const [cls, a] of [...by].sort()) console.log(cls.padEnd(22), String(a.length).padStart(8), mean(a.map(r => r.links.size)).padStart(7), mean(a.map(r => r.beats.size)).padStart(11), mean(a.map(r => r.tellers)).padStart(8), mean(a.map(r => r.versions.size)).padStart(19));
