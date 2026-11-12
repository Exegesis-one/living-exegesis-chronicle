// Attributes the causal history leaves OPEN, and how a telos point may fill them. The IAS, the
// substrate, the biology and the body fix what they fix; many other attributes (how the young are
// born, for one) follow from none of them. A telos point is allowed to SUGGEST a value for such an
// attribute -- an end-state that rests on egg-laying suggests eggs -- but only on one condition:
// the suggestion must not contradict anything already established. A suggestion that does is
// rejected and kept, with the fact it ran into, and the attribute is drawn instead from the values
// that survive. So a telos fills gaps and never overrides history, and the record says which.
//
// Each attribute states its values, which telos need suggests which value, and the checks that can
// contradict a value against the history. A check is this engine's own posit and says so in its reason.
//
// Pure, read-time, nothing saved, wired into nothing but the CAF lab's trial sheet.
import { hash, rng } from './library';
import { telosOf, type TelosPoint } from './caf/telos';
import type { WorldReading } from './caf/world-reading';
import type { PositedBody } from './sapient-body';
import type { PlanetaryAffordanceVector } from './planetary-affordance';

/** What is already established when an attribute is filled. */
export interface History { world: WorldReading; body: PositedBody; pav?: Pick<PlanetaryAffordanceVector, 'fluidMedium' | 'mineralPrecipitation'> }
export interface FreeAttribute<V extends string> {
  id: string; values: readonly V[]; why: string;
  suggest: (t: TelosPoint) => V | undefined;
  /** The fact in the history this value runs into, or undefined if nothing established rules it out. */
  contradicts: (v: V, h: History) => string | undefined;
}
export interface Considered { value: string; by: 'telos' | 'draw'; rejected?: string }
export interface Filled {
  id: string;
  /** Absent only if the history rules out every value: that is a fault in the history, reported, never papered over. */
  value?: string;
  source: 'telos' | 'drawn' | 'none';
  considered: Considered[];
  /** Set when the point suggested a value and the history refused it: the point's need is not met. */
  telosRefused?: string;
  fault?: string;
}

export type Birth = 'egg-clutch' | 'live-litter' | 'live-single';
/** How the young come into the world. Nothing in the IAS, substrate, biology or body fixes it yet
 *  (caf/AGENTS.md open decision 2). */
export const BIRTH: FreeAttribute<Birth> = {
  id: 'birth', values: ['egg-clutch', 'live-litter', 'live-single'],
  why: 'how the young come into the world: laid as a clutch of eggs, born as a litter, or born one at a time',
  suggest: t => (t.needs.includes('egg-laying') ? 'egg-clutch' : undefined),
  contradicts: (v, h) => {
    if (v !== 'egg-clutch' || h.body.rearing !== 'self-feeding') return undefined;
    // Eggs left to hatch with no one to mind them need somewhere that keeps them and keeps them still.
    if (h.world.persistence.value === 'renewed') return `eggs hatched with no one minding them cannot last here: ${h.world.persistence.why}, and this people's young feed themselves, so nobody guards the clutch`;
    if (h.world.bearing.value === 'buoyant') return `eggs hatched with no one minding them would be carried off: ${h.world.bearing.why}, and this people's young feed themselves, so nobody guards the clutch`;
    return undefined;
  },
};
export type Cover = 'shell' | 'hide' | 'none';
/** What covers the back. A shell is a hard mineral cover; a hide is a thick one without mineral. */
export const COVER: FreeAttribute<Cover> = {
  id: 'cover', values: ['shell', 'hide', 'none'],
  why: 'what covers the body: a shell of precipitated mineral, a thick hide, or nothing hard',
  suggest: () => undefined,
  contradicts: (v, h) => v === 'shell' && h.pav && h.pav.mineralPrecipitation === 'evaporite-brine' && h.pav.fluidMedium === 'aqueous-rapid'
    ? 'a shell is made of mineral that comes out of solution, and here what comes out of solution is salt in a fast solvent, which dissolves again: nothing that hard would last (this engine\'s own posit)' : undefined,
};
export const FREE_ATTRIBUTES: readonly FreeAttribute<string>[] = [BIRTH as FreeAttribute<string>, COVER as FreeAttribute<string>];

/** Fill every free attribute for this world: a telos suggestion if the history allows it, else a
 *  seeded draw among the values the history does not rule out. */
export function fillFree(worldSeed: string | number, telosId: string | undefined, h: History, suggestions: Record<string, string> = {}, only?: readonly string[]): Filled[] {
  const t = telosId ? telosOf(telosId) : undefined;
  return FREE_ATTRIBUTES.filter(a => !only || only.includes(a.id)).map(a => {
    const considered: Considered[] = [];
    const sug = suggestions[a.id] ?? (t ? a.suggest(t) : undefined);
    if (sug !== undefined) {
      const why = a.contradicts(sug, h);
      considered.push({ value: sug, by: 'telos', ...(why ? { rejected: why } : {}) });
      if (!why) return { id: a.id, value: sug, source: 'telos', considered };
    }
    const viable = a.values.filter(v => !a.contradicts(v, h));
    for (const v of a.values) if (!viable.includes(v) && v !== sug) considered.push({ value: v, by: 'draw', rejected: a.contradicts(v, h)! });
    const refused = considered.find(c => c.by === 'telos')?.rejected;
    if (!viable.length) return { id: a.id, source: 'none', considered, fault: 'the history rules out every value', ...(refused ? { telosRefused: refused } : {}) };
    const value = viable[Math.floor(rng(hash(`${worldSeed}:free:${a.id}`))() * viable.length)]!;
    considered.push({ value, by: 'draw' });
    return { id: a.id, value, source: 'drawn', considered, ...(refused ? { telosRefused: refused } : {}) };
  });
}
