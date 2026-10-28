// The full Webster 1913 word web, the six books' usage links, community myth links and a curated
// Britannica 1911 subset. Fetched once from /lexicon (static, public domain) and held in memory;
// every lookup is pure and synchronous, falling back to the bundled excerpt before loading.
import { dictionaryEntry, DICTIONARY_CITE, setDictionaryFallback } from './dictionary';
import type { AmnesiacState, CharacterCard } from './amnesiac';
import { genesisTales, livingTales } from './etiology';
import { knownConcepts } from './ontology';
import { schoolingOf, DOMAINS } from './education';
import { capacitiesOf } from './niche';
import { hash } from './library';

type Row = [pos: string, gloss: string, links: string[]];
export interface Meaning { word: string; pos: string; gloss: string; links: string[]; cite: string }
export interface Article { topic: string; text: string; cite: string }
export const BRITANNICA_CITE = 'Encyclopaedia Britannica, 11th edition (1911)';
const BOOK_IDS = ['0', '1', '2', '3', '4', '5'];

const words = new Map<string, Row>();
let usage: Record<string, Record<string, string[]>> = {};
let britannica: Record<string, [string, string]> = {};
/** Build-time enriched usage web (scripts/enrich-lexicon.py): word → [neighbour, weight 1..99]. */
let web: Record<string, [string, number][]> = {};
let loaded = false;
let pending: Promise<void> | undefined;

export interface LexiconData { letters: Record<string, Record<string, Row>>; usage: typeof usage; britannica: typeof britannica; web?: typeof web }
/** Install already-read data (tests, or a host that read the files itself). */
export function installLexicon(d: LexiconData) {
  words.clear();
  for (const part of Object.values(d.letters)) for (const [w, r] of Object.entries(part)) words.set(w, r);
  usage = d.usage; britannica = d.britannica; web = d.web ?? {}; loaded = true; mythCache.clear();
  setDictionaryFallback(w => { const k = lemma(w); const r = k ? words.get(k) : undefined; return k && r && r[1] ? { word: k, gloss: r[1] } : undefined; });
}
export const lexiconLoaded = () => loaded;
export const lexiconSize = () => words.size;

/** Fetch every letter, the usage links and the encyclopedia; reports 0..1 progress. Safe to call repeatedly. */
export function loadLexicon(onProgress?: (p: number) => void, base = '/lexicon'): Promise<void> {
  if (loaded) return Promise.resolve();
  if (pending) return pending;
  const files = [...'abcdefghijklmnopqrstuvwxyz', 'usage', 'britannica', 'web'];
  let done = 0;
  pending = Promise.all(files.map(async f => {
    const r = await fetch(`${base}/${f}.json`);
    const j = r.ok ? await r.json() : {};
    onProgress?.(++done / files.length);
    return [f, j] as const;
  })).then(parts => {
    const letters: LexiconData['letters'] = {};
    let u: typeof usage = {}, b: typeof britannica = {}, wb: typeof web = {};
    for (const [f, j] of parts) { if (f === 'usage') u = j; else if (f === 'web') wb = j; else if (f === 'britannica') b = j; else letters[f] = j; }
    installLexicon({ letters, usage: u, britannica: b, web: wb });
  }).catch(() => { pending = undefined; });
  return pending;
}

export function lemma(input: string): string | undefined {
  const w = input.toLowerCase().replace(/[^a-z]/g, '');
  if (w.length < 2) return undefined;
  const irregular: Record<string, string> = { children: 'child', geese: 'goose', mice: 'mouse', men: 'man', women: 'woman', feet: 'foot', teeth: 'tooth', wolves: 'wolf', knives: 'knife', lives: 'life', wives: 'wife', leaves: 'leaf' };
  const cands = [w, irregular[w] ?? '', ...[['ies', 'y'], ['ves', 'f'], ['es', ''], ['s', ''], ['ied', 'y'], ['ed', ''], ['ed', 'e'], ['ing', ''], ['ing', 'e'], ['er', ''], ['ly', '']]
    .filter(([a]) => w.endsWith(a!)).map(([a, b]) => w.slice(0, -a!.length) + b), w.replace(/(.)\1(ed|ing)$/, '$1')];
  return cands.find(x => x.length > 1 && (words.has(x) || (!loaded && dictionaryEntry(x)?.word === x)));
}

