// How a person holds what has mattered to her: not as a list of named things but as a few FUZZY SYMBOLS joined by one of a small set of RELATIONS, each with a valence. A symbol is a thing she has met (a food, a trouble, a place, a person) seen through a handful of bodily qualities (warm or cold, sharp, heavy, running, hollow, bright, bitter, quick), so one symbol can stand for many things and takes its sense from what it is joined to.
// Nothing here is stored: concepts are read off her record at the time (her concerns, deeds, fears), like the settlement pulls. Which qualities exist depends on the body (a people without eyes have no bright or dim), and what a thing's qualities are is each world's own arbitrary embodiment (hashed from the world), so two worlds name the same hunger differently.
// The relations are the engine's own record types, not a list of logical operators: a trouble leads to a hurt (cause), kin are bound (kin), a store is given (give), a grudge strikes at (oppose), a craft turns one thing into another (make), a house holds its people (hold).
// Stage one: symbols, relations, valence, read-time concepts and how they are said. Chunking a repeated chain into a new symbol, and mapping a structure across domains, come after this.
import { homeOf } from './native-shelter';
import type { NativeCivilization, NativePerson } from './native-civilization';
import { hash } from './library';
import { concernsOf } from './native-basins';
import { worthOf } from './native-ledger';
import { bodyPlanOf } from './native-bodyplan';
import { express } from './native-temperament';
import { carryingOf } from './signal-channels';

export const CONCEPTS = { on: true, CHUNK_AT: 3.0 };
export const IMPRINT = { EVERY: 60, MAX: 8, KEEP: 0.3, HELD: 0.75 };
export const AXES = ['heat', 'edge', 'weight', 'wet', 'hollow', 'light', 'bitter', 'motion', 'bound'] as const;
export type Axis = typeof AXES[number];
export const POLES: Record<Axis, [string, string]> = { heat: ['cold', 'warm'], edge: ['blunt', 'sharp'], weight: ['slight', 'heavy'], wet: ['dry', 'running'], hollow: ['full', 'hollow'], light: ['dim', 'bright'], bitter: ['sweet', 'bitter'], motion: ['still', 'quick'], bound: ['porous', 'sealed'] };
export type Rel = 'cause' | 'kin' | 'give' | 'oppose' | 'make' | 'hold' | 'taint' | 'contain';
export const REL_WORDS: Record<Rel, string> = { cause: 'leads to', kin: 'is bound to', give: 'feeds', oppose: 'strikes at', taint: 'seeps into', contain: 'shelters', make: 'turns into', hold: 'holds' };
export interface Symbol { ref: string; q: number[] }
/** level 0: a chain said in full; 1: a chain that has hardened into one symbol (chunk); 2: two chunks that bear on each other, fused into a further symbol. */
export interface Concept { a: string; r: Rel; b: string; v: number; w: number; gloss: string; level?: 0 | 1 | 2; name?: string }
const u = (...k: (string | number)[]) => (hash(k.join(':')) % 100000) / 100000;
const PRIOR: Record<string, Partial<Record<Axis, number>>> = { 'trouble:bitter': { bitter: 0.9, heat: -0.2 }, 'trouble:stringy': { weight: 0.6, motion: -0.5, edge: -0.3 }, 'trouble:spoils': { bitter: 0.5, wet: 0.7, heat: 0.4 }, 'trouble:hunted': { edge: 0.8, motion: 0.8, light: -0.4 }, self: { heat: 0.6, weight: 0.1, bound: 0.6 }, hurt: { hollow: 0.8, heat: -0.5 }, 'deed:befoul': { wet: 0.6, bitter: 0.7, bound: -0.6 }, 'deed:poison': { bitter: 0.8, hollow: 0.4, bound: -0.4 }, 'deed:infect': { heat: 0.6, motion: 0.5, bound: -0.5 } };
/** What she feels now colours how a thing feels: hunger hollows, a held-back wish to pay back sharpens, a good mood warms and a bad one sours, guilt weighs. */
export function tintNow(p: NativePerson): number[] {
  const hungry = 1 - (p.store ?? 0) / ((p.store ?? 0) + 2), mood = p.mood ?? 0, t: Partial<Record<Axis, number>> = { hollow: 0.35 * hungry, edge: 0.4 * (p.pent?.revenge ?? 0), heat: 0.3 * mood, bitter: 0.3 * Math.max(0, -mood), weight: 0.4 * (p.guilt ?? 0) };
  return AXES.map(a => t[a] ?? 0);
}
/** For one thing: mostly what she felt when it first took hold of her (kept), a little of what she feels now. A thing that never took hold is felt as she feels today. */
export function tintFor(p: NativePerson, ref: string): number[] {
  const now = tintNow(p), kept = p.felt?.[ref]; return kept ? now.map((x, i) => IMPRINT.HELD * ((kept.q[i] ?? 0) / 100) + (1 - IMPRINT.HELD) * x) : now;
}
/** The first time a concern takes hold, her state is kept with it; each later time it is met a little of the new state is mixed in. Called on a slow cycle. */
export function imprint(w: NativeCivilization, p: NativePerson, ref: string) {
  const now = tintNow(p).map(x => Math.round(x * 100)); if (!now.some(x => Math.abs(x) >= 10) && !p.felt?.[ref]) return;
  const old = p.felt?.[ref], next = old ? { n: old.n + 1, t: old.t, q: now.map((n, i) => Math.round((old.q[i] ?? 0) * (1 - IMPRINT.KEEP) + n * IMPRINT.KEEP)) } : { n: 1, t: w.ticks, q: now };
  const all = { ...(p.felt ?? {}), [ref]: next }, keys = Object.keys(all); if (keys.length > IMPRINT.MAX) { const drop = keys.filter(k => k !== ref).sort((a, b) => all[a]!.n - all[b]!.n || all[a]!.t - all[b]!.t)[0]; if (drop) delete all[drop]; }
  p.felt = all;
}
export function stepImprints(w: NativeCivilization, tick: number) {
  if (!CONCEPTS.on || tick % IMPRINT.EVERY !== 0) return;
  for (const p of w.people) {
    if (p.diedAt !== undefined) continue;
    for (const c of concernsOf(w, p).slice(0, 3)) imprint(w, p, c.kind === 'food' ? c.ref : c.kind === 'trouble' ? `trouble:${c.ref}` : c.kind === 'place' ? `place:${c.ref}` : `person:${c.ref}`);
  }
  for (const d of w.mores?.deeds ?? []) if (tick - d.tick <= IMPRINT.EVERY && tick >= d.tick) for (const id of [d.actor, ...d.victims]) { const p = w.people.find(x => x.id === id); if (p && p.diedAt === undefined) imprint(w, p, `deed:${d.kind}`); }
}

