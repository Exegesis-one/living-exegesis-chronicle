// The story of the stories. Every text keeps its parent, who changed it, how, and what each line was drawn from, so
// how a long story was built out of smaller ones can be read back: which fable it began as, what was woven in, who
// told it again with a line added, which scenes were worked out and not held, and what was going on in the world at
// the contacts its lines come from (hurt, grievance, a contact where the word was or was not repeated, things said of what was not there).
// Read-only. It adds nothing to the world; it says what the world has to have been like for these stories to exist,
// and where a kind of story we would want has nothing to be built from.
import type { NativeCivilization } from './native-civilization';
import type { CodexLine, CodexText } from './native-codex';

export type Valence = 'warning' | 'deed' | 'harm' | 'grievance' | 'displaced' | 'misread' | 'work' | 'absence' | 'scene' | 'plain';
export const VALENCES: Valence[] = ['warning', 'deed', 'harm', 'grievance', 'displaced', 'misread', 'work', 'absence', 'scene', 'plain'];
export type Step = 'seed' | 'elaborated' | 'woven' | 'told together' | 'challenged' | 'scene added' | 'copied' | 'set down again' | 'retold';

interface Index { ep: Map<string, NativeCivilization['episodes'][number]>; ut: Map<string, NonNullable<NativeCivilization['utterances']>[number]>; ev: Map<number, NonNullable<NativeCivilization['lifeEvents']>> }
const CACHE = new WeakMap<NativeCivilization, Index>();
function index(w: NativeCivilization): Index {
  let ix = CACHE.get(w); if (ix) return ix;
  const ev = new Map<number, NonNullable<NativeCivilization['lifeEvents']>>(); for (const e of w.lifeEvents ?? []) (ev.get(e.tick) ?? ev.set(e.tick, []).get(e.tick)!).push(e);
  ix = { ep: new Map(w.episodes.map(e => [e.id, e])), ut: new Map((w.utterances ?? []).map(u => [u.contactId, u])), ev }; CACHE.set(w, ix); return ix;
}
/** What was going on at the contact a line comes from. */
export function valenceOf(w: NativeCivilization, l: CodexLine): Valence {
  if (l.fb) return l.fb.k === 'harm' ? 'harm' : l.fb.k === 'wrong' ? 'grievance' : l.fb.k === 'warn' ? 'warning' : 'deed';
  if (l.th) return 'scene'; if (l.neg) return 'absence';
  const ix = index(w), e = ix.ep.get(l.contactId), u = ix.ut.get(l.contactId); if (!e) return 'plain';
  const here = (ix.ev.get(e.tick) ?? []).filter(x => x.personId === e.actor || x.personId === e.listener);
  if (here.some(x => x.kind === 'wound')) return 'harm';
  if (here.some(x => x.kind === 'grievance')) return 'grievance';
  if (u?.displaced) return 'displaced';
  return e.success ? (e.outcome > 0 ? 'work' : 'plain') : 'misread';
}
export const stepOf = (t: CodexText, parent?: CodexText): Step => !t.parentId ? 'seed' : t.rev ? 'retold' : t.communal ? 'told together' : t.challenged ? 'challenged' : t.wove ? 'woven' : t.lines.some(l => l.th) && parent && t.lines.length === parent.lines.length + 1 && t.lines.find(l => l.th && !parent.lines.some(p => p.contactId === l.contactId)) ? 'scene added' : t.elab ? 'elaborated' : parent && t.lines.length <= parent.lines.length && t.author === parent.author ? 'set down again' : 'copied';

export interface Genealogy { id: string; kind: string; lines: number; held: number; steps: { id: string; step: Step; tick: number; author: string; lines: number }[]; seed?: { id: string; lines: number; mix: Record<Valence, number> }; mix: Record<Valence, number>; thirds: Record<Valence, number>[]; authors: number; generations: number; span: number }
const zero = () => Object.fromEntries(VALENCES.map(v => [v, 0])) as Record<Valence, number>;
const depthOf = (w: NativeCivilization) => { const by = new Map(w.people.map(p => [p.id, p])), d = new Map<string, number>(); const f = (id: string): number => { if (d.has(id)) return d.get(id)!; const p = by.get(id); const v = p?.parentIds?.length ? 1 + Math.max(...p.parentIds.map(f)) : 0; d.set(id, v); return v; }; return f; };

