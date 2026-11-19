// How a people name new things. A word for a thing is either derived (copied from the nearest word held and changed,
// word-lineage.ts) or said as a compound of two words already held. Which way is used for a kind of thing (a living
// thing, a feature of the ground, a tool, a part of the body, and later a person or a place) depends on how the words
// made each way have fared in that kind: the share of attempts to use them that were understood. Nothing says which
// way is better; a way that works spreads, and the kinds can settle differently. Draws come from their own stream.
import { hash, rng } from './library';
import type { NativeCivilization } from './native-civilization';
import { coinWord, type LexiconContext } from './word-lineage';

export const flags = { compound: true, persons: true };
/** on: a new thing may be said with its nearest relative's word, and the word splits once it is used enough to confuse (P: the chance a thing is named that way; SPLIT: the chance per step, rising with use). */
export const EXTEND = { on: false, P: 0.3, SPLIT: 0.004 };
export const FLOOR = 0.1, CEIL = 0.9, PRIOR_N = 4, PRIOR_COMPOUND = 0.25, PRIOR_DERIVE = 0.5, TRIAL = 0.8;
/** A kind of thing: a living thing, ground, tool, body part; a person (whose name is `name:<person id>`) or a place (`name:<site id>`). */
export const categoryOf = (referent: string) => referent.startsWith('name:') ? (referent.startsWith('name:site') ? 'place' : 'person') : referent.split(':')[0]!;

export interface Fare { n: number; ok: number; words: number }
export function fareOf(w: NativeCivilization, cat: string): { compound: Fare; derive: Fare } {
  const use = new Map<string, { n: number; ok: number }>(); for (const g of w.practices) { const u = use.get(g.referent) ?? { n: 0, ok: 0 }; u.n += g.usages.length; u.ok += g.successes; use.set(g.referent, u); }
  const out = { compound: { n: 0, ok: 0, words: 0 }, derive: { n: 0, ok: 0, words: 0 } };
  for (const l of w.descent.lexicon) { if (categoryOf(l.referent) !== cat) continue; const f = l.how === 'compound' ? out.compound : out.derive, u = use.get(l.referent); f.words++; if (u) { f.n += u.n; f.ok += u.ok; } }
  return out;
}
/** Which way this thing is named. */
export function howNamed(w: NativeCivilization, referent: string): 'derive' | 'compound' | 'extend' {
  if (EXTEND.on && !referent.startsWith('name:') && rng(hash(`${w.descent.seed}:extend:${referent}`))() < EXTEND.P) return 'extend';
  if (!flags.compound) return 'derive';
  const f = fareOf(w, categoryOf(referent)), c = (f.compound.ok + PRIOR_COMPOUND * PRIOR_N) / (f.compound.n + PRIOR_N), d = (f.derive.ok + PRIOR_DERIVE * PRIOR_N) / (f.derive.n + PRIOR_N);
  const p = Math.min(CEIL, Math.max(FLOOR, (c / (c + d)) * TRIAL)); return rng(hash(`${w.descent.seed}:naming:${referent}`))() < p ? 'compound' : 'derive';
}
export interface NamingReport { byKind: Record<string, { words: number; compound: number; share: number; compoundUnderstood: number | null; deriveUnderstood: number | null }> }
export function namingReport(w: NativeCivilization): NamingReport {
  const cats = [...new Set(w.descent.lexicon.map(l => categoryOf(l.referent)))], out: NamingReport['byKind'] = {};
  for (const c of cats) { const f = fareOf(w, c), words = f.compound.words + f.derive.words; out[c] = { words, compound: f.compound.words, share: +(f.compound.words / Math.max(1, words)).toFixed(3), compoundUnderstood: f.compound.n ? +(f.compound.ok / f.compound.n).toFixed(3) : null, deriveUnderstood: f.derive.n ? +(f.derive.ok / f.derive.n).toFixed(3) : null }; }
  return { byKind: out };
}

/** Words said for two things split once the people have used them enough to be confused: the word gets a form of its own, and whoever learned the shared one keeps it until shown the new. */
export function stepSplits(w: NativeCivilization, tick: number) {
  if (!EXTEND.on) return; const d = w.descent; if (!d.body || !d.signals) return;
  const uses = new Map<string, number>(); for (const g of w.practices) uses.set(g.referent, (uses.get(g.referent) ?? 0) + g.usages.length);
  for (const l of d.lexicon) {
    if (l.how !== 'extension') continue; const u = (uses.get(l.referent) ?? 0) + (uses.get(l.of?.[0] ?? '') ?? 0);
    if (rng(hash(`${d.seed}:split:${l.referent}:${tick}`))() >= Math.min(0.5, EXTEND.SPLIT * (1 + u))) continue;
    const ctx: LexiconContext = { worldSeed: d.seed, body: d.body, channels: d.body.channels, dense: d.pav.fluidDensity !== 'thin-gaseous', base: d.signals.best };
    const fresh = coinWord(ctx, { id: l.referent, features: l.features, frequency: 0.3 }, d.lexicon.filter(x => x !== l), 8, 'derive'), was = l.form.units;
    Object.assign(l, { form: fresh.form, parent: fresh.parent, trace: fresh.trace.filter(x => x.kept), fitness: fresh.fitness, homophone: fresh.homophone, why: `split from "${l.of?.[0] ?? ''}", which it was said with until it was used enough to be confused with it`, splitFrom: [...was] }); delete l.how;
    w.records.push({ id: `split:${l.referent}`, parents: [l.referent, ...(l.of ?? [])], step: tick, domain: 'usage', process: 'a word divided', parts: ['template', 'tether'], values: { uses: u }, reason: `"${l.referent}" had been said with the word for "${l.of?.[0] ?? ''}"; used enough to be confused, it was given a form of its own. Whoever learned the shared form keeps it until shown the new.` });
  }
}