/** How many of the eight qualities this body can sense at all (a lightless people have no bright or dim). */
/** How sharply each quality is felt, from the body this lineage grew. Every body here has eyes, a mouth and reach (the founders' senses all run at full), so what differs between worlds is how much of each: more eyes and a dark-seeing eye sharpen light; fingers and arms sharpen edge and sealed-or-porous; a beak tastes less than teeth; limbs sharpen motion. The sharper a quality, the more it marks a thing, so a world with many fingers calls things "sharp" and "sealed" where one with few calls them "quick" and "bitter". */
export function acuityOf(w: NativeCivilization, p: NativePerson): number[] {
  const plan = p.ancestorId ? bodyPlanOf(w, p.ancestorId) : undefined; if (!plan) return AXES.map(() => 1);
  const c = (x: number) => Math.max(0.5, Math.min(1.5, x)), touch = plan.fingers + plan.arms;
  const g: Record<Axis, number> = { heat: c(0.6 + 0.4 * plan.sensing), edge: c(0.5 + 0.08 * touch), weight: c(0.7 + 0.1 * plan.trunk + 0.05 * plan.limbs), wet: c(0.6 + 0.4 * plan.sensing), hollow: 1, light: c(0.5 + 0.2 * plan.eyes + (plan.darkSight ? 0.2 : 0)), bitter: plan.mouth === 'none' ? 0.5 : plan.mouth === 'beak' ? 0.75 : 1.15, motion: c(0.5 + 0.12 * plan.limbs), bound: c(0.5 + 0.08 * touch) };
  return AXES.map(a => g[a]);
}
/** Which qualities a body can feel at all, from the body this lineage grew (native-bodyplan): a thing is felt along an axis only if some sense of hers reaches it. Eyes give light; a mouth gives bitter; limbs and arms give touch (edge, sealed or porous) and motion; any sensing at all gives heat and wet; hunger and weight are felt by every body. A body can never have fewer than four, so a world is never mute. */
export function sensedAxes(w: NativeCivilization, p: NativePerson): boolean[] {
  const plan = p.ancestorId ? bodyPlanOf(w, p.ancestorId) : undefined;
  const light = carryingOf(w.descent.pav).sight;
  if (!plan) return AXES.map(a => a !== 'light' || light);
  const touch = plan.arms + plan.limbs > 0 || plan.fingers > 0, sees = (plan.eyes > 0 && light) || plan.darkSight, tastes = plan.mouth !== 'none';
  const has: Record<Axis, boolean> = { heat: plan.sensing >= 0.2, edge: touch || tastes, weight: true, wet: plan.sensing >= 0.3 || tastes, hollow: true, light: sees, bitter: tastes, motion: sees || plan.mobility >= 0.2 || plan.limbs > 0, bound: touch };
  const out = AXES.map(a => has[a]); if (out.filter(Boolean).length < 4) for (const a of ['heat', 'wet', 'motion', 'edge'] as Axis[]) out[AXES.indexOf(a)] = true; return out;
}
/** A thing seen through the world's own qualities: a small prior for what the body knows (bitter is bitter), the rest a world's arbitrary embodiment. */
export function symbolOf(w: NativeCivilization, p: NativePerson, ref: string): Symbol {
  const pri = PRIOR[ref] ?? PRIOR[ref.split(':').slice(0, 2).join(':')] ?? {}, can = sensedAxes(w, p), s = w.descent.seed;
  const known = Object.keys(pri).length > 0; // what the body already knows of a thing pins its qualities; the rest of a thing's feel is the world's own embodiment, weaker where a prior holds
  const acute = acuityOf(w, p), base = AXES.map((a, i) => !can[i] ? 0 : (pri[a] ?? (known ? 0.3 : 1) * (2 * u(s, 'q', ref, a) - 1)) * acute[i]!);
  // each person's own bent: the same thing feels a little different to each, more so to the less exact
  const fuzz = 0.5 * (0.75 - 0.5 * express(w, p, 'flexibility'));
  const tint = tintFor(p, ref);
  return { ref, q: base.map((x, i) => !can[i] ? 0 : +Math.max(-1, Math.min(1, x + (tint[i] ?? 0) + fuzz * (u(p.id, 'bent', ref, AXES[i]!) - 0.5))).toFixed(2)) };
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
const ccache = new WeakMap<object, { t: number; n: number; m: Map<string, Concept[]> }>();
export function conceptsOf(w: NativeCivilization, p: NativePerson): Concept[] {
  let c = ccache.get(w); if (!c || c.t !== w.ticks || c.n !== w.people.length) { c = { t: w.ticks, n: w.people.length, m: new Map() }; ccache.set(w, c); }
  const hit = c.m.get(p.id); if (hit) return hit; const r = conceptsUncached(w, p); c.m.set(p.id, r); return r;
}
function conceptsUncached(w: NativeCivilization, p: NativePerson): Concept[] {
  const out: Concept[] = [];
  for (const c of concernsOf(w, p)) {
    if (c.kind === 'food') out.push({ a: c.ref, r: 'give', b: 'self', v: Math.min(1, worthOf(p, c.ref) / 3), w: c.weight, gloss: 'what has fed me' });
    else if (c.kind === 'trouble') out.push({ a: `trouble:${c.ref}`, r: 'oppose', b: 'self', v: -Math.min(1, c.weight / 2), w: c.weight, gloss: 'the trouble I keep meeting in food' });
    else if (c.kind === 'place') out.push({ a: `place:${c.ref}`, r: 'cause', b: 'hurt', v: -Math.min(1, c.weight / 2), w: c.weight, gloss: `${siteName(w, c.ref)}, where I was hurt` });
    else if (c.kind === 'person') out.push({ a: 'self', r: 'kin', b: `person:${c.ref}`, v: Math.min(1, c.weight), w: c.weight, gloss: `${w.people.find(x => x.id === c.ref)?.name ?? 'one I hold close'}, whom I am warm toward` });
    else if (c.kind === 'grudge') out.push({ a: `person:${c.ref}`, r: 'oppose', b: 'self', v: -Math.min(1, c.weight), w: c.weight, gloss: `${w.people.find(x => x.id === c.ref)?.name ?? 'one who wronged me'}, who wronged me` });
    else if (c.kind === 'kin') out.push({ a: 'self', r: 'hold', b: `person:${c.ref}`, v: 0.7, w: c.weight, gloss: 'my young' });
  }
  // What seeps and what shelters (Douglas: pollution is matter out of place; a shelter is what keeps the inside in). A deed that fouled, poisoned or infected, met as its victim or as its doer, and the shelter she sleeps in, and what she has put by.
  const POLLUTES = ['befoul', 'poison', 'infect'], mine = (w.mores?.deeds ?? []).filter(d => POLLUTES.includes(d.kind) && (d.victims.includes(p.id) || d.actor === p.id)).sort((x, y) => y.tick - x.tick);
  for (const k of POLLUTES) { const ds = mine.filter(d => d.kind === k); if (!ds.length) continue; const d = ds[0]!, victim = d.victims.includes(p.id);
    out.push({ a: `deed:${k}`, r: 'taint', b: 'self', v: victim ? -0.8 : -0.5, w: victim ? 1.2 + 0.7 * ds.length : 0.6 + 1.5 * (p.guilt ?? 0), gloss: victim ? `what was done to me at ${siteName(w, d.siteId)}, and it has not left` : `what I did at ${siteName(w, d.siteId)}, and it will not wash off` }); }
  const shel = homeOf(w, p), wounded = Object.values(p.hurt ?? {}).some(x => x > 0.2); if (shel && shel.quality >= 0.6 && wounded) out.push({ a: `place:${p.siteId}`, r: 'contain', b: 'hurt', v: Math.min(1, shel.quality), w: 0.6 + shel.quality, gloss: `${siteName(w, p.siteId)}, the shelter that keeps the hurt out` }); // only one who has been hurt knows what a shelter is for
  const fed = out.find(o => o.r === 'give'); if (p.lessons?.spoils && (p.store ?? 0) > 1 && fed) out.push({ a: 'self', r: 'contain', b: fed.a, v: 0.5, w: 0.9, gloss: 'what I put by against the lean days' });
  for (const f of w.fixations ?? []) if (f.holders[p.id] !== undefined && f.kind === 'fear') out.push({ a: `place:${f.siteId}`, r: 'cause', b: 'hurt', v: -Math.min(1, f.strength), w: f.strength * 2, gloss: `${siteName(w, f.siteId)}, where ${f.origin}` });
  return harden(w, p, out.sort((x, y) => y.w - x.w).slice(0, 6));
}
const RELF: Record<Rel, Partial<Record<Axis, number>>> = { cause: { motion: 0.5 }, kin: { heat: 0.5 }, give: { hollow: -0.5, heat: 0.3 }, oppose: { edge: 0.6, heat: -0.2 }, make: { motion: 0.3, wet: 0.3 }, hold: { weight: 0.5, hollow: 0.3 }, taint: { bitter: 0.4, wet: 0.3, bound: -0.5 }, contain: { bound: 0.6, hollow: -0.2, heat: 0.2 } };
const NOUN: Record<Rel, string> = { cause: 'road', kin: 'tie', give: 'gift', oppose: 'blow', make: 'turning', hold: 'keeping', taint: 'seeping', contain: 'shelter' };
/** Two symbols and the relation between them taken as ONE: the qualities they share are sharpened, and the relation leaves its own mark. */
export function fuse(a: Symbol, b: Symbol, r: Rel): Symbol { return { ref: `chunk:${a.ref}.${r}.${b.ref}`, q: a.q.map((x, i) => Math.max(-1, Math.min(1, +((x + b.q[i]!) / 2 * 1.3 + (RELF[r][AXES[i]!] ?? 0)).toFixed(2)))) }; }
const nameFused = (sym: Symbol, noun: string) => nameOf(sym).replace(/ thing$/, ` ${noun}`);
/** Chains she has met often enough harden into a single symbol of her own; two hardened chains that bear on each other (a gift against a blow) fuse again. Each is one token in place of two or four. */
function harden(w: NativeCivilization, p: NativePerson, cs: Concept[]): Concept[] {
  const sym = (c: Concept) => fuse(symbolOf(w, p, c.a), symbolOf(w, p, c.b), c.r);
  const out: Concept[] = cs.map(c => c.w >= CONCEPTS.CHUNK_AT ? { ...c, level: 1 as const, name: nameFused(sym(c), NOUN[c.r]) } : { ...c, level: 0 as const });
  const hard = out.filter(c => c.level === 1);
  for (let i = 0; i < hard.length; i++) for (let j = i + 1; j < hard.length; j++) {
    const x = hard[i]!, y = hard[j]!; if (x.v * y.v >= 0) continue; // only a gift against a blow, a warmth against a wound
    const f = fuse(sym(x), sym(y), 'oppose'); out.push({ a: x.name!, r: 'oppose', b: y.name!, v: (x.v + y.v) / 2, w: Math.min(x.w, y.w), gloss: `${x.gloss}, set against ${y.gloss}`, level: 2, name: nameFused(f, 'weighing') }); return out.sort((m, n) => n.w - m.w).slice(0, 7);
  }
  return out;
}
/** How she would say it, in the idiom of her own qualities: the symbols named by what they feel like, joined by the relation. */
export function sayConcept(w: NativeCivilization, p: NativePerson, c: Concept): string {
  if (c.name) return c.name;
  const a = symbolOf(w, p, c.a), b = symbolOf(w, p, c.b), tone = c.v > 0.5 ? 'gladly ' : c.v < -0.5 ? 'without mercy ' : '';
  return `${nameOf(a)} ${tone}${REL_WORDS[c.r]} ${nameOf(b)}`;
}
/** Output-only metaphor, anchored to this exact held relation rather than an unrelated concept. */
export function conceptFeeling(w: NativeCivilization, p: NativePerson, refs: readonly string[]): string | undefined {
  const c = conceptsOf(w, p).find(x => x.level !== 2 && (refs.includes(x.a) || refs.includes(x.b)));
  if (!c) return;
  const ref = refs.includes(c.a) ? c.a : c.b;
  const noun = c.v < 0 ? 'hurt' : c.r === 'kin' || c.r === 'hold' ? 'tie' : 'gift';
  const feel = c.level === 1 ? sayConcept(w, p, c) : nameOf(symbolOf(w, p, ref)).replace(/ thing$/, ` ${noun}`);
  return `To me it is ${feel}.`;
}
/** What a concept is ABOUT, said plainly in her own words (a name, a place, a food), never the engine's label for it. */
export function referentOf(w: NativeCivilization, ref: string): string {
  const [k, id] = [ref.split(':')[0]!, ref.split(':').slice(1).join(':')];
  if (ref === 'self') return 'me'; if (ref === 'hurt') return 'harm';
  if (k === 'person') return w.people.find(x => x.id === id)?.name ?? 'one I no longer name';
  if (k === 'place') return siteName(w, id);
  if (k === 'trouble') return `what goes ${id} in the food`;
  if (k === 'life') return 'what I eat';
  return ref.replace(/^\w+:/, '');
}
/** A person's own hardened name for someone (a chunk built on a tie or a grudge with them), if her days have made one. */
export function epithetFor(w: NativeCivilization, p: NativePerson, personId: string): string | undefined {
  return conceptsOf(w, p).find(c => c.level === 1 && c.name && (c.a === `person:${personId}` || c.b === `person:${personId}`))?.name;
}
/** Her own sense of how loose a likeness may be before she will not accept it (used when concepts are blended). */
export const fuzzinessOf = (w: NativeCivilization, p: NativePerson) => 0.75 - 0.5 * express(w, p, 'flexibility');

// ---- Telling a deed through one's own symbols --------------------------------------------------------------------------------
const DEED_Q: Record<string, Partial<Record<Axis, number>>> = { befoul: { wet: 0.6, bitter: 0.7, bound: -0.6 }, poison: { bitter: 0.8, hollow: 0.4 }, infect: { heat: 0.6, motion: 0.5, wet: 0.3 }, take: { heat: 0.5, motion: 0.5 }, steal: { hollow: 0.7, edge: 0.3 }, injure: { edge: 0.8, weight: 0.5 } };
const DEED_REL: Record<string, Rel> = { befoul: 'cause', poison: 'oppose', infect: 'cause', take: 'oppose', steal: 'oppose', injure: 'oppose' };
/** How likely she is to put a deed in her own symbols and not the plain thing: more where her own chains have hardened, and more the more flexible her mind. */
export function figurativeOdds(w: NativeCivilization, p: NativePerson): number {
  const cs = conceptsOf(w, p), hard = cs.length ? cs.filter(c => c.level).length / cs.length : 0;
  return Math.min(0.85, 0.1 + 0.5 * hard + 0.3 * express(w, p, 'flexibility'));
}
/** A deed as ONE symbol of hers: what the deed feels like joined to whom it fell on, named as a blow, a road or a gift would be ("the sharp running blow"). */
export function deedSymbolName(w: NativeCivilization, p: NativePerson, kind: string, onMe: boolean): string | undefined {
  if (!DEED_Q[kind]) return undefined;
  const base = symbolOf(w, p, `deed:${kind}`), can = sensedAxes(w, p), tint = tintFor(p, `deed:${kind}`), q = AXES.map((a, i) => !can[i] ? 0 : Math.max(-1, Math.min(1, (DEED_Q[kind]![a] ?? base.q[i]! * 0.3) + (tint[i] ?? 0)))), r = DEED_REL[kind]!;
  return nameFused(fuse({ ref: `deed:${kind}`, q }, symbolOf(w, p, onMe ? 'self' : 'hurt'), r), NOUN[r]);
}
