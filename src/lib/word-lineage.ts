// A word for a new thing is not drawn from a list: it is COINED as a lineage (lineage.ts). It begins as
// a copy of the form of the most related thing the people already have a word for -- or, if nothing is
// related, the people's own first call -- and divides: each daughter changes one unit (respelled,
// lengthened, shortened, or a unit taken in from what the body can make), and survives only if it does
// its job better. Every step is recorded, kept or dropped.
//
// Pressures (this engine's own posits, labelled; the literature is the stated source of the idea):
//  - contrast: two things must not share a form. A homophone is a failed word (score 0), and a form
//    nearer to another word is worth less (adaptive dispersion, Lindblom 1986);
//  - economy: the more often a thing is named, the shorter its form pays to be (Zipf 1949; Martinet 1955),
//    and costly units and inventory growth are paid for;
//  - carry: a form must reach a listener in this world and body (the same carry scores as phoneme-lineage.ts);
//  - kinship of meaning: things related by features the world gave them (their regime, tool, species,
//    place) keep related forms: the nearer the relation, the fewer the changes from the parent. The
//    relation is Jaccard overlap of the referents' own features. This is a posit of this engine's, in
//    the spirit of derivation and compounding, not a claim from the cited work.
// The sources are named from memory and not yet checked against the texts.
//
// Pure, read-time, deterministic, nothing saved. A word starts in its parent's channel and may move to another that carries (a saturated channel forces it).
import { evolveLineage, type Fitness, type Division } from './lineage';
import { carryOf, costOf, featuresOf, formDist, type Form, type Repertoire } from './phoneme-lineage';
import type { SapientBody } from './sapient-body';
import { channelUnits, type Channel } from './signal-channels';

export interface Referent {
  id: string;
  /** What the world gave this thing (regime, tool, species, place...). Relatedness is overlap of these. */
  features: string[];
  /** 0..1: how often it is named. Common things get short words. */
  frequency: number;
}
export interface Lexeme { referent: string; features: string[]; form: Form; /** Id of the word this one began as a copy of. */ parent: string; trace: Division[]; fitness: Fitness; why: string;
  /** True only if every form the descent reached was already another word's (the inventory is too small to tell this many things apart). */ homophone: boolean;
  /** How it was coined when not by a lineage of changes: as a compound of two words held (`of`: head, then modifier). */ how?: 'compound' | 'extension'; of?: string[]; /** Set when an extended word was later split: the form both things were called by before. */ splitFrom?: string[] }
export interface LexiconContext { worldSeed: string | number; body: SapientBody; /** The channels that carry for this body in this world (PositedBody.channels). */ channels: Channel[]; dense: boolean; /** The people's base repertoire (phonemeLineage().best). */ base: Repertoire }

const jaccard = (a: string[], b: string[]) => { const A = new Set(a), B = new Set(b); const i = [...A].filter(x => B.has(x)).length; const u = new Set([...A, ...B]).size; return u ? i / u : 0; };
const MAX_UNITS = 4, NEW_UNIT = 0.02;