export function meaningOf(input: string): Meaning | undefined {
  const w = lemma(input);
  if (!w) return undefined;
  const row = words.get(w);
  if (row) return { word: w, pos: row[0], gloss: row[1], links: row[2], cite: `${DICTIONARY_CITE}, “${w}”` };
  const d = dictionaryEntry(w);
  return d ? { word: d.word, pos: '', gloss: d.gloss, links: [], cite: d.cite } : undefined;
}

const mythCache = new Map<string, Map<string, string[]>>();
const MYTH_STOP = new Set('the and that with from this they them their there were have which what when then into upon your will shall would only once said some so its it is was be of to in a an as at by for on or not but'.split(' '));
/** Words that travel together in one community's myths: its own context for meaning. */
export function mythLinks(s: AmnesiacState, communityId: string | undefined): Map<string, string[]> {
  const g = s.world?.communities.find(x => x.id === communityId);
  if (!g) return new Map();
  const key = `${g.id}:${s.world?.ticks ?? 0}`;
  const hit = mythCache.get(key); if (hit) return hit;
  const tales = [...genesisTales(s, g).map(t => t.telling), ...livingTales(s, g).map(t => t.current)];
  const co = new Map<string, Map<string, number>>();
  for (const t of tales) for (const sent of t.toLowerCase().split(/[.;!?]/)) {
    const ws = [...new Set((sent.match(/[a-z]+/g) ?? []).filter(x => x.length > 2 && !MYTH_STOP.has(x)).map(x => lemma(x) ?? x))];
    for (const a of ws) for (const b of ws) if (a !== b) { const m = co.get(a) ?? new Map(); m.set(b, (m.get(b) ?? 0) + 1); co.set(a, m); }
  }
  const out = new Map([...co].map(([w, m]) => [w, [...m].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0])).slice(0, 5).map(x => x[0])]));
  if (mythCache.size > 40) mythCache.clear();
  mythCache.set(key, out);
  return out;
}

export interface Lens { books?: string[]; myth?: Map<string, string[]>; learned?: Record<string, number> | undefined }
export interface Association { word: string; via: 'definition' | 'book' | 'usage' | 'myth'; weight: number }
/** One step out from a word: what Webster says it is made of, how the chosen books use it, and what the myth ties to it. */
export function associations(input: string, lens: Lens = {}): Association[] {
  const w = lemma(input) ?? input.toLowerCase();
  const out = new Map<string, Association>();
  const add = (x: string, via: Association['via'], weight: number) => { const o = out.get(x); if (x !== w && (!o || o.weight < weight)) out.set(x, { word: x, via, weight: (o?.weight ?? 0) + weight }); };
  // Usage outranks the dictionary: how the books actually use a word says more than its gloss.
  meaningOf(w)?.links.forEach((x, i) => add(x, 'definition', 0.6 - i * 0.06));
  web[w]?.forEach(([x, k]) => add(x, 'usage', 0.4 + k / 99));
  for (const b of lens.books ?? BOOK_IDS) usage[b]?.[w]?.forEach((x, i) => add(x, 'book', 0.8 - i * 0.1));
  lens.myth?.get(w)?.forEach((x, i) => add(x, 'myth', 1.2 - i * 0.15));
  for (const [edge, weight] of Object.entries(lens.learned ?? {})) { const [a, b] = edge.split('|'); if (a === w && b && weight > 0) add(b, 'myth', weight); }
  return [...out.values()].sort((a, b) => b.weight - a.weight || a.word.localeCompare(b.word));
}

