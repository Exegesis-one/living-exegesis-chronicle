// Frames (default off, `FRAMES.on`, needs RULES.on): the ways she has of looking at a trouble. A frame is a matrix over what she can tell apart in a material (dryness, strength, mass, insulation, float, flex): which of these she attends to, and how
// much. Under one frame two troubles look alike (both are answered by the strong and the massy); under another they do not. No frame is the true one and none is a definition: each is kept by what it has done for her, trouble by trouble.
//  - FAMILY RESEMBLANCE (Wittgenstein, Investigations §§65-71): a trouble she has met little is placed among those she knows by the properties they share under her frame, one at a time and by chains (A like B, B like C), with no one property
//    that all the family must have. What the near ones are answered by she tries on the new one (Gentner's structure-mapping: align on what both are known by, carry over the rest).
//  - LANGUAGE-GAMES (§23, §43): a frame is worth what it does in the practice. It is scored by trouble on whether the choice it led to bettered her way, and she uses the one that has served for this trouble, and now and then another (openness).
//  - SEEING-AS (Part II xi): a frame that keeps failing for a trouble is dropped for another look; when none serves she makes a new one by shifting the weights of the best, the aspect changing while the thing stays.
//  - RULE-FOLLOWING (§§201-202): a frame is a practice, not an interpretation, so it is passed by training: one who has seen another's way work takes the other's way of looking, at a discount, and her own practice is what keeps it.
// Her first frames are made from what has mattered to her (the properties her rules lean on) and a hunch. Rates are this engine's posits.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { conf, recognise } from './native-rules';
import { lensOf } from './native-inner';
import { hash } from './library';

