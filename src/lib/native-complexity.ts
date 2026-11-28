import type { NativeCivilization } from './native-civilization';

/**
 * How far a world has come along each dimension of social complexity, read from what its people recorded (read-only; nothing here writes or steers).
 * The dimensions follow the nine characteristics Turchin et al. (2018, PNAS, Seshat) score societies on, plus long-range travel. They do not form one ladder: the paper finds
 * they come at different times and persist differently, so a world is described by a profile and "ready" is a target profile, not a stage number.
 * `level` is 0 (none), 1 (seed), 2 (established), 3 (developed); `has: false` marks a dimension no mechanism yet produces, so a 0 there means "cannot happen yet", not "did not".
 */
export interface Dimension { id: string; label: string; value: number; level: 0 | 1 | 2 | 3; has: boolean; note: string }
const lv = (v: number, a: number, b: number, c: number): 0 | 1 | 2 | 3 => v >= c ? 3 : v >= b ? 2 : v >= a ? 1 : 0;
const alive = (w: NativeCivilization) => w.people.filter(p => p.diedAt === undefined);

export function complexityOf(w: NativeCivilization): Dimension[] {
  const live = alive(w), bySite = new Map<string, number>(); for (const p of live) bySite.set(p.siteId, (bySite.get(p.siteId) ?? 0) + 1);
  const sizes = [...bySite.values()].sort((a, b) => b - a), pop = live.length, cap = sizes[0] ?? 0, settled = sizes.filter(n => n >= 3).length;
  const leads = new Map<string, string[]>(); for (const f of w.followings ?? []) if (f.until === undefined) (leads.get(f.leader) ?? leads.set(f.leader, []).get(f.leader)!).push(f.id);
  const depth = (id: string, seen = new Set<string>()): number => seen.has(id) ? 0 : (seen.add(id), 1 + Math.max(0, ...(leads.get(id) ?? []).map(x => leads.has(x) ? depth(x, seen) : 0)));
  const levels = Math.max(0, ...[...leads.keys()].map(k => depth(k)));
  const keepers = live.filter(p => ['keep', 'lead', 'serve', 'mind', 'mark', 'give'].includes(Object.entries(p.work ?? {}).sort((a, b) => b[1] - a[1])[0]?.[0]?.split(':')[0] ?? '')).length;
  const places = w.works?.places ?? [], kinds = new Set(places.map(p => p.purpose)), halls = places.filter(p => p.purpose === 'hall').length;
  const built = Object.values(w.shelters?.at ?? {}).filter(s => s.kind !== 'cave' && s.kind !== 'hollow').length, tech = Object.values(w.techSite ?? {}).reduce((n, o) => n + Object.keys(o).length, 0);
  const media = new Set((w.keeps ?? []).map(k => k.medium)), laws = (w.keeps ?? []).filter(k => k.rule).length;
  const codex = w.codex ?? [], forms = new Set(codex.map(c => (c as { kind?: string }).kind ?? '')).size;
  const trade = (w.demands ?? []).filter(d => d.done !== undefined).length, owed = Object.values(w.hosting?.custom ?? {}).reduce((n, c) => n + c.repaid, 0);
  return [
    { id: 'population', label: 'Polity population', value: pop, level: lv(pop, 12, 60, 400), has: true, note: `${pop} alive` },
    { id: 'territory', label: 'Polity territory', value: settled, level: lv(settled, 1, 4, 12), has: true, note: `${settled} settled places of ${w.sites.length}` },
    { id: 'capital', label: 'Capital population', value: cap, level: lv(cap, 6, 30, 200), has: true, note: `largest place ${cap}` },
    { id: 'hierarchy', label: 'Hierarchical levels', value: levels, level: lv(levels, 1, 2, 3), has: !!w.followings, note: `${leads.size} leaders, ${levels} levels` },
    { id: 'government', label: 'Specialised officials', value: keepers, level: lv(keepers, 1, 5, 25), has: true, note: `${keepers} whose leading work is keeping, leading, serving` },
    { id: 'infrastructure', label: 'Infrastructure', value: kinds.size + built + tech + halls, level: lv(kinds.size + built + tech + halls, 1, 6, 20), has: true, note: `${kinds.size} kinds of place, ${halls} halls, ${built} built shelters, ${tech} techniques` },
    { id: 'information', label: 'Information system', value: (w.keeps?.length ?? 0) + (w.counting ? 1 : 0), level: lv((w.keeps?.length ?? 0) + media.size * 3, 1, 30, 150), has: !!w.keeps, note: `${w.keeps?.length ?? 0} records in ${media.size} media; ${laws} laws${w.counting ? '; counting' : ''}` },
    { id: 'texts', label: 'Specialised texts', value: codex.length, level: lv(codex.length + forms * 20, 1, 100, 1500), has: true, note: `${codex.length} songs/myths/manuals` },
    { id: 'money', label: 'Exchange and money', value: trade + owed, level: lv(trade + owed, 1, 15, 100), has: false, note: `${trade} sendings answered, ${owed} favours repaid; no shared measure of value yet` },
    { id: 'travel', label: 'Long-range travel', value: 0, level: 0, has: false, note: 'no record of individual journeys yet' },
  ];
}