/** Shortest walk (≤ depth) from an unfamiliar word to something the listener already knows. */
export function bridge(input: string, known: Set<string>, lens: Lens = {}, depth = 8): string[] | undefined {
  const start = lemma(input) ?? input.toLowerCase();
  if (known.has(start)) return [start];
  const seen = new Map<string, string | null>([[start, null]]);
  let frontier = [start];
  for (let d = 0; d < depth && frontier.length; d++) {
    const next: string[] = [];
    for (const w of frontier) for (const a of associations(w, lens).filter(x => x.via !== 'book' && !/^(adv|pron|prep|conj|interj)/.test(words.get(x.word)?.[0] ?? '') && !/^(somewhat|something|anything|certain|various|general|common|usually|especially|denote|denoting|relating|pertaining)$/.test(x.word)).slice(0, 5)) {
      if (seen.has(a.word)) continue;
      seen.set(a.word, w);
      if (known.has(a.word)) { const path = [a.word]; let p = seen.get(a.word); while (p) { path.unshift(p); p = seen.get(p) ?? null; } return path; }
      next.push(a.word);
    }
    frontier = next.slice(0, 80);
  }
  return undefined;
}

/** Everything this resident would recognise as their own world: everyday life, trade, ground and schooling. */
export function knownWorld(s: AmnesiacState, c: CharacterCard): Set<string> {
  const trade = (c.entries.find(e => e.field === 'Occupation')?.value ?? '').toLowerCase();
  const g = s.world?.communities.find(x => x.id === c.communityId);
  const terrain = s.world?.infill.find(p => p.id === g?.siteId)?.terrain as string | undefined;
  const GENERIC = /^(father|mother|son|daughter|man|woman|person|people|child|thing|time|day|year|place|part|name|family|house|home)$/;
  return new Set([...knownConcepts(trade, terrain), ...trade.split(/\s+/).filter(x => x.length > 2)].map(x => lemma(x) ?? x).filter(x => !GENERIC.test(x)));
}

/** A resident's lens: the books their heritage favours plus their own community's myth. */
export function lensOf(s: AmnesiacState, c: CharacterCard): Lens {
  const h = (hash(`${c.communityId ?? c.id}:books`) >>> 0);
  return { books: [String(h % 6), String((h >>> 3) % 6)], myth: mythLinks(s, c.communityId), learned: s.world?.civic?.profiles[c.id]?.links };
}

export function articleOf(topic: string): Article | undefined {
  const w = lemma(topic) ?? topic.toLowerCase();
  const a = britannica[w] ?? britannica[topic.toLowerCase()];
  return a ? { topic: w, text: a[0], cite: `${BRITANNICA_CITE}, “${w}” (Project Gutenberg #${a[1]})` } : undefined;
}

export type Familiarity = 'expert' | 'common' | 'schooled' | 'hearsay' | 'none';
/** How much of an encyclopedia article a resident could plausibly know. */
export function familiarity(s: AmnesiacState, c: CharacterCard, topic: string): Familiarity {
  const w = lemma(topic) ?? topic.toLowerCase();
  const known = knownWorld(s, c);
  const k = capacitiesOf(c);
  if (known.has(w)) return everyday().has(w) ? 'common' : 'expert';
  const sch = schoolingOf(s, c);
  // A subject is schooled if it, or what Webster says it is about, falls in a kept lesson or a passion.
  const about = [w, ...(meaningOf(w)?.links ?? []).slice(0, 4)].join(' ');
  if (sch.passions.some(p => p.words.test(about)) || sch.lessons.some(l => l.kept && DOMAINS[l.domain].words.test(about))) return 'schooled';
  if (k.cunning + k.plasticity >= 1 || bridge(w, known, lensOf(s, c), 5)) return 'hearsay';
  return 'none';
}

let everydaySet: Set<string> | undefined;
const everyday = () => everydaySet ??= new Set(knownConcepts('', undefined).map(x => lemma(x) ?? x));
