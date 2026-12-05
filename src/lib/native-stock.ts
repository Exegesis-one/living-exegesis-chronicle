// A place can hold food (default off, `STOCK.on`). Nothing here names a storehouse, a granary or a custom: the world only knows that food set down at a place stays there, goes off at that place's own rate (better where there are vessels and tending, `storeKeep`), and can be picked up by anyone at the place.
// Who sets food down, and who takes it, is not assigned. A few do it by chance (a person with plenty sometimes leaves some). A hungry person who goes looking and finds some has been fed, and one who finds none has not: she keeps that count by prediction error (native-expect.ts), and
// the more she has been fed from it the more likely she is to take from it and to add to it. Nobody is told that it pays; it pays or it doesn't. Pre-language: nothing is said, taught or named, and others pick it up by being there (as `shareSkill` already does).
// Rates are this engine's posits.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { storeKeep } from './native-ecology';
import { expOf } from './native-expect';
import { hash } from './library';

export const STOCK = { on: false, EVERY: 40, CHANCE: 0.01, LOOK: 0.3, PLENTY: 0.8, LEAVE: 0.3, HUNGRY: 0.25, TAKE: 0.4, GAIN: 0.5, STATS: { left: 0, taken: 0, fed: 0, empty: 0, givers: new Set<string>(), takers: new Set<string>(), peak: 0 } };
const u = (w: NativeCivilization, ...k: (string | number)[]) => (hash(`${w.descent.seed}:stock:${k.join(':')}`) % 100000) / 100000;
const PRIOR = 0.1;
/** How likely she holds that taking from the place feeds her, counted from her own tries. */
const belief = (p: NativePerson) => { const e = p.expect?.['stk:take>fed']; return e ? (e.miss + 2 * PRIOR) / (e.n + 2) : PRIOR; }; // (`miss` is this engine's name for how often the outcome followed)

export function stepStock(w: NativeCivilization, tick: number) {
  if (!STOCK.on || tick % STOCK.EVERY || !w.eco) return; const S = STOCK.STATS;
  for (const [id, e] of Object.entries(w.eco.sites)) if (e.pile) { e.pile *= storeKeep(w, id) ** STOCK.EVERY; if (e.pile < 0.01) delete e.pile; }
  const by = new Map<string, typeof w.people>(); for (const p of w.people) if (p.diedAt === undefined && p.store !== undefined) (by.get(p.siteId) ?? by.set(p.siteId, []).get(p.siteId)!).push(p);
  for (const [id, here] of by) {
    const e = w.eco.sites[id]; if (!e) continue;
    for (const p of here) { // the hungry look first, so what is there goes to need
      if ((p.store ?? 0) >= STOCK.HUNGRY) continue; const b = belief(p); if (u(w, 'look', p.id, tick) >= STOCK.LOOK + b) continue;
      const k = expOf(p)['stk:take>fed'] ??= { s: PRIOR, n: 0, miss: 0, last: tick }, got = Math.min(e.pile ?? 0, STOCK.TAKE);
      k.n++; k.last = tick; if (got > 0.03) { k.miss++; e.pile = (e.pile ?? 0) - got; p.store = (p.store ?? 0) + got; S.taken += got; S.fed++; S.takers.add(p.id); } else S.empty++;
      k.s = (k.miss + 2 * PRIOR) / (k.n + 2);
    }
    for (const p of here) { // a person with plenty sometimes leaves some, more so the more it has fed her
      if ((p.store ?? 0) < STOCK.PLENTY || u(w, 'leave', p.id, tick) >= STOCK.CHANCE + STOCK.GAIN * belief(p)) continue;
      const amt = ((p.store ?? 0) - STOCK.PLENTY) * STOCK.LEAVE + 0.05; p.store = (p.store ?? 0) - amt; e.pile = (e.pile ?? 0) + amt; S.left += amt; S.givers.add(p.id);
    }
    S.peak = Math.max(S.peak, e.pile ?? 0);
  }
}
