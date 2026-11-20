// bun scripts/measure-formulaic.ts [seed]
// How formulaic is a telling? Re-Pair (grammar-based compression: repeatedly replace the commonest adjacent pair with a new rule) over words,
// on equal-length samples, so texts of different lengths compare. Lower grammar size per word = more repeated structure (epithets, type-scenes).
// Also gzip ratio and vocabulary ratio. A development-time instrument: nothing here ships in a world. Homer comes from Perseus
// (PerseusDL/canonical-greekLit, data/tlg0012), cloned to /tmp/sw/books/perseus.
import { gunzipSync, gzipSync } from 'zlib'; import { readFileSync, existsSync } from 'fs';
import { migrateWorld } from '../src/lib/world-migrate';
import { storyOf, tellStory } from '../src/lib/native-story';

export function words(text: string): string[] { return text.toLowerCase().replace(/[^\p{L}\p{N}'\s]/gu, ' ').split(/\s+/).filter(Boolean); }
/** Re-Pair: the size of the grammar (final sequence plus two symbols per rule) per input word. */
export function repair(tokens: string[]): { ratio: number; rules: number; top: { pair: string; n: number }[] } {
  const ids = new Map<string, number>(); let seq = tokens.map(t => { let i = ids.get(t); if (i === undefined) { i = ids.size; ids.set(t, i); } return i; });
  const names = [...ids.keys()], rules: [number, number][] = [], uses: number[] = []; let next = ids.size; const label = (s: number): string => s < names.length ? names[s]! : `(${label(rules[s - names.length]![0])} ${label(rules[s - names.length]![1])})`;
  for (;;) {
    const cnt = new Map<number, number>(), key = (a: number, b: number) => a * 4194304 + b; let prevKey = -1;
    for (let i = 0; i + 1 < seq.length; i++) { const k = key(seq[i]!, seq[i + 1]!); if (k === prevKey && seq[i]! === seq[i + 1]! && seq[i - 1] === seq[i]) { prevKey = -1; continue; } cnt.set(k, (cnt.get(k) ?? 0) + 1); prevKey = k; }
    let best = -1, bn = 1; for (const [k, n] of cnt) if (n > bn) { best = k; bn = n; }
    if (best < 0) break;
    const a = Math.floor(best / 4194304), b = best % 4194304, out: number[] = []; let i = 0, n = 0;
    while (i < seq.length) { if (i + 1 < seq.length && seq[i] === a && seq[i + 1] === b) { out.push(next); i += 2; n++; } else out.push(seq[i++]!); }
    rules.push([a, b]); uses.push(n); next++; seq = out;
  }
  const top = rules.map((r, i) => ({ pair: label(names.length + i), n: uses[i]! })).sort((x, y) => y.n - x.n).slice(0, 5).map(x => ({ pair: x.pair.length > 70 ? x.pair.slice(0, 70) + '…' : x.pair, n: x.n }));
  return { ratio: (seq.length + 2 * rules.length) / tokens.length, rules: rules.length, top };
}
const N = Number(process.env.N ?? 20000);
const sample = (t: string[]) => t.length <= N ? t : t.slice(Math.floor((t.length - N) / 2), Math.floor((t.length - N) / 2) + N); // a stretch from the middle
const fromXml = (p: string) => readFileSync(p, 'utf8').replace(/<note[\s\S]*?<\/note>/g, ' ').replace(/<teiHeader[\s\S]*?<\/teiHeader>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/g, ' ');
const rows: { name: string; tokens: string[] }[] = [];
const P = '/tmp/sw/books/perseus/data/tlg0012';
for (const [n, f] of [['Iliad (Perseus eng)', 'tlg001/tlg0012.tlg001.perseus-eng4.xml'], ['Odyssey (Perseus eng)', 'tlg002/tlg0012.tlg002.perseus-eng4.xml']] as const) if (existsSync(`${P}/${f}`)) rows.push({ name: n, tokens: words(fromXml(`${P}/${f}`)) });
for (const [n, f] of [['Emma (prose novel)', 'emma'], ['Moby-Dick (prose)', 'moby-dick'], ['Poetics (Bywater)', 'poetics'], ['Ethics (Spinoza)', 'ethics'], ['Leviathan', 'leviathan'], ['Tao Teh King', 'tao-teh-king'], ['Meditations', 'meditations']] as const) { const p = `/tmp/sw/books/phil/${f}.txt`; if (existsSync(p)) rows.push({ name: n, tokens: words(readFileSync(p, 'utf8')) }); }
const seed = process.argv[2] ?? '19';
if (existsSync(`public/worlds/seed-${seed}.world`)) {
  const w: any = migrateWorld(JSON.parse(gunzipSync(readFileSync(`public/worlds/seed-${seed}.world`)).toString())), adults = w.people.filter((p: any) => p.diedAt === undefined && p.bornAt !== undefined);
  const once: string[] = [], seenRef = new Set<string>(), every: string[] = []; let told = 0;
  for (const p of adults) for (const k of [...Object.keys(p.ledger ?? {}).filter(k => k.startsWith('life:')), 'place:' + p.siteId]) { const s = storyOf(w, p, k); if (!s) continue; const t = words(tellStory(w, p, s)); told++;
    if (!seenRef.has(k)) { seenRef.add(k); once.push(...t); } if (every.length < N * 3) every.push(...t); }
  rows.push({ name: `world: each subject once`, tokens: once }); rows.push({ name: `world: every telling (all tellers)`, tokens: every });
  console.log(`world: ${told} tellings of ${seenRef.size} distinct subjects by ${adults.length} adults`);
}
console.log(`sample ${N} words from the middle of each text`);
console.log('text'.padEnd(30), 'words'.padStart(8), 'grammar/word'.padStart(13), 'gzip/byte'.padStart(10), 'vocab/word'.padStart(11), ' commonest repeated pairs');
for (const r of rows) { const t = sample(r.tokens), rp = repair(t), txt = t.join(' '); console.log(r.name.padEnd(30), String(r.tokens.length).padStart(8), rp.ratio.toFixed(3).padStart(13), (gzipSync(txt).length / txt.length).toFixed(3).padStart(10), (new Set(t).size / t.length).toFixed(3).padStart(11), ' ', rp.top.slice(0, 3).map(x => `${x.pair}×${x.n}`).join(' | ')); }
