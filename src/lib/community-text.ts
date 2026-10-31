// Community manuscripts: browser-safe, seeded and append-only. Source sentences never change.
import { cite, getBook, getParagraph, hash, rng, TOTAL_BOOKS, type Passage } from './library';
import { dictionaryEntry } from './dictionary';
import type { AmnesiacState, Community } from './amnesiac';
import type { WorldEvent } from './events';

export interface CitationCoordinate { readonly bookId: number; readonly page: number; readonly paragraph: number; readonly sentence: number }
export type MutationKind = 'substitution' | 'restructure' | 'semantic-drift' | 'lacuna' | 'interpolation';
export interface Mutation { readonly tick: number; readonly passageAddress: CitationCoordinate | null; readonly kind: MutationKind; readonly before: string; readonly after: string; readonly cause: string }
export interface SemanticEntry { readonly word: string; readonly sourceDenotation: string; readonly localDenotation: string; readonly divergedAt: number }
export interface CommunityPassage {
  readonly sourceAddress: CitationCoordinate | null; readonly localId?: string;
  readonly currentForm: string; readonly semanticLayer: readonly SemanticEntry[];
  readonly transmissionLog: readonly Mutation[]; readonly divergenceScore: number; readonly sacred: boolean;
}
export interface CommunityText { readonly communityId: string; readonly passages: readonly CommunityPassage[]; readonly overallDivergence: number; readonly lastMutatedTick: number; readonly readings?: readonly import('./recursive-reading').RecursiveReading[] }
export interface SemanticConflict { word: string; meaningInA: string; meaningInB: string; dangerLevel: 'minor' | 'significant' | 'dangerous' }
export interface IntelligibilityResult { score: number; degreeLabel: string; sharedPassages: number; lacunae: string[]; semanticFalseMatches: SemanticConflict[]; bridgePassages: CommunityPassage[] }
export const COMMUNITY_TEXT_STEPS = 8;
export const addressKey = (a: CitationCoordinate | null) => a ? `${a.bookId}:${a.page}:${a.paragraph}:${a.sentence}` : 'local';
export const addressLabel = (a: CitationCoordinate | null) => a ? cite({ book: getBook(a.bookId), ...a }) : 'Local interpolation · no source coordinate';
export function coordinateOf(p: Pick<Passage, 'book' | 'page' | 'paragraph' | 'sentence'>): CitationCoordinate {
  return Object.freeze({ bookId: p.book.id, page: p.page, paragraph: p.paragraph, sentence: p.sentence });
}
export function coordinateFromCite(label: string): CitationCoordinate | null {
  const m = label.match(/folio (\d+) ¶(\d+) s\.(\d+)/);
  if (!m) return null;
  for (let bookId = 0; bookId < TOTAL_BOOKS; bookId++) if (label.startsWith(`${getBook(bookId).title} —`))
    return Object.freeze({ bookId, page: Number(m[1]), paragraph: Number(m[2]), sentence: Number(m[3]) });
  return null;
}
let corpus: readonly CommunityPassage[] | undefined;
const sources = new Map<string, string>();
function sourceCorpus(): readonly CommunityPassage[] {
  if (corpus) return corpus;
  const out: CommunityPassage[] = [];
  for (let bookId = 0; bookId < TOTAL_BOOKS; bookId++) {
    const book = getBook(bookId);
    for (let page = 1; page <= book.pages; page++) for (let paragraph = 1; paragraph <= 4; paragraph++)
      getParagraph(book, page, paragraph).forEach((currentForm, i) => {
        const sourceAddress = Object.freeze({ bookId, page, paragraph, sentence: i + 1 });
        sources.set(addressKey(sourceAddress), currentForm);
        out.push(Object.freeze({ sourceAddress, currentForm, semanticLayer: Object.freeze([]), transmissionLog: Object.freeze([]), divergenceScore: 0, sacred: false }));
      });
  }
  corpus = Object.freeze(out); return corpus;
}
export function createCommunityText(communityId: string): CommunityText {
  return { communityId, passages: [...sourceCorpus()], overallDivergence: 0, lastMutatedTick: -1 };
}
const legacyTexts = new Map<string, CommunityText>();
export function textOf(g: Community): CommunityText {
  if (g.text) return g.text;
  const text = legacyTexts.get(g.id) ?? createCommunityText(g.id); legacyTexts.set(g.id, text); return text;
}
export function sourceForm(a: CitationCoordinate | null): string { sourceCorpus(); return a ? sources.get(addressKey(a)) ?? '' : ''; }
const passageIndexes = new WeakMap<readonly CommunityPassage[], Map<string, CommunityPassage>>();
function passageIndex(passages: readonly CommunityPassage[]) {
  const hit = passageIndexes.get(passages); if (hit) return hit;
  const index = new Map<string, CommunityPassage>();
  for (const p of passages) {
    const key = p.sourceAddress ? addressKey(p.sourceAddress) : p.localId ?? p.currentForm;
    if (!index.has(key)) index.set(key, p);
  }
  passageIndexes.set(passages, index); return index;
}
export function passageIn(g: Community, address: CitationCoordinate): CommunityPassage | undefined {
  return passageIndex(textOf(g).passages).get(addressKey(address));
}
const words = (s: string): string[] => s.toLowerCase().match(/[a-z]+/g) ?? [];
function similarity(a: string, b: string): number {
  if (a === b) return 1;
  if (a === '[lost]' || b === '[lost]') return 0;
  const x = words(a), y = words(b), counts = new Map<string, number>();
  for (const w of x) counts.set(w, (counts.get(w) ?? 0) + 1);
  let shared = 0;
  for (const w of y) if ((counts.get(w) ?? 0) > 0) { shared++; counts.set(w, (counts.get(w) ?? 0) - 1); }
  // Word order matters as well as vocabulary.
  const pairs = new Set(x.slice(1).map((w, i) => `${x[i]} ${w}`));
  const order = y.slice(1).filter((w, i) => pairs.has(`${y[i]} ${w}`)).length / Math.max(1, x.length - 1, y.length - 1);
  return 0.75 * (2 * shared / Math.max(1, x.length + y.length)) + 0.25 * order;
}
function mean(ps: readonly CommunityPassage[]) { return ps.reduce((n, p) => n + p.divergenceScore, 0) / Math.max(1, ps.length); }
/** The sole mutation writer. Never rewrites or prunes a prior log or changes an origin. */
export function appendMutation(text: CommunityText, index: number, kind: MutationKind, after: string, cause: string, tick: number, semantic?: SemanticEntry): CommunityText {
  const p = text.passages[index];
  if (!p || p.sacred || (p.currentForm === after && !semantic)) return text;
  const layer = semantic ? [...p.semanticLayer.filter(e => e.word !== semantic.word), semantic] : p.semanticLayer;
  const next: CommunityPassage = { ...p, currentForm: after, semanticLayer: layer,
    transmissionLog: [...p.transmissionLog, Object.freeze({ tick, passageAddress: p.sourceAddress, kind, before: p.currentForm, after, cause })],
    divergenceScore: after === '[lost]' ? 1 : Math.min(1, 1 - similarity(sourceForm(p.sourceAddress), after) + layer.length * 0.08) };
  const passages = text.passages.map((x, i) => i === index ? next : x);
  return { ...text, passages, overallDivergence: mean(passages), lastMutatedTick: tick };
}
export function protectPassage(g: Community, index: number, sacred: boolean): Community {
  const text = textOf(g), p = text.passages[index]; if (!p) return g;
  return { ...g, text: { ...text, passages: text.passages.map((x, i) => i === index ? { ...x, sacred } : x) } };
}
export const communityAge = (g: Community, tick: number) => Math.max(0, tick - (g.foundedTick ?? 0));
export function worldSeedOf(s: AmnesiacState) { return s.worldSeed ?? hash(s.places.slice(0, 3).map(p => `${p.id}:${p.citation.cite}`).join('|')); }
export function tradeContact(s: AmnesiacState, a: string, b?: string): boolean {
  const tick = s.world?.ticks ?? 0;
  return (s.world?.events ?? []).some(e => e.kind === 'trade' && e.textInteraction?.contact !== false && tick - (e.tick ?? -1000) <= 48 && e.witnesses?.some(id => s.characters.find(c => c.id === id)?.communityId === a)
    && e.witnesses?.some(id => { const g = s.characters.find(c => c.id === id)?.communityId; return g && g !== a && (!b || g === b); }));
}
function interpolate(text: CommunityText, e: WorldEvent, tick: number): CommunityText {
  const localId = `local-${e.id}`;
  if (text.passages.some(p => p.localId === localId)) return text;
  const currentForm = `In year ${e.year}, ${e.text.replace(/\.?$/, '.')}`;
  const p: CommunityPassage = { sourceAddress: null, localId, currentForm, sacred: false, semanticLayer: [], divergenceScore: 1,
    transmissionLog: [Object.freeze({ tick, passageAddress: null, kind: 'interpolation', before: '', after: currentForm, cause: `${e.kind}:${e.id}` })] };
  const passages = [...text.passages, p];
  return { ...text, passages, overallDivergence: mean(passages), lastMutatedTick: tick };
}
const substitutions: [RegExp, string, string][] = [
  [/coast|island|sea|shore/, 'road', 'channel'], [/forest|wood|copse/, 'house', 'grove'],
  [/mountain|stone|chalk/, 'field', 'ledge'], [/marsh|river|lake/, 'land', 'bank'], [/plain|grass/, 'gold', 'grain'],
];
/** Once per community cadence; randomness is only world seed × community × tick. */
export function mutateCommunityText(g: Community, s: AmnesiacState, tick: number): Community {
  let text = textOf(g);
  if (tick % COMMUNITY_TEXT_STEPS || g.lastTextTick === tick) return g.text ? g : { ...g, text };
  const r = rng(hash(`${worldSeedOf(s)}:${g.id}:${tick}:text`));
  const age = communityAge(g, tick), ground = s.world?.infill.find(p => p.id === g.siteId);
  const frontier = ground?.anchors.some(id => s.places.find(p => p.id === id)?.founder);
  const contact = tradeContact(s, g.id);
  const rate = (g.creed?.kind === 'refusers' || frontier ? 1.8 : 1) * (contact ? 0.35 : 1);
  const events = (s.world?.events ?? []).filter(e => e.settlementId === g.id && (e.tick ?? -1) > tick - COMMUNITY_TEXT_STEPS && (e.tick ?? Infinity) <= tick);
  for (const e of events.filter(e => /^(raid|blight|invention|founding)$/.test(e.kind)))
    if (r() < 0.18 * rate) text = interpolate(text, e, tick);
  const live = text.passages.map((p, i) => ({ p, i })).filter(({ p }) => !p.sacred && p.currentForm !== '[lost]');
  const pick = (pool: typeof live) => pool[Math.floor(r() * pool.length)];
  const swap = substitutions.find(([re]) => re.test(`${ground?.terrain} ${ground?.description}`));
  if (swap && r() < 0.12 * rate) {
    const [, from, to] = swap, re = new RegExp(`\\b${from}\\b`, 'gi'), found = pick(live.filter(({ p }) => new RegExp(`\\b${from}\\b`, 'i').test(p.currentForm)));
    if (found) text = appendMutation(text, found.i, 'substitution', found.p.currentForm.replace(re, to), `local-${ground?.terrain ?? 'resource'}`, tick);
  }
  if (g.creed && r() < 0.025 * rate) {
    const found = pick(live); if (found) {
      const form = text.passages[found.i]?.currentForm ?? found.p.currentForm;
      const clause = form.replace(/[.!?]+$/, '').replace(/^./, c => c.toLowerCase());
      const after = g.creed.kind === 'levellers' ? `Together we hold that ${clause}.`
        : g.creed.kind === 'raiders' ? `We seize our right: ${clause}.`
        : g.creed.kind === 'ascetics' ? `It is relinquished, that ${clause}.` : `Let it be known unto the households: ${clause}.`;
      text = appendMutation(text, found.i, 'restructure', after, `${g.creed.kind}-creed`, tick);
    }
  }
  // Meanings shift only after a metaphor is attested in an old local telling.
  const tellings = [...(g.myths ?? []).filter(m => tick - m.tick >= 200).map(m => m.text), ...(g.beliefs ?? []).filter(b => tick - b.tick >= 200).map(b => b.text)];
  if (age >= 200 && r() < 0.012 * rate) {
    const metaphors: [string, RegExp, string][] = [['road', /road.*(oath|promise|covenant)|covenant.*road/i, 'covenant'], ['gold', /gold.*(sin|shame|greed)/i, 'moral corruption'], ['water', /water.*(remember|debt|promise)/i, 'an obligation that returns'], ['house', /house.*(kin|people|family)/i, 'the lineage rather than its dwelling']];
    const m = metaphors.find(([, re]) => tellings.some(t => re.test(t)));
    if (m) { const [word, , localDenotation] = m;
      const found = pick(live.filter(({ p }) => words(p.currentForm).includes(word) && !p.semanticLayer.some(e => e.word === word)));
      if (found) text = appendMutation(text, found.i, 'semantic-drift', text.passages[found.i]?.currentForm ?? found.p.currentForm, 'generational-metaphor', tick,
        { word, sourceDenotation: dictionaryEntry(word)?.gloss ?? (word === 'road' ? 'physical path' : `literal ${word}`), localDenotation, divergedAt: tick });
    }
  }
  const ascetic = g.creed?.kind === 'ascetics', shame = events.some(e => e.kind === 'crime' || e.kind === 'raid');
  if ((ascetic && r() < 0.2) || (shame && r() < 0.08) || (age > 200 && r() < 0.008 * rate)) {
    const shameAddresses = events.filter(e => e.kind === 'crime' || e.kind === 'raid').map(e => coordinateFromCite(e.citation.cite)).filter(Boolean).map(a => addressKey(a));
    const eligible = live.filter(({ p }) => ascetic ? /gold|wealth|rich|silver|money/i.test(p.currentForm) : shame ? shameAddresses.includes(addressKey(p.sourceAddress)) : true);
    const found = pick(eligible);
    if (found) text = appendMutation(text, found.i, 'lacuna', '[lost]', ascetic ? 'ascetic-creed' : shame ? 'shameful-event' : 'generational-loss', tick);
  }
  return { ...g, text, lastTextTick: tick };
}
export function growCommunityTexts(s: AmnesiacState): AmnesiacState {
  if (!s.world) return s;
  const communities = s.world.communities.map(g => mutateCommunityText(g, s, s.world?.ticks ?? 0));
  return communities.every((g, i) => g === s.world?.communities[i]) ? s : { ...s, world: { ...s.world, communities } };
}
export function intelligibilityLabel(score: number): string {
  return score >= 0.85 ? 'Full comprehension' : score >= 0.70 ? 'Minor divergence' : score >= 0.55 ? 'Significant divergence' : score >= 0.40 ? 'Partial comprehension' : score >= 0.25 ? 'Ritual comprehension' : score >= 0.10 ? 'False comprehension' : 'Mutual incomprehension';
}
const cache = new WeakMap<readonly CommunityPassage[], WeakMap<readonly CommunityPassage[], IntelligibilityResult>>();
/** Cache by immutable manuscript identity, not tick. New mutations naturally invalidate both directions. */
export function calculateIntelligibility(a: Community | CommunityText, b: Community | CommunityText): IntelligibilityResult {
  const A = 'passages' in a ? a : textOf(a), B = 'passages' in b ? b : textOf(b);
  const hit = cache.get(A.passages)?.get(B.passages); if (hit) return hit;
  const key = (p: CommunityPassage) => p.sourceAddress ? addressKey(p.sourceAddress) : p.localId ?? p.currentForm;
  const map = new Map(B.passages.map(p => [key(p), p]));
  const lacunae: string[] = [], bridges: { p: CommunityPassage; score: number }[] = [], conflicts = new Map<string, SemanticConflict>();
  let total = 0, sharedPassages = 0;
  for (const p of A.passages) {
    const q = map.get(key(p)); if (!q) continue;
    if ((p.currentForm === '[lost]') !== (q.currentForm === '[lost]')) lacunae.push(addressLabel(p.sourceAddress));
    if (p.currentForm === '[lost]' && q.currentForm === '[lost]') continue; // absence is not shared understanding
    if (p.currentForm === q.currentForm && !p.semanticLayer.length && !q.semanticLayer.length) { total++; sharedPassages++; if (bridges.length < 5) bridges.push({ p, score: 1 }); continue; }
    let score = similarity(p.currentForm, q.currentForm);
    const qWords = new Set(words(q.currentForm));
    const common = new Set(words(p.currentForm).filter(w => qWords.has(w)));
    for (const word of new Set([...p.semanticLayer, ...q.semanticLayer].map(e => e.word))) {
      if (!common.has(word)) continue;
      const ap = p.semanticLayer.find(e => e.word === word), bp = q.semanticLayer.find(e => e.word === word);
      const source = ap?.sourceDenotation ?? bp?.sourceDenotation ?? `literal ${word}`;
      const meaningInA = ap?.localDenotation ?? source, meaningInB = bp?.localDenotation ?? source;
      if (meaningInA !== meaningInB) { conflicts.set(word, { word, meaningInA, meaningInB, dangerLevel: 'dangerous' }); score *= 0.45; }
    }
    total += score;
    if (score >= 0.4) { sharedPassages++; bridges.push({ p, score }); }
  }
  const score = Math.max(0, Math.min(1, total / Math.max(1, A.passages.length, B.passages.length)));
  const result = { score, degreeLabel: intelligibilityLabel(score), sharedPassages, lacunae, semanticFalseMatches: [...conflicts.values()], bridgePassages: bridges.sort((a, b) => b.score - a.score).slice(0, 5).map(x => x.p) };
  const row = cache.get(A.passages) ?? new WeakMap<readonly CommunityPassage[], IntelligibilityResult>(); row.set(B.passages, result); cache.set(A.passages, row); return result;
}
export function playerCommunity(s: AmnesiacState): Community | undefined {
  return s.world?.communities.find(g => g.id === (s.playerCommunityId ?? s.characters[0]?.communityId)) ?? s.world?.communities[0];
}