/** How one text was built: its line of descent from the first fable, and what its lines are made of, in thirds from beginning to end. */
export function genealogy(w: NativeCivilization, id: string, depth = depthOf(w)): Genealogy | undefined {
  const by = new Map((w.codex ?? []).map(t => [t.id, t])), t = by.get(id); if (!t) return;
  const chain: CodexText[] = []; for (let x: CodexText | undefined = t; x && chain.length < 400; x = x.parentId ? by.get(x.parentId) : undefined) chain.unshift(x);
  const steps = chain.map((x, i) => ({ id: x.id, step: stepOf(x, chain[i - 1]), tick: x.tick, author: x.author, lines: x.lines.length }));
  const mixOf = (ls: CodexLine[]) => { const m = zero(); for (const l of ls) m[valenceOf(w, l)]++; return m; };
  const third = (i: number) => t.lines.slice(Math.floor(t.lines.length * i / 3), Math.floor(t.lines.length * (i + 1) / 3));
  const authors = new Set(chain.map(x => x.author)), gens = [...authors].map(depth), seed = chain[0]!;
  return { id, kind: t.kind, lines: t.lines.length, held: t.lines.filter(l => !l.th).length, steps, seed: { id: seed.id, lines: seed.lines.length, mix: mixOf(seed.lines) }, mix: mixOf(t.lines), thirds: [0, 1, 2].map(i => mixOf(third(i))), authors: authors.size, generations: gens.length ? Math.max(...gens) - Math.min(...gens) : 0, span: t.tick - seed.tick };
}

export interface Metanarrative { stories: number; analysed: number; meanSteps: Record<Step, number>; seedMix: Record<Valence, number>; storyMix: Record<Valence, number>; thirds: Record<Valence, number>[]; meanAuthors: number; meanGenerations: number; meanSpan: number; meanSeedLines: number; longest?: Genealogy }
/** The longest stories of a world taken together: what they began as, how they grew, what they are made of. Shares, not counts. */
export function metanarrative(w: NativeCivilization, top = 20): Metanarrative {
  const stories = (w.codex ?? []).filter(t => t.kind !== 'law' && t.kind !== 'lore'), depth = depthOf(w), longest = [...stories].sort((a, b) => b.lines.length - a.lines.length).slice(0, top);
  const gs = longest.map(t => genealogy(w, t.id, depth)).filter((g): g is Genealogy => !!g), n = Math.max(1, gs.length);
  const steps = Object.fromEntries((['seed', 'elaborated', 'woven', 'told together', 'challenged', 'scene added', 'copied', 'set down again', 'retold'] as Step[]).map(s => [s, 0])) as Record<Step, number>;
  const norm = (m: Record<Valence, number>) => { const t = Object.values(m).reduce((a, b) => a + b, 0) || 1; return Object.fromEntries(VALENCES.map(v => [v, +(m[v] / t).toFixed(3)])) as Record<Valence, number>; };
  const add = (a: Record<Valence, number>, b: Record<Valence, number>) => { for (const v of VALENCES) a[v] += b[v]; };
  const seedMix = zero(), storyMix = zero(), thirds = [zero(), zero(), zero()];
  for (const g of gs) { for (const s of g.steps) steps[s.step]++; add(seedMix, g.seed!.mix); add(storyMix, g.mix); g.thirds.forEach((m, i) => add(thirds[i]!, m)); }
  for (const s of Object.keys(steps) as Step[]) steps[s] = +(steps[s] / n).toFixed(1);
  return { stories: stories.length, analysed: gs.length, meanSteps: steps, seedMix: norm(seedMix), storyMix: norm(storyMix), thirds: thirds.map(norm), meanAuthors: +(gs.reduce((a, g) => a + g.authors, 0) / n).toFixed(1), meanGenerations: +(gs.reduce((a, g) => a + g.generations, 0) / n).toFixed(1), meanSpan: Math.round(gs.reduce((a, g) => a + g.span, 0) / n), meanSeedLines: +(gs.reduce((a, g) => a + g.seed!.lines, 0) / n).toFixed(1), ...(gs[0] ? { longest: gs[0] } : {}) };
}

/** Whether the fables carry the arc a cautionary tale needs: harm, then the one who wronged, then the deed that answers it. Counts, by text. */
export interface FableArcs { fables: number; harm: number; warning: number; wrong: number; deed: number; cautionary: number; villain: number; full: number; longest: number; causes: Record<string, number>; authors: number }
export function fableArcs(w: NativeCivilization): FableArcs {
  const fs = (w.codex ?? []).filter(t => t.kind === 'fable'), out: FableArcs = { fables: fs.length, harm: 0, warning: 0, wrong: 0, deed: 0, cautionary: 0, villain: 0, full: 0, longest: 0, causes: {}, authors: new Set(fs.flatMap(t => [t.author, ...(t.contributors ?? [])])).size };
  for (const t of fs) {
    const ks = t.lines.map(l => l.fb?.k), at = (k: string, from = 0) => ks.indexOf(k as never, from);
    if (at('harm') >= 0) out.harm++; if (at('warn') >= 0) out.warning++; if (at('wrong') >= 0) out.wrong++; if (at('deed') >= 0) out.deed++;
    const h = at('harm'), wr = h >= 0 ? at('wrong', h + 1) : -1, d = wr >= 0 ? at('deed', wr + 1) : -1;
    if (h >= 0 && at('warn', h + 1) >= 0) out.cautionary++; if (wr >= 0) out.villain++; if (d >= 0) out.full++;
    out.longest = Math.max(out.longest, t.lines.length); for (const l of t.lines) if (l.fb?.cause) out.causes[l.fb.cause] = (out.causes[l.fb.cause] ?? 0) + 1;
  }
  return out;
}
