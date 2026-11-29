import { looksOf, lookAt, type Appearance } from './native-appearance';
import type { NativeCivilization } from './native-civilization';
import { personPlateOf } from './native-person-plate';
import type { WoodblockPlate } from './person-woodblock';
import type { Shelter } from './native-shelter';

/** The people and what they have made, as the world recorded them (read-only). Pure, so a bake can compute them once (play-pack.ts) and the page can use them without the history behind. */
export interface Stand { shelter: Shelter; features: string[]; tick?: number }
export interface Folk { id: string; name: string; tx: number; ty: number; home?: Shelter; /** how they look at this tick (native-appearance.ts) */ app?: Appearance; plate?: WoodblockPlate }
/** Records kept by someone who lives in this shelter, as of tick t (native-keeps.ts): shown as a prop standing by the door. */
const keepsAt = (w: NativeCivilization, shelterId: string, t: number): string[] => [...new Set((w.keeps ?? []).filter(k => k.tick <= t && w.people.find(p => p.id === k.by)?.home === shelterId).map(k => `keep:${k.medium}`))];
export const standsOf = (w: NativeCivilization, t: number): Stand[] => {
  const when = new Map<string, number>(); for (const r of w.records) if (r.process.includes(' made at a ')) when.set(r.id, r.step);
  const out: Stand[] = []; for (const s of Object.values(w.shelters?.at ?? {})) { if (s.since > t) continue; out.push({ shelter: s, tick: t, features: [...s.features.filter(f => (when.get(`${s.id}:${f}`) ?? 0) <= t), ...keepsAt(w, s.id, t)] }); }
  return out;
};
type SiteMap = { w: number; temp: number[]; sites: { id: string; tx: number; ty: number }[] };
export const folkOf = (world: NativeCivilization, map: SiteMap, stands: Stand[], T: number): Folk[] => {
  const looks = looksOf(world, map), sh = new Map(stands.map(x => [x.shelter.id, x.shelter])), site = new Map(map.sites.map(x => [x.id, x]));
  return world.people.filter(p => (p.bornAt ?? 0) <= T && (p.diedAt === undefined || p.diedAt > T)).flatMap(p => {
    const home: Shelter | undefined = p.home ? sh.get(p.home) : undefined, at: { tx: number; ty: number } | undefined = home ?? site.get(p.siteId); if (!at) return [];
    const plate = personPlateOf(world, p, looks.get(p.id), T);
    return [{ id: p.id, name: p.name, tx: at.tx, ty: at.ty, ...(plate ? { plate } : {}), app: lookAt(p, looks.get(p.id), T), ...(home ? { home } : {}) }];
  });
};