export const FRAMES = { on: false, MAX: 4, EXPLORE: 0.2, ANALOGY: 0.7, SIMMIN: 0.3, CHAIN: 0.6, GIVE: 0.45, FAIL: 0.25, STATS: { made: 0, shifted: 0, taught: 0, picked: 0, analogic: 0, analogicWins: 0, plain: 0, plainWins: 0 } };
export const PROPS = ['insul', 'dry', 'strong', 'mass', 'float', 'flex'] as const;
/** A way of looking: weight 0..1 for each property, and what it has done for her (tries, bettered) by trouble ('*' = any). */
export interface Frame { w: Record<string, number>; rec: Record<string, [number, number]>; by?: string | undefined }
const u = (w: NativeCivilization, ...k: (string | number)[]) => (hash(`${w.descent.seed}:frame:${k.join(':')}`) % 100000) / 100000;
const c01 = (x: number) => Math.max(0, Math.min(1, x));
/** What in a material has answered this trouble, as she has found it (signed, scaled by how often seen). */
export function profileOf(p: NativePerson, prob: string): Record<string, number> { const o: Record<string, number> = {}; for (const r of p.rules ?? []) if (r.p === prob && r.k.startsWith('m:')) o[r.k.slice(2)] = r.s * Math.min(1, r.n / 3); return o; }
/** How alike two troubles look under a frame: cosine over the properties both are known by, weighted by her attention; nothing unless two properties she attends to are known of both. */
export function simUnder(f: Frame, a: Record<string, number>, b: Record<string, number>): number {
  let d = 0, na = 0, nb = 0, n = 0; for (const k of PROPS) { const x = a[k], y = b[k], wt = f.w[k] ?? 0; if (x === undefined || y === undefined || wt < 0.15 || (Math.abs(x) < 0.05 && Math.abs(y) < 0.05)) continue; d += wt * x * y; na += wt * x * x; nb += wt * y * y; n++; }
  return n >= 2 && na && nb ? d / Math.sqrt(na * nb) : 0;
}
const worth = (f: Frame, prob: string) => { const r = f.rec[prob] ?? [0, 0], g = f.rec['*'] ?? [0, 0]; return (r[1] + 0.5 * (g[1] + 1) / (g[0] + 2) * 2) / (r[0] + 2); };
function made(w: NativeCivilization, p: NativePerson): Frame[] | undefined {
  if (p.frames?.length) return p.frames; const lean: Record<string, number> = {}; let top = 0;
  for (const r of p.rules ?? []) if (r.k.startsWith('m:')) { const k = r.k.slice(2); lean[k] = (lean[k] ?? 0) + conf(r); top = Math.max(top, lean[k]!); }
  if (top < 0.5) return undefined;
  const f0: Frame = { w: Object.fromEntries(PROPS.map(k => [k, Math.max(0.1, (lean[k] ?? 0) / top)])), rec: {} }, hunch = [...PROPS].sort((a, b) => u(w, 'h', p.id, a) - u(w, 'h', p.id, b)).slice(0, 3), f1: Frame = { w: Object.fromEntries(PROPS.map(k => [k, hunch.includes(k) ? 1 : 0.1])), rec: {} };
  FRAMES.STATS.made += 2; return (p.frames = [f0, f1]);
}
/** The frame she looks through for this trouble: the one that has served for it, or now and then another. */
export function pickFrame(w: NativeCivilization, p: NativePerson, prob: string, tick: number): Frame | undefined {
  if (!FRAMES.on) return undefined; const fs = made(w, p); if (!fs) return undefined; FRAMES.STATS.picked++;
  if (fs.length > 1 && u(w, 'pk', p.id, prob, tick) < FRAMES.EXPLORE * (0.5 + (lensOf(w, p).openness ?? 0.5))) return fs[Math.floor(u(w, 'pj', p.id, prob, tick) * fs.length)];
  return [...fs].sort((a, b) => worth(b, prob) - worth(a, prob))[0];
}
/** What the troubles that look like this one under the frame say of the material, carried over to it: a score for a material's properties. */
export function analogyScore(p: NativePerson, prob: string, f: Frame | undefined, props: Record<string, number>): number {
  if (!f || !p.rules?.length) return 0; const own = profileOf(p, prob), names = [...new Set(p.rules.map(r => r.p))].filter(x => x !== prob && x !== '*'), prof = new Map(names.map(x => [x, profileOf(p, x)] as const));
  const direct = new Map(names.map(x => [x, simUnder(f, own, prof.get(x)!)] as const)); const reach = new Map<string, number>();
  for (const x of names) { let r = direct.get(x)!; for (const y of names) if (y !== x) { const via = Math.min(direct.get(y)!, simUnder(f, prof.get(y)!, prof.get(x)!)) * FRAMES.CHAIN; if (via > r) r = via; } if (r >= FRAMES.SIMMIN) reach.set(x, r); }
  if (!reach.size) return 0; let s = 0;
  for (const k of PROPS) { let a = 0, ws = 0; for (const [x, r] of reach) { const v = prof.get(x)![k]; if (v !== undefined) { a += r * v; ws += r; } } if (ws) s += (a / (ws + 0.5)) * (1 - Math.min(1, 2 * Math.abs(own[k] ?? 0))) * ((props[k] ?? 0.5) - 0.5); }
  return FRAMES.ANALOGY * s;
}
/** What the frame did for her this time (only when it bore on the choice): scored, and dropped for a new look if it keeps failing. */
export function credit(w: NativeCivilization, p: NativePerson, f: Frame, prob: string, ok: boolean, tick: number) {
  FRAMES.STATS.analogic++; if (ok) FRAMES.STATS.analogicWins++; for (const key of [prob, '*']) { const r = (f.rec[key] ??= [0, 0]); r[0]++; if (ok) r[1]++; }
  const r = f.rec[prob]!; if (r[0] >= 3 && r[1] / r[0] < FRAMES.FAIL && p.frames) { FRAMES.STATS.shifted++; r[0] = 0; r[1] = 0;
    const fs = p.frames, best = [...p.frames].sort((a, b) => worth(b, prob) - worth(a, prob))[0]!, nf: Frame = { w: Object.fromEntries(PROPS.map(k => [k, c01((best.w[k] ?? 0.1) + (u(w, 'mu', p.id, k, fs.length, tick) - 0.5) * 0.9)])), rec: {}, by: p.id };
    if (p.frames.length >= FRAMES.MAX) { const drop = [...p.frames].sort((a, b) => worth(a, '*') - worth(b, '*'))[0]!; p.frames.splice(p.frames.indexOf(drop), 1); } p.frames.push(nf); FRAMES.STATS.made++; }
}
/** She has seen another's way work and takes their way of looking, at a discount. */
export function teach(w: NativeCivilization, a: NativePerson, b: NativePerson, trust: number, tick: number) {
  if (!FRAMES.on || !b.frames?.length) return; const g = [...b.frames].sort((x, y) => worth(y, '*') - worth(x, '*'))[0]!; if ((g.rec['*']?.[0] ?? 0) < 3 || worth(g, '*') < 0.5) return;
  if (u(w, 'te', a.id, b.id, tick) >= FRAMES.GIVE * trust * recognise(w, a)) return; const mine = (a.frames ??= []); if (mine.some(f => PROPS.every(k => Math.abs((f.w[k] ?? 0) - (g.w[k] ?? 0)) < 0.2))) return;
  if (mine.length >= FRAMES.MAX) { const drop = [...mine].sort((x, y) => worth(x, '*') - worth(y, '*'))[0]!; mine.splice(mine.indexOf(drop), 1); }
  mine.push({ w: { ...g.w }, rec: {}, by: b.id }); FRAMES.STATS.taught++;
}
