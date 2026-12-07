// What working a kind gives. A kind's body is a mix of this world's compounds (organism-phenotype.ts): how much of it is sweet, bitter, poisonous,
// nourishing, and how much links into long chains when worked. A person works a kind by a method (heat, pound, dry, leach, bury) and what comes
// out is read from that mix and the method, not from a recipe: sweetness is the sugar the method leaves (heat concentrates it, leaching washes it
// out, bitterness and poison spoil it), elasticity is the chain that the method sets, spoiled by sugar crystallising through it, and a piece that
// is elastic and set holds a liquid. The result is a product with those properties; what a product does for someone is a property -> quantity
// rule below (taste lifts mood, an elastic piece is a plaything and a seal), never a name. Rates are this engine's posits, stated here.
import type { NativeCivilization } from './native-civilization';
import { phenotypeOf } from './organism-phenotype';
import { varietyOf } from './organism-population';
import { EFFECT, METHODS, type Method } from './native-preparation';

export interface Props { sweet: number; elastic: number; hold: number; tox: number }
export interface Product { id: string; ref: string; method: Method; by: string; tick: number; site: string; props: Props; n: number }
const c01 = (x: number) => Math.max(0, Math.min(1, x));
/** Chain set by each method: heat sets it fully, drying part-way, pounding barely, the rest not at all. */
const SET: Record<Method, number> = { heat: 1, dry: 0.45, pound: 0.2, bury: 0.1, leach: 0, raw: 0 };
/** Sugar kept by each method (heat concentrates, leach washes away). */
const SUGAR: Record<Method, number> = { heat: 1.15, dry: 1, pound: 0.9, bury: 0.5, leach: 0.15, raw: 1 };
/** What a kind gives when worked by a method, at a first try (practice raises it: see `refined`). */
export function propsOf(w: NativeCivilization, ref: string, m: Method, siteId?: string): Props | undefined {
  const ph = (siteId ? varietyOf(w, ref, siteId) : undefined) ?? phenotypeOf(w, ref), c = ph?.chem; if (!c) return undefined;
  const tox = c01(c.toxic * 1.4 * (1 - (EFFECT[m].tox[c.toxType] ?? 0)));
  const sweet = c01(c.sweet * SUGAR[m] - 0.5 * c.bitter - tox), elastic = c01(c.chain * SET[m] * (1 - 0.7 * c.sweet));
  return { sweet, elastic, hold: c01(0.85 * elastic + 0.1 * c.chain * SET[m]), tox };
}
/** Practice at the same thing makes it better, slowly (a posit: a log of the tries). */
export const refined = (p: Props, n: number): Props => { const k = 1 + 0.18 * Math.log1p(n); return { ...p, sweet: c01(p.sweet * k), elastic: c01(p.elastic * k), hold: c01(p.hold * k) }; };
/** What a product does for the one who has it, by its properties alone: how much each quantity moves (child or adult). */
export function effectOfProduct(p: Props, young: boolean) { return { mood: 0.35 * p.sweet * (1 - p.tox) + (young ? 0.3 : 0.08) * p.elastic, store: 0.12 * p.sweet * (1 - p.tox), keep: 0.5 * p.hold, health: -0.2 * p.tox }; }
export { METHODS };
