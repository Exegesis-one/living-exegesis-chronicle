/** Camera-only reading of retained construction and craft, never a civilization tier or gameplay rule.
 * Weights are graphic posits: actual enclosed buildings and shared work outrank headcount alone.
 * Materials are counted for variety, not ranked as a universal stone-over-wood technology ladder. */
interface OpeningMap {
  w: number; h: number;
  sites: readonly { id: string; tx: number; ty: number }[];
  people: readonly { id: string; site: string; tx: number; ty: number }[];
}
interface OpeningRecords {
  people: readonly { id: string; siteId: string; diedAt?: number | undefined; home?: string | undefined }[];
  shelters?: { at: Record<string, { id: string; kind: string; tx: number; ty: number; features: string[]; materials: string[]; by: string[]; owner?: string | undefined }> } | undefined;
  techSite?: Record<string, Record<string, { fit: number; name: string; by: string }>> | undefined;
}
/** Camera scale, and how many coarse tiles one baked crop spans: a wider view needs a wider crop so its edge is never on screen (12 at .9; 20 at .6). */
export const SETTLEMENT_ZOOM = .6, FRAME_SPAN = 20;

export function settlementOpening(map: OpeningMap, world?: OpeningRecords) {
  const people = new Map(world?.people.map(p => [p.id, p]) ?? []);
  const shelters = Object.values(world?.shelters?.at ?? {});
  const ranked = map.sites.map(site => {
    const residents = world ? world.people.filter(p => p.siteId === site.id && p.diedAt === undefined) : map.people.filter(p => p.site === site.id);
    const homes = new Set(world?.people.filter(p => p.siteId === site.id && p.diedAt === undefined).flatMap(p => p.home ? [p.home] : []) ?? []);
    const buildings = shelters.filter(s => {
      if (homes.has(s.id)) return true;
      const affiliations = [s.owner, ...s.by].flatMap(id => id ? [people.get(id)?.siteId] : []).filter(id => id !== undefined);
      if (affiliations.length) return affiliations.includes(site.id);
      // A retained shelter without builders is located by its actual coordinates, never by invented owners.
      const nearest = [...map.sites].sort((a, b) => Math.hypot(a.tx - s.tx, a.ty - s.ty) - Math.hypot(b.tx - s.tx, b.ty - s.ty) || a.id.localeCompare(b.id))[0];
      return nearest?.id === site.id;
    });
    const enclosed = buildings.filter(s => s.features.includes('wall') && s.features.includes('roof'));
    const civic = buildings.filter(s => s.kind === 'hall' || s.kind === 'workshop');
    const craft = Object.values(world?.techSite?.[site.id] ?? {}).filter(t => t.fit > 0 && t.name.length > 0);
    const materials = new Set(buildings.flatMap(s => s.materials));
    const construction = buildings.reduce((n, s) => n + ['wall', 'roof', 'hearth'].filter(f => s.features.includes(f)).length, 0);
    const development = enclosed.length * 6 + civic.length * 4 + construction + craft.length * 3 + (buildings.length ? materials.size : 0);
    // Aim at an actual building in the densest constructed cluster, never a centroid in a river or cliff.
    const anchors = enclosed.length ? enclosed : buildings;
    const anchor = [...anchors].sort((a, b) => {
      const near = (q: typeof a) => anchors.filter(o => Math.hypot(o.tx - q.tx, o.ty - q.ty) <= 3).length;
      return near(b) - near(a) || Math.hypot(a.tx - site.tx, a.ty - site.ty) - Math.hypot(b.tx - site.tx, b.ty - site.ty) || a.id.localeCompare(b.id);
    })[0] ?? site;
    return { siteId: site.id, tx: anchor.tx, ty: anchor.ty, development, residents: residents.length };
  }).sort((a, b) => b.development - a.development || b.residents - a.residents || a.siteId.localeCompare(b.siteId));
  return ranked[0] ?? { siteId: '', tx: Math.floor(map.w / 2), ty: Math.floor(map.h / 2), development: 0, residents: 0 };
}