/** Coin one word. `existing` is the language so far; a word depends on it, which is the point. */
export function coinWord(ctx: LexiconContext, ref: Referent, existing: Lexeme[], generations = 40, how: 'derive' | 'compound' | 'extend' = 'derive'): Lexeme {
  const { body, dense, base, channels } = ctx;
  // Candidate parents: the language so far, then the base needs' own forms (call, warn, feed, kin...).
  const baseParents = Object.entries(base.forms).map(([id, form]) => ({ id: `need:${id}`, form, features: [`need:${id}`] }));
  const kin = [...existing.map(e => ({ id: e.referent, form: e.form, features: e.features })), ...baseParents]
    .map(p => ({ ...p, rel: jaccard(ref.features, p.features) })).sort((a, b) => b.rel - a.rel || (a.id < b.id ? -1 : 1));
  const parent = kin[0] && kin[0].rel > 0 ? kin[0] : { id: 'need:call', form: base.forms['call'] ?? Object.values(base.forms)[0]!, features: [], rel: 0 };
  if (how === 'extend' && kin[0] && kin[0].rel >= 0.4 && !kin[0].id.startsWith('need:')) {
    // Said with the word of its nearest relative: the same form for both until the people have reason to tell them apart (native-naming.ts stepSplits).
    const head = kin[0], f: Form = { channel: head.form.channel, units: [...head.form.units] }, feats = f.units.map(u => featuresOf(body, f.channel, u)), carry = feats.reduce((a, b) => a + carryOf(f.channel, b, dense), 0) / feats.length, cost = feats.reduce((a, b) => a + costOf(b), 0) / feats.length;
    return { referent: ref.id, features: ref.features, homophone: false, form: f, parent: head.id, trace: [], fitness: { score: carry, parts: { contrast: 0, economy: 1, carry, near: 1, cost, fresh: 0 } }, how: 'extension', of: [head.id], why: `said with the word for "${head.id}", the nearest thing named (features shared: ${(head.rel * 100).toFixed(0)}%)` };
  }
  if (how === 'compound') {
    // Said as a compound: the nearest word held, and then the next nearest in the same channel, run together (head first, as many units as the form allows).
    const head = kin[0], mod = kin.slice(1).find(k => k.rel > 0 && k.form.channel === head?.form.channel && !k.id.startsWith('need:'));
    if (head && head.rel > 0 && !head.id.startsWith('need:') && mod) {
      const units = [...head.form.units.slice(0, 2), ...mod.form.units.slice(0, MAX_UNITS - Math.min(2, head.form.units.length))], f: Form = { channel: head.form.channel, units };
      if (!existing.some(e => e.form.channel === f.channel && e.form.units.join('|') === f.units.join('|'))) {
        const feats = f.units.map(u => featuresOf(body, f.channel, u)), carry = feats.reduce((a, b) => a + carryOf(f.channel, b, dense), 0) / feats.length, cost = feats.reduce((a, b) => a + costOf(b), 0) / feats.length;
        return { referent: ref.id, features: ref.features, homophone: false, form: f, parent: head.id, trace: [], fitness: { score: carry, parts: { contrast: 1, economy: 0, carry, near: head.rel, cost, fresh: 0 } }, how: 'compound', of: [head.id, mod.id], why: `a compound of "${head.id}" and "${mod.id}"` };
      }
    }
  }
  const poolOf = (c: Channel) => channelUnits(body, c);
  const heldMemo = new Map<Channel, Set<string>>(); // the inputs do not change during one coinage
  const heldOf = (c: Channel): Set<string> => heldMemo.get(c) ?? heldMemo.set(c, new Set<string>([...base.inventory[c], ...existing.filter(e => e.form.channel === c).flatMap(e => e.form.units), ...(parent.form.channel === c ? parent.form.units : [])])).get(c)!;
  const others: Form[] = [...existing.map(e => e.form), ...baseParents.map(p => p.form)];
  const target = 1 + Math.round((1 - ref.frequency) * (MAX_UNITS - 1));
  const targetDist = 0.15 + (1 - parent.rel) * 0.6; // closer relation, fewer changes from the parent

  const fitness = (f: Form): Fitness => {
    const dOthers = others.length ? Math.min(...others.map(o => formDist(body, f, o))) : 1;
    const homophone = others.some(o => o.channel === f.channel && o.units.join('|') === f.units.join('|'));
    const contrast = homophone ? 0 : Math.min(1, dOthers / 0.5);
    const economy = Math.max(0, 1 - Math.abs(f.units.length - target) / MAX_UNITS);
    const feats = f.units.map(u => featuresOf(body, f.channel, u));
    const carry = feats.reduce((a, b) => a + carryOf(f.channel, b, dense), 0) / feats.length;
    const cost = feats.reduce((a, b) => a + costOf(b), 0) / feats.length;
    const fresh = f.units.filter(u => !heldOf(f.channel).has(u)).length;
    const dParent = formDist(body, f, parent.form);
    const near = Math.max(0, 1 - Math.abs(dParent - targetDist) / 0.6);
    const score = ((contrast + economy + carry + near) / 4) * (homophone ? 0.1 : 1) - 0.25 * cost * 0.25 - NEW_UNIT * fresh;
    return { score, parts: { contrast, economy, carry, near, cost, fresh } };
  };
  const vary = (f: Form, r: () => number) => {
    const copy: Form = { channel: f.channel, units: [...f.units] };
    const pickFrom = <T,>(xs: T[]) => xs[Math.floor(r() * xs.length)]!;
    const op = pickFrom(['respell', 'lengthen', 'shorten', 'take-in', 'move'] as const);
    const pool = poolOf(f.channel), held = heldOf(f.channel), heldHere = held.size ? [...held] : pool.slice(0, 1);
    if (!heldHere.length) return undefined;
    // The channel is saturated when every form of the longest length is taken: new words then have to
    // come from another channel that carries. Chosen by the lineage like any other change.
    if (op === 'move') { const to = pickFrom(channels.filter(c => c !== f.channel)); if (!to || !poolOf(to).length) return undefined; const u = pickFrom([...heldOf(to)].length ? [...heldOf(to)] : poolOf(to)); return { traits: { channel: to, units: [u] }, change: `moved from ${f.channel} to ${to}: ${u}` }; }
    if (op === 'respell') { const i = Math.floor(r() * copy.units.length), u = pickFrom(heldHere); if (u === copy.units[i]) return undefined; const was = copy.units[i]; copy.units[i] = u; return { traits: copy, change: `${was} became ${u}` }; }
    if (op === 'lengthen') { if (copy.units.length >= MAX_UNITS) return undefined; const u = pickFrom(heldHere); copy.units.push(u); return { traits: copy, change: `lengthened by ${u}` }; }
    if (op === 'shorten') { if (copy.units.length <= 1) return undefined; const i = Math.floor(r() * copy.units.length); const gone = copy.units.splice(i, 1)[0]; return { traits: copy, change: `lost ${gone}` }; }
    const fresh = pool.filter(u => !held.has(u)); if (!fresh.length) return undefined;
    const u = pickFrom(fresh), i = Math.floor(r() * copy.units.length), was = copy.units[i]; copy.units[i] = u; return { traits: copy, change: `${was} became ${u}, a unit this people had not yet used` };
  };
  const lineage = evolveLineage<Form>({ seed: `${ctx.worldSeed}:word:${ref.id}`, root: { channel: parent.form.channel, units: [...parent.form.units] }, vary, fitness, generations, width: 4, daughters: 3 });
  // The root is the parent itself, a homophone by construction; a coined word must DIFFER, so the best
  // survivor that is not a copy of any existing form is the word. If none is, the descent failed and says so.
  const isCopy = (n: { traits: Form }) => others.some(o => o.channel === n.traits.channel && o.units.join('|') === n.traits.units.join('|'));
  const distinct = lineage.survivors.find(n => !isCopy(n)) ?? [...lineage.nodes].sort((a, b) => b.fitness.score - a.fitness.score).find(n => !isCopy(n));
  const best = distinct ?? lineage.survivors[0]!;
  const trace = lineage.trace;
  return { referent: ref.id, features: ref.features, homophone: !distinct, form: best.traits, parent: parent.id, trace, fitness: best.fitness,
    why: parent.rel > 0 ? `began as a copy of "${parent.id}" (features shared: ${(jaccard(ref.features, parent.features) * 100).toFixed(0)}%)` : 'related to nothing yet named: began as the people\'s own first call' };
}
