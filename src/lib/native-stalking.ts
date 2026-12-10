// Stalking (default off, `STALK.on`; needs FORAGE.real). The cheapest edge a weak hunter can find is to reach the quarry before it knows she is there.
// When she hunts she goes about it in one of three ways she has tried, each possible only where the place allows it:
//   rush    go straight at it: anywhere, costs nothing, gains nothing.
//   creep   close in low through cover: the more cover the ground has, the better.
//   ambush  wait behind a rise or hollow where it passes: needs the ground to rise or fall about the place.
// Creeping and waiting take time (a share of the yield) and help most against quarry that is wary of being seen. She picks by what has brought food home to her,
// and sometimes tries another; others at her place copy a way that served, the young first. Every way done is seen, so it can be pointed at and named (native-showing.ts).
// Every rate is this engine's posit, bounded; which way wins is the world's: its cover and its ground decide.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { affords } from './native-vigilance';
import { noteSighting } from './native-showing';
import { joyPull, joyDone } from './native-joy';

export const STALK = { on: false, GAIN: 0.6, COST: 0.12, TRY: 0.2, LEARN: 0.25, COPY: 0.15, TAME: 0.4 };
export const WAYS = ['rush', 'creep', 'ambush'] as const; export type Way = typeof WAYS[number];
export const SSTATS = { hunts: 0, byWay: {} as Record<string, { used: number; ok: number }>, copied: 0 };
const strength = (w: NativeCivilization, p: NativePerson, way: Way): number => { const a = affords(w, p.siteId); return way === 'rush' ? 0 : way === 'creep' ? a.cover : Math.min(1, a.relief * 3); };
/** Called as she sets out to hunt. Returns the multiplier on her chance and the way she went about it. */
export function stalkGuard(w: NativeCivilization, p: NativePerson, wary: boolean, r: () => number): { m: number; way: Way } {
  const q = (p.stalk ??= { q: {} }).q, ok = WAYS.filter(x => x === 'rush' || strength(w, p, x) > 0);
  const way = r() < STALK.TRY ? ok[Math.floor(r() * ok.length)]! : ok.reduce((b, x) => (q[x] ?? 0.3) + joyPull(w, p, x) > (q[b] ?? 0.3) + joyPull(w, p, b) ? x : b, 'rush' as Way);
  SSTATS.hunts++; return { m: way === 'rush' ? 1 : (1 + STALK.GAIN * strength(w, p, way) * (wary ? 1 : STALK.TAME)) * (1 - STALK.COST), way };
}
/** The hunt brought food home or did not: the way is remembered or dropped, and those at her place copy a way that served. */
export function stalkResult(w: NativeCivilization, p: NativePerson, way: Way, fed: boolean, r: () => number) {
  const q = (p.stalk ??= { q: {} }).q, s = (SSTATS.byWay[way] ??= { used: 0, ok: 0 }); s.used++; if (fed) s.ok++;
  joyDone(w, p, way, fed);
  q[way] = (q[way] ?? 0.3) + STALK.LEARN * ((fed ? 1 : 0) - (q[way] ?? 0.3)); if (way !== 'rush') noteSighting(w, `ev:do:${way}`, p);
  if (fed && way !== 'rush' && q[way]! > 0.4) for (const z of w.people) if (z !== p && z.siteId === p.siteId && z.diedAt === undefined && r() < STALK.COPY) { const zq = (z.stalk ??= { q: {} }).q; if ((zq[way] ?? 0.3) < q[way]! * 0.8) { zq[way] = 0.5 * q[way]!; SSTATS.copied++; } }
}
