// One browser-safe ecological view shared by surveys, livelihoods and the encyclopedia.
import type { AmnesiacState } from './amnesiac';
import { hash } from './library';
import { cellLife } from './ecology';
import { mechanicalBehaviorOf } from './materials-science';
import { describe, naturalHistory, type Lineage, type Site } from './species';

export function sitesOf(s: AmnesiacState): Site[] {
  // Opening anchors remain fixed: adding an infill site cannot rewrite two millennia of ancestry.
  return s.places.filter(p => p.kind === 'region').slice(0, 6).map(p => ({ name: p.name, x: p.x, y: p.y, terrain: p.terrain }));
}
export function historyOf(s: AmnesiacState) {
  const sites = sitesOf(s);
  const tended = sites.map((p, i) => s.world?.communities.some(g => {
    const home = s.world?.infill.find(x => x.id === g.siteId);
    return home && Math.hypot(home.x - p.x, home.y - p.y) < 30;
  }) ? i : -1).filter(i => i >= 0);
  return naturalHistory(sites, s.world?.ticks ?? 0, s.worldSeed ?? hash(s.places.map(p => p.id).join('|')), tended);
}
export function localLineages(s: AmnesiacState, point: { x: number; y: number; terrain?: string }, ticks = s.world?.ticks ?? 0): Lineage[] {
  const sites = sitesOf(s);
  const h = ticks === (s.world?.ticks ?? 0) ? historyOf(s) : naturalHistory(sites, ticks, s.worldSeed ?? hash(s.places.map(p => p.id).join('|')));
  const nearest = sites.map((p, i) => ({ i, d: Math.hypot(p.x - point.x, p.y - point.y) })).sort((a, b) => a.d - b.d)[0]?.i;
  const living = h.lineages.filter(l => l.extinct === undefined);
  const pool = living.filter(l => l.siteIndex === nearest || l.habitat === point.terrain);
  return (pool.length ? pool : living).sort((a, b) => hash(`${point.x}:${point.y}:${a.id}`) - hash(`${point.x}:${point.y}:${b.id}`));
}
export function evolvedLife(s: AmnesiacState, point: { x: number; y: number; terrain?: string }, ticks?: number) {
  const pool = localLineages(s, point, ticks);
  if (!pool.length) {
    const old = cellLife(point.x, point.y, point.terrain ?? 'plain');
    const mark = (l: { name: string; note: string; cite: string }) => ({ ...l, lineageId: `field-guide-${l.name}` });
    return { trees: old.trees.map(mark), plants: old.plants.map(mark), animals: old.animals.map(mark) };
  }
  const entry = (l: Lineage) => ({ name: l.name, note: describe(l), cite: l.cite, lineageId: l.id });
  return {
    trees: pool.filter(l => l.kind === 'flora' && l.value === 'timber').slice(0, 2).map(entry),
    plants: pool.filter(l => l.kind === 'flora' && l.value !== 'timber').slice(0, 3).map(entry),
    animals: pool.filter(l => l.kind === 'fauna').slice(0, 2).map(entry),
  };
}
export function resourcesAt(s: AmnesiacState, point: { x: number; y: number; terrain?: string }) {
  return localLineages(s, point).map(l => ({ id: l.id, name: l.name, value: l.value ?? 'food', kind: l.kind, regime: mechanicalBehaviorOf(l) }));
}