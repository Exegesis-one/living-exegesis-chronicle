// bun scripts/build-reading.ts [--extra "Title|/path/to/book.txt" ...]
// What a resident has taken from the books she has read: ideas, not sentences. Each text is cut into scenes of ~120 words; a content word
// (a Webster headword) that turns up in enough scenes becomes the focus of an idea, and the words that turn up with it more often than
// chance (lift) are its members, with how the scenes it turns up in lean (harm, warning, wrong, deed: story-shapes.ts's beats). The form of
// telling is also read off as numbers: who speaks, who is addressed, how much is said aloud, how long the sentences run, how far the telling
// goes by list, question or plain sequence, and how its beats follow one another. The output carries no sentence and no run of words from any
// book, so it can be shipped even where the text cannot (a private manuscript is read from a path and never copied). Deterministic.
import { readFileSync, writeFileSync, readdirSync } from 'fs';
import { beatsOf, BEATS, arcsOf, type Beat } from '../src/lib/story-shapes';

const slug = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');
const books = JSON.parse(readFileSync('src/lib/corpus/books.json', 'utf8')) as { id: number; title: string; author: string; year: number; paragraphs: string[] }[];
const texts: { id: string; title: string; author?: string; year?: number; text: string; public: boolean }[] = books.map(b => ({ id: `read:${slug(b.title)}`, title: b.title, author: b.author, year: b.year, text: b.paragraphs.join('\n'), public: true }));
const args = process.argv.slice(2);
// --extra "Title|path|pub" adds a text (pub: public domain, shippable; otherwise a private manuscript read in place); --skip 2,3 drops excerpt books a fuller text replaces.
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--extra') { const [title, path, pub] = args[++i]!.split('|'); texts.push({ id: `read:${slug(title!)}`, title: title!, text: readFileSync(path!, 'utf8'), public: pub === 'pub' }); }
  if (args[i] === '--skip') { const drop = new Set(args[++i]!.split(',')); for (let j = texts.length - 1; j >= 0; j--) if (drop.has(texts[j]!.id.slice(5)) || drop.has(String(books[j]?.id))) texts.splice(j, 1); }
}

// Webster headwords with their first part of speech; only these can be the content of an idea (so no invented name can enter one).
const web = new Map<string, string>();
for (const f of readdirSync('public/lexicon').filter(f => /^[a-z]\.json$/.test(f))) for (const [w, r] of Object.entries(JSON.parse(readFileSync(`public/lexicon/${f}`, 'utf8')) as Record<string, [string, string, string[]]>)) web.set(w, r[0]);
const lemma = (w: string): string | undefined => {
  for (const c of [w, w.replace(/ies$/, 'y'), w.replace(/es$/, ''), w.replace(/s$/, ''), w.replace(/ed$/, ''), w.replace(/ed$/, 'e'), w.replace(/ing$/, ''), w.replace(/ing$/, 'e'), w.replace(/ly$/, '')]) if (c.length >= 3 && web.has(c)) return c;
};
const CONTENT = (pos: string | undefined) => !!pos && /^(n|a|v|p\. ?a|v\. ?[ti])/.test(pos);
const STOP = new Set('make made come came went gone take took give gave know knew think thought say tell told seem look looked find found put set let get got mean nothing something everything anything thing things place time year years day days way part kind sort more less down much many each still yet must should might never ever again away back well even just also here there where while whole same other another upon out off over under through between before after among against without within about above below having being doing going coming taking making the and for are but not you all any can had her was one our out has his how its may who did get him she too use now way own see two said that this with from have they were been what when will your their there which would about could other these than then them some into only over such'.split(' '));

// A word that is mostly written with a capital in mid-sentence is a name, not a content word, even when Webster has the same headword.
const proper = (text: string): Set<string> => { const cap = new Map<string, number>(), low = new Map<string, number>(); for (const m of text.matchAll(/(^|[^.!?"“]\s+)([A-ZÀ-Þ][a-zà-ÿ]+)|\b([a-zà-ÿ]{3,})\b/g)) { if (m[2]) { const k = m[2].toLowerCase(); cap.set(k, (cap.get(k) ?? 0) + 1); } else if (m[3]) low.set(m[3], (low.get(m[3]) ?? 0) + 1); } return new Set([...cap].filter(([k, c]) => c >= 3 && c > 2 * (low.get(k) ?? 0)).map(([k]) => k)); };
const SCENE = 120, MIN_SCENES = 6, MAX_FOCI = 90, MAX_MEMBERS = 8;
const out: unknown[] = [];
for (const t of texts) {
  const names = proper(t.text), words = t.text.match(/[A-Za-zÀ-ÿ'’-]+/g) ?? [], scenes: string[][] = [], raw: string[] = [];
  for (let i = 0; i < words.length; i += SCENE) raw.push(words.slice(i, i + SCENE).join(' '));
  for (const r of raw) { const set = new Set<string>(); for (const w of r.toLowerCase().match(/[a-zà-ÿ]+/g) ?? []) { if (w.length < 3 || STOP.has(w)) continue; const l = lemma(w); if (l && CONTENT(web.get(l)) && !STOP.has(l) && !names.has(l) && !names.has(w)) set.add(l); } scenes.push([...set]); }
  const df = new Map<string, number>(); for (const s of scenes) for (const l of s) df.set(l, (df.get(l) ?? 0) + 1);
  const N = scenes.length, small = N < 200, MINC = small ? 2 : 4, MINS = small ? 3 : MIN_SCENES, common = (l: string) => df.get(l)! > 0.1 * N;
  const foci = [...df].filter(([l, n]) => n >= MINS && !common(l) && web.get(l)!.startsWith('n')).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, MAX_FOCI);
  const beatsAt = raw.map(r => new Set(beatsOf(r)));
  const ideas = foci.map(([f, n]) => {
    const co = new Map<string, number>(); const at: number[] = []; scenes.forEach((s, i) => { if (s.includes(f)) { at.push(i); for (const l of s) if (l !== f) co.set(l, (co.get(l) ?? 0) + 1); } });
    const members = [...co].filter(([l, c]) => c >= MINC && !common(l)).map(([l, c]) => ({ l, c, lift: (c / n) / (df.get(l)! / N) })).filter(m => m.lift >= 3).sort((a, b) => b.lift * Math.log(1 + b.c) - a.lift * Math.log(1 + a.c) || (a.l < b.l ? -1 : 1)).slice(0, MAX_MEMBERS).map(m => [m.l, +m.lift.toFixed(1), m.c] as const);
    const feel = Object.fromEntries(BEATS.map(b => [b, +(at.filter(i => beatsAt[i]!.has(b)).length / n).toFixed(2)])) as Record<Beat, number>;
    return { focal: f, n, members, feel };
  }).filter(i => i.members.length >= (small ? 3 : 4)).sort((a, b) => b.members.reduce((x, m) => x + m[1], 0) * Math.log(b.n) - a.members.reduce((x, m) => x + m[1], 0) * Math.log(a.n));
  // The form of telling, as rates per hundred words.
  const sents = t.text.split(/(?<=[.!?])\s+/).filter(s => s.trim().length > 2), W = Math.max(1, words.length), per = (re: RegExp) => +(((t.text.match(re) ?? []).length / W) * 100).toFixed(2);
  const arcs = beatsAt.map(s => [...s]);
  const trans: Record<string, number> = {}; for (let i = 0; i + 1 < arcs.length; i++) for (const a of arcs[i]!) for (const b of arcs[i + 1]!) trans[`${a}>${b}`] = (trans[`${a}>${b}`] ?? 0) + 1;
  const form = { I: per(/\b(I|my|me|mine|myself)\b/g), we: per(/\b(we|our|us)\b/gi), you: per(/\b(you|your|thou|thy|thee)\b/gi), he: per(/\b(he|she|they|his|her|their)\b/gi), said: per(/["“”]/g) / 2, ask: per(/\?/g), past: per(/\b(was|were|had|did)\b/g), now: per(/\b(is|are|am|doth|hath)\b/g), comma: +((t.text.match(/,/g) ?? []).length / Math.max(1, sents.length)).toFixed(2), sentence: +(W / Math.max(1, sents.length)).toFixed(1), and: per(/\band\b/gi) };
  // Narrative schemas: arcs of beats across scenes (harm then a warning; harm then a wrong; harm, a wrong, then a deed), how much more often the text has each than the same scenes shuffled, and what the scenes that hold it keep company with.
  const SPAN = 6, sc = beatsAt, base = arcsOf(sc, SPAN), shuf = { cautionary: 0, villain: 0, full: 0, quest: 0, homecoming: 0 }; let seed = 12345; const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let k = 0; k < 40; k++) { const a = sc.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j]!, a[i]!]; } const r = arcsOf(a, SPAN); shuf.cautionary += r.cautionary / 40; shuf.villain += r.villain / 40; shuf.full += r.full / 40; shuf.quest += r.quest / 40; shuf.homecoming += r.homecoming / 40; }
  const after = (i: number, b: Beat, from = i) => { for (let j = from + 1; j < sc.length && j <= from + SPAN; j++) if (sc[j]!.has(b)) return j; return -1; };
  const inArc: Record<string, Set<number>> = { cautionary: new Set(), villain: new Set(), full: new Set(), quest: new Set(), homecoming: new Set() };
  sc.forEach((s0, i) => { if (s0.has('quest')) { const d = after(i, 'deed'); if (d >= 0) { inArc.quest!.add(i); inArc.quest!.add(d); } } if (!s0.has('harm')) return; const rt = after(i, 'return'); if (rt >= 0) { inArc.homecoming!.add(i); inArc.homecoming!.add(rt); } const wa = after(i, 'warning'); if (wa >= 0) { inArc.cautionary!.add(i); inArc.cautionary!.add(wa); } const wr = after(i, 'wrong'); if (wr >= 0) { inArc.villain!.add(i); inArc.villain!.add(wr); const d = after(wr, 'deed'); if (d >= 0) { inArc.full!.add(i); inArc.full!.add(wr); inArc.full!.add(d); } } });
  const schemas = (['cautionary', 'villain', 'full', 'quest', 'homecoming'] as const).map(arc => {
    const idx = [...inArc[arc]!], cnt = new Map<string, number>(); for (const i of idx) for (const l of scenes[i]!) cnt.set(l, (cnt.get(l) ?? 0) + 1);
    const company = [...cnt].filter(([l, c]) => c >= 3 && !common(l)).map(([l, c]) => ({ l, c, lift: (c / Math.max(1, idx.length)) / (df.get(l)! / N) })).filter(x => x.lift >= 1.8).sort((a, b) => b.lift * Math.log(1 + b.c) - a.lift * Math.log(1 + a.c) || (a.l < b.l ? -1 : 1)).slice(0, 10).map(x => [x.l, +x.lift.toFixed(1), x.c] as const);
    return { arc, n: base[arc], lift: +(base[arc] / Math.max(0.5, shuf[arc])).toFixed(2), scenes: idx.length, company };
  });
  out.push({ id: t.id, title: t.title, ...(t.author ? { author: t.author, year: t.year } : {}), words: W, scenes: N, public: t.public, form, schemas, beats: Object.fromEntries(BEATS.map(b => [b, +(beatsAt.filter(s => s.has(b)).length / N).toFixed(2)])), trans, ideas });
}
writeFileSync('src/lib/corpus/reading.json', JSON.stringify(out));
for (const o of out as any[]) console.log(o.id, o.title.slice(0, 40).padEnd(40), `${o.words}w ${o.scenes}sc ${o.ideas.length} ideas`, JSON.stringify(o.form));
