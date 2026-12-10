// Watchfulness (default off, `WATCH.on`; needs FORAGE.real, where threats are met). The cheapest advantage a weak and exposed people can find is to see danger before it sees them.
// Each person has a vigilance (`p.watch.v`), raised by being hurt herself and by harm about her, easing with quiet; everyone has a little. When she meets a threat while foraging she is
// guarded by one of four habits she has tried, each possible only where the body and the place allow it, each costing the time it takes (her forage yield falls with her vigilance):
//   scan   look about before and while she works: anywhere, always.
//   perch  climb something to see further: needs a body that can grip and climb, and something tall at the place (a large or branching living thing, or a rise of ground).
//   low    keep low and still under cover: the more cover the ground has, the better; open ground gives little.
//   hark   listen for what moves, and keep to those who also listen: needs company; more of it, better.
// She picks among habits by what has worked for her (and sometimes tries one at random); a habit that is followed by no hurt is remembered, one that is not is dropped.
// Others at her place copy a habit that served someone well, the young first. Every habit done is seen and so can be pointed at and named (native-showing.ts).
// Every rate is this engine's posit, bounded; which habit wins is the world's: its body, its trees and its ground decide.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { nativeConcepts } from './native-civilization';
import { hash, rng } from './library';
import { noteSighting } from './native-showing';
import { mapOf } from './native-map';

