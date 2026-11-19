// How a person holds what has mattered to her: not as a list of named things but as a few FUZZY SYMBOLS joined by one of a small set of RELATIONS, each with a valence. A symbol is a thing she has met (a food, a trouble, a place, a person) seen through a handful of bodily qualities (warm or cold, sharp, heavy, running, hollow, bright, bitter, quick), so one symbol can stand for many things and takes its sense from what it is joined to.
// Nothing here is stored: concepts are read off her record at the time (her concerns, deeds, fears), like the settlement pulls. Which qualities exist depends on the body (a people without eyes have no bright or dim), and what a thing's qualities are is each world's own arbitrary embodiment (hashed from the world), so two worlds name the same hunger differently.
// The relations are the engine's own record types, not a list of logical operators: a trouble leads to a hurt (cause), kin are bound (kin), a store is given (give), a grudge strikes at (oppose), a craft turns one thing into another (make), a house holds its people (hold).
// Stage one: symbols, relations, valence, read-time concepts and how they are said. Chunking a repeated chain into a new symbol, and mapping a structure across domains, come after this.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { hash } from './library';
import { concernsOf } from './native-basins';
import { worthOf } from './native-ledger';
import { bodyPlanOf } from './native-bodyplan';
import { express } from './native-temperament';

export const CONCEPTS = { on: false };
export const AXES = ['heat', 'edge', 'weight', 'wet', 'hollow', 'light', 'bitter', 'motion'] as const;
export type Axis = typeof AXES[number];
const POLES: Record<Axis, [string, string]> = { heat: ['cold', 'warm'], edge: ['blunt', 'sharp'], weight: ['slight', 'heavy'], wet: ['dry', 'running'], hollow: ['full', 'hollow'], light: ['dim', 'bright'], bitter: ['sweet', 'bitter'], motion: ['still', 'quick'] };
export type Rel = 'cause' | 'kin' | 'give' | 'oppose' | 'make' | 'hold';
export const REL_WORDS: Record<Rel, string> = { cause: 'leads to', kin: 'is bound to', give: 'feeds', oppose: 'strikes at', make: 'turns into', hold: 'holds' };
export interface Symbol { ref: string; q: number[] }
export interface Concept { a: string; r: Rel; b: string; v: number; w: number; gloss: string }
const u = (...k: (string | number)[]) => (hash(k.join(':')) % 100000) / 100000;
const PRIOR: Record<string, Partial<Record<Axis, number>>> = { 'trouble:bitter': { bitter: 0.9, heat: -0.2 }, 'trouble:stringy': { weight: 0.6, motion: -0.5, edge: -0.3 }, 'trouble:spoils': { bitter: 0.5, wet: 0.7, heat: 0.4 }, 'trouble:hunted': { edge: 0.8, motion: 0.8, light: -0.4 }, self: { heat: 0.6, weight: 0.1 }, hurt: { hollow: 0.8, heat: -0.5 } };
/** How many of the eight qualities this body can sense at all (a lightless people have no bright or dim). */
function sensed(w: NativeCivilization, p: NativePerson): boolean[] { const plan = p.ancestorId ? bodyPlanOf(w, p.ancestorId) : undefined; const eyes = plan ? plan.eyes ?? (plan as any).eye ?? 1 : 1; return AXES.map(a => a !== 'light' || eyes > 0); }
/** A thing seen through the world's own qualities: a small prior for what the body knows (bitter is bitter), the rest a world's arbitrary embodiment. */
export function symbolOf(w: NativeCivilization, p: NativePerson, ref: string): Symbol {
  const pri = PRIOR[ref] ?? PRIOR[ref.split(':').slice(0, 2).join(':')] ?? {}, can = sensed(w, p), s = w.descent.seed;
  const known = Object.keys(pri).length > 0; // what the body already knows of a thing pins its qualities; the rest of a thing's feel is the world's own embodiment, weaker where a prior holds
  const base = AXES.map((a, i) => !can[i] ? 0 : pri[a] ?? (known ? 0.3 : 1) * (2 * u(s, 'q', ref, a) - 1));
  // each person's own bent: the same thing feels a little different to each, more so to the less exact
  const fuzz = 0.5 * (0.75 - 0.5 * express(w, p, 'flexibility'));
  return { ref, q: base.map((x, i) => !can[i] ? 0 : +Math.max(-1, Math.min(1, x + fuzz * (u(p.id, 'bent', ref, AXES[i]!) - 0.5))).toFixed(2)) };
}
/** Two qualities that mark a symbol most, as the words a person would use ("the cold still thing"). */
export function nameOf(sym: Symbol): string {
  const top = sym.q.map((x, i) => ({ i, x })).sort((a, b) => Math.abs(b.x) - Math.abs(a.x) || a.i - b.i).slice(0, 2).filter(t => Math.abs(t.x) > 0.15);
  return `the ${top.map(t => POLES[AXES[t.i]!][t.x > 0 ? 1 : 0]).join(' ') || 'plain'} thing`;
}
/** Likeness of two symbols by their qualities, -1..1 (cosine). Fuzziness: a person who is more flexible lets looser likenesses stand. */
export function likeness(a: Symbol, b: Symbol): number { let d = 0, na = 0, nb = 0; for (let i = 0; i < a.q.length; i++) { d += a.q[i]! * b.q[i]!; na += a.q[i]! ** 2; nb += b.q[i]! ** 2; } return na && nb ? d / Math.sqrt(na * nb) : 0; }
const siteName = (w: NativeCivilization, id: string) => w.sites.find(s => s.id === id)?.name ?? 'that place';
/** What her days have joined, as concepts: each from something in her own record. Strongest first, at most six. */
export function conceptsOf(w: NativeCivilization, p: NativePerson): Concept[] {
  const out: Concept[] = [];
  for (const c of concernsOf(w, p)) {
    if (c.kind === 'food') out.push({ a: c.ref, r: 'give', b: 'self', v: Math.min(1, worthOf(p, c.ref) / 3), w: c.weight, gloss: 'what has fed me' });
    else if (c.kind === 'trouble') out.push({ a: `trouble:${c.ref}`, r: 'oppose', b: 'self', v: -Math.min(1, c.weight / 2), w: c.weight, gloss: 'the trouble I keep meeting in food' });
    else if (c.kind === 'place') out.push({ a: `place:${c.ref}`, r: 'cause', b: 'hurt', v: -Math.min(1, c.weight / 2), w: c.weight, gloss: `${siteName(w, c.ref)}, where I was hurt` });
    else if (c.kind === 'person') out.push({ a: 'self', r: 'kin', b: `person:${c.ref}`, v: Math.min(1, c.weight), w: c.weight, gloss: `${w.people.find(x => x.id === c.ref)?.name ?? 'one I hold close'}, whom I am warm toward` });
    else if (c.kind === 'grudge') out.push({ a: `person:${c.ref}`, r: 'oppose', b: 'self', v: -Math.min(1, c.weight), w: c.weight, gloss: `${w.people.find(x => x.id === c.ref)?.name ?? 'one who wronged me'}, who wronged me` });
    else if (c.kind === 'kin') out.push({ a: 'self', r: 'hold', b: `person:${c.ref}`, v: 0.7, w: c.weight, gloss: 'my young' });
  }
  for (const f of w.fixations ?? []) if (f.holders[p.id] !== undefined && f.kind === 'fear') out.push({ a: `place:${f.siteId}`, r: 'cause', b: 'hurt', v: -Math.min(1, f.strength), w: f.strength * 2, gloss: `${siteName(w, f.siteId)}, where ${f.origin}` });
  return out.sort((x, y) => y.w - x.w).slice(0, 6);
}
/** How she would say it, in the idiom of her own qualities: the symbols named by what they feel like, joined by the relation. */
export function sayConcept(w: NativeCivilization, p: NativePerson, c: Concept): string {
  const a = symbolOf(w, p, c.a), b = symbolOf(w, p, c.b), tone = c.v > 0.5 ? 'gladly ' : c.v < -0.5 ? 'without mercy ' : '';
  return `${nameOf(a)} ${tone}${REL_WORDS[c.r]} ${nameOf(b)}`;
}
/** Her own sense of how loose a likeness may be before she will not accept it (used when concepts are blended). */
export const fuzzinessOf = (w: NativeCivilization, p: NativePerson) => 0.75 - 0.5 * express(w, p, 'flexibility');
