// Saying what a thing is like, by mapping structure. She has two constellations in English words: her own account of the thing (what she
// noticed of it, as she would tell it, errors and all) and each idea she holds from her reading (native-reading.ts). Words are matched
// one-to-one by how near they stand in what she knows of English (the dictionary's own definitions, the way the books use words, the usage
// web: lexicon.ts `associations`), and the idea that her account maps onto best, over several words and not one, is what she reaches for:
// "it puts me in mind of your X; both go with A and B, though X goes with C, which this does not". The mapping is over what keeps company with
// what, not over the surface of one word, so it is the shape she is comparing. Deterministic; read-time.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { associations, lemma, meaningOf } from './lexicon';
import { heldIdeas, type Idea } from './native-reading';
import { lensOf } from './native-inner';

// Words too general to say what a thing is like (they sit beside everything).
const FUNCTION = new Set('fist knee waist knee-high high bigger dark red black amber bronze rust green yellow violet brown pale silver white ash ochre orange pink pallid clear blue grey gray weeks week taken only many much time times pass set take taken fill well whatever person people smell short long keep carry carried whatever height standing stand lives week year years about part kind sort thing things make made give gave hold held come came go went get got put let seem look find found know the and for are but not you all any can had her was one our out has his how its may who did get him she too use now way own see two said that this with from have they were been what when will your their there which would about could other these than then them some into only over such it is of to in a an as at by on or be so if no do my me we us up he'.split(' '));
const near = new Map<string, Map<string, number>>();
const nearOf = (w: string) => { let m = near.get(w); if (!m) { m = new Map(associations(w).slice(0, 14).map(a => [a.word, a.weight])); near.set(w, m); } return m; };
/** How near two English words stand, 0..1: the same word, one in the other's neighbourhood, or neighbourhoods that overlap. */
export function relatedness(a: string, b: string): number {
  if (a === b) return 1;
  const A = nearOf(a), B = nearOf(b), direct = Math.max(A.get(b) ?? 0, B.get(a) ?? 0) * 0.9;
  // Neighbourhoods that overlap count as weighted Jaccard, so two words that merely sit near many common words do not pass for kin.
  let inter = 0, uni = 0; for (const k of new Set([...A.keys(), ...B.keys()])) { const x = A.get(k) ?? 0, y = B.get(k) ?? 0; inter += Math.min(x, y); uni += Math.max(x, y); }
  return Math.min(0.95, Math.max(direct, uni ? 1.2 * inter / uni : 0));
}
/** The content words of what she said of a thing. */
export function wordsOfAccount(text: string): string[] {
  const out = new Set<string>();
  for (const t of text.toLowerCase().match(/[a-z]+/g) ?? []) { if (t.length < 3 || FUNCTION.has(t)) continue; const l = lemma(t), m = l && meaningOf(l); if (m && /^(n|a|v|p)/.test(m.pos) && !FUNCTION.has(m.word)) out.add(m.word); }
  return [...out];
}
export interface Mapping { idea: Idea; pairs: { mine: string; theirs: string; r: number }[]; theirsOnly: string[]; mineOnly: string[]; score: number }
/** Greedy one-to-one alignment of her words onto an idea's (its focal and members), strongest pairs first. */
export function align(mine: readonly string[], idea: Idea, floor = 0.45): Mapping {
  const theirs = [idea.focal, ...idea.members.map(m => m[0])], cand: { mine: string; theirs: string; r: number }[] = [];
  for (const a of mine) for (const b of theirs) { const r = relatedness(a, b); if (r >= floor) cand.push({ mine: a, theirs: b, r }); }
  cand.sort((x, y) => y.r - x.r || (x.mine + x.theirs < y.mine + y.theirs ? -1 : 1));
  const um = new Set<string>(), ut = new Set<string>(), pairs: Mapping['pairs'] = [];
  for (const c of cand) if (!um.has(c.mine) && !ut.has(c.theirs)) { um.add(c.mine); ut.add(c.theirs); pairs.push(c); }
  return { idea, pairs, theirsOnly: theirs.filter(t => !ut.has(t)), mineOnly: mine.filter(m => !um.has(m)), score: pairs.reduce((a, p) => a + p.r, 0) * Math.log(1 + pairs.length) };
}
/** The held idea her account maps onto best, if any maps onto it well enough: at least three pairs, two of them the very same word (the footing), the rest near. */
export function likeWhat(w: NativeCivilization, p: NativePerson, account: string): Mapping | undefined {
  const mine = wordsOfAccount(account); if (mine.length < 3) return undefined;
  const lens = lensOf(w, p), need = 2.2 - 0.5 * (lens.openness - 0.5) + 0.4 * (lens.skepticism - 0.2); // the open reach, the doubtful hold back
  const mineSet = new Set(mine);
  let best: Mapping | undefined; for (const idea of heldIdeas(w, p)) { if ([idea.focal, ...idea.members.map(x => x[0])].filter(x => mineSet.has(x)).length < 2) continue; const m = align(mine, idea); if (m.pairs.length >= 3 && m.pairs.filter(x => x.r === 1).length >= 2 && m.score >= need && (!best || m.score > best.score)) best = m; }
  return best;
}