export const WATCH = { on: false, BASE: 0.08, GAIN: 0.25, EASE: 0.9997, COST: 0.25, MAX: 0.85, TRY: 0.2, LEARN: 0.25, COPY: 0.15, /** how much a watchful person's noticing raises her chance of working something out (0 = none) */ ING: 0, /** how much more of the place's trouble a watchful person sees as a problem (0 = none) */ SENSE: 0 };
export const HABITS = ['scan', 'perch', 'low', 'hark'] as const; export type Habit = typeof HABITS[number];
export const WSTATS = { threats: 0, guarded: 0, hurt: 0, byHabit: {} as Record<string, { used: number; ok: number }>, copied: 0, perchless: 0 };
const KIND: Record<string, Record<Habit, number>> = { beast: { scan: 0.5, perch: 1, low: 0.7, hark: 0.8 }, rival: { scan: 0.6, perch: 0.6, low: 0.9, hark: 0.5 }, bug: { scan: 1, perch: 0, low: 0, hark: 0.1 } };
const CLOSED = new Set(['forest', 'rainforest', 'shrub', 'wetland', 'boreal', 'savanna', 'grass']);
export const vigOf = (p: NativePerson) => p.watch?.v ?? WATCH.BASE;
/** Ingenuity from watchfulness: who has learned to look at the ground, the things on it and what could go wrong notices more that could be used or mended, so she tries more (Gibson on affordances; Petroski on design by anticipating failure; both from memory). A posit, bounded, off at 0. */
/** What a watchful person sees as trouble: the same pressure of the place reads larger to her, so more of it crosses the line at which a person sets about mending it. A posit, bounded, off at 0. */
export const noticing = (p: NativePerson) => 1 + WATCH.SENSE * vigOf(p);
export const ingenuity = (p: NativePerson) => 1 + WATCH.ING * vigOf(p);
export interface Afford { tall: number; relief: number; cover: number }
const cache = new WeakMap<object, Map<string, { t: number; a: Afford }>>();
/** What this place offers a watcher, read from what is there: large or branching living things, how far the ground rises about it, how closed its cover is. */
export function affords(w: NativeCivilization, siteId: string): Afford {
  const c = cache.get(w) ?? cache.set(w, new Map()).get(w)!, hit = c.get(siteId); if (hit && w.ticks - hit.t < 2048) return hit.a;
  let tall = 0; for (const k of nativeConcepts(w).values()) if (k.kind === 'organism' && k.siteIds.includes(siteId) && (k.features.includes('trait:large') || k.features.includes('trait:branching'))) tall++;
  let relief = 0, cover = 0.3; const site = w.sites.find(s => s.id === siteId);
  try { const m: any = mapOf(w), x = Math.round((site?.x ?? 0) * m.w / 360), y = Math.round((site?.y ?? 0) * m.h / 280), h0 = m.height?.[y * m.w + x] ?? m.height?.[y]?.[x];
    if (h0 !== undefined) { let mx = h0, n = 0, cl = 0; for (let dy = -6; dy <= 6; dy += 2) for (let dx = -6; dx <= 6; dx += 2) { const hh = m.height?.[(y + dy) * m.w + (x + dx)] ?? m.height?.[y + dy]?.[x + dx]; if (hh !== undefined) mx = Math.max(mx, hh); const cv = m.cover?.[(y + dy) * m.w + (x + dx)] ?? m.cover?.[y + dy]?.[x + dx]; if (cv !== undefined) { n++; if (CLOSED.has(m.covers?.[cv])) cl++; } } relief = Math.max(0, mx - h0); cover = n ? cl / n : 0.3; } } catch { /* a world without a map reads as open and flat */ }
  const a = { tall, relief, cover }; c.set(siteId, { t: w.ticks, a }); return a;
}
const bodyCanClimb = (w: NativeCivilization) => { const b: any = w.descent.body; return !!b && (b.grip?.arms ?? 0) > 0 && (b.grip?.fingers ?? 0) > 0; };
function strength(w: NativeCivilization, p: NativePerson, h: Habit, a: Afford, mates: number): number {
  switch (h) {
    case 'scan': return 0.5;
    case 'perch': return bodyCanClimb(w) ? Math.min(1, (a.tall > 0 ? 0.35 + a.tall / 12 : 0) + Math.min(0.6, a.relief * 2)) : 0;
    case 'low': return a.cover;
    case 'hark': return Math.min(1, Math.max(0, mates - 1) / 4);
  }
}
/** Called when she meets a threat while foraging. Returns her guard against it and which habit she used, for the outcome. */
export function watchGuard(w: NativeCivilization, p: NativePerson, kind: string, r: () => number, siteId = p.siteId): { g: number; h: Habit } {
  const wt = (p.watch ??= { v: WATCH.BASE, q: {}, n: {} }), a = affords(w, siteId), mates = w.people.filter(z => z.siteId === siteId && z.diedAt === undefined).length;
  const pick: Habit = r() < WATCH.TRY ? HABITS[Math.floor(r() * HABITS.length)]! : HABITS.reduce((b, h) => (wt.q[h] ?? 0.3) * (strength(w, p, h, a, mates) > 0 ? 1 : 0) > (wt.q[b] ?? 0.3) * (strength(w, p, b, a, mates) > 0 ? 1 : 0) ? h : b, 'scan' as Habit);
  const e = strength(w, p, pick, a, mates) * (KIND[kind]?.[pick] ?? 0.5); if (pick === 'perch' && e === 0) WSTATS.perchless++;
  WSTATS.threats++; return { g: Math.min(WATCH.MAX, e * wt.v * 2.2), h: pick };
}
/** She was or was not hurt by the threat: the habit is remembered or dropped, and those at her place copy a habit that served. */
export function watchResult(w: NativeCivilization, p: NativePerson, h: Habit, hurt: boolean, r: () => number) {
  const wt = (p.watch ??= { v: WATCH.BASE, q: {}, n: {} }), s = (WSTATS.byHabit[h] ??= { used: 0, ok: 0 }); s.used++; if (!hurt) { s.ok++; WSTATS.guarded++; } else WSTATS.hurt++;
  wt.q[h] = (wt.q[h] ?? 0.3) + WATCH.LEARN * ((hurt ? 0 : 1) - (wt.q[h] ?? 0.3)); wt.n[h] = (wt.n[h] ?? 0) + 1; noteSighting(w, `ev:do:${h === 'low' ? 'crouch' : h === 'hark' ? 'listen' : h === 'scan' ? 'watch' : 'perch'}`, p);
  if (hurt) wt.v = Math.min(1, wt.v + WATCH.GAIN); else if (wt.q[h]! > 0.55) for (const z of w.people) if (z !== p && z.siteId === p.siteId && z.diedAt === undefined && r() < WATCH.COPY) { const zw = (z.watch ??= { v: WATCH.BASE, q: {}, n: {} }); if ((zw.q[h] ?? 0.3) < wt.q[h]! * 0.8) { zw.q[h] = 0.5 * wt.q[h]!; WSTATS.copied++; } }
}
/** Harm about her makes her warier; quiet eases it. Called each ecology step. */
export function stepWatch(w: NativeCivilization, tick: number) {
  if (!WATCH.on) return;
  for (const p of w.people) { if (p.diedAt !== undefined) continue; const wt = (p.watch ??= { v: WATCH.BASE, q: {}, n: {} }), h = p.health ?? 1; if (wt.h0 !== undefined && h < wt.h0 - 0.02) wt.v = Math.min(1, wt.v + WATCH.GAIN * (wt.h0 - h)); wt.h0 = h; wt.v = Math.max(WATCH.BASE, wt.v * WATCH.EASE); }
}
