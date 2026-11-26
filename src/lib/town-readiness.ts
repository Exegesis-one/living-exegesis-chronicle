import type { NativeCivilization } from './native-civilization';
import { isCivic } from './native-shelter';

/** A "real town" is measured, never stamped: one site whose own living people,
 * built homes and shared buildings all reached these posits through play. The
 * bake keeps running history until this holds (or its tick budget runs out). */
export const TOWN = { people: 20, homes: 5, civic: 1 };

export function townAt(w: NativeCivilization): { siteId: string; people: number; homes: number; civic: number } | undefined {
  const living = w.people.filter(p => p.diedAt === undefined), by = new Map<string, number>();
  for (const p of living) by.set(p.siteId, (by.get(p.siteId) ?? 0) + 1);
  const shelters = Object.values(w.shelters?.at ?? {});
  let best: { siteId: string; people: number; homes: number; civic: number } | undefined;
  for (const [siteId, people] of by) {
    const here = new Set(living.filter(p => p.siteId === siteId).map(p => p.id));
    const homes = new Set(living.filter(p => p.siteId === siteId && p.home).map(p => p.home)).size;
    const civic = shelters.filter(s => isCivic(s) && s.by.some(b => here.has(b))).length;
    const ok = people >= TOWN.people && homes >= TOWN.homes && civic >= TOWN.civic;
    if (ok && (!best || people > best.people)) best = { siteId, people, homes, civic };
  }
  return best;
}
