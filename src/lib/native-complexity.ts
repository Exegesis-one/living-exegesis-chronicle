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
  const leads = new Map<string, string[]>(); for (const f of w.followings ?? []) if (f.until === undefined) (leads.get(f.leader) ?? leads.set(f.leader, []).get(f.leader)!).push(...Object.keys(f.followers).filter(id => id !== f.leader));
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

/**
 * Early signs of which way a people are leaning. Not a prediction written into the world: each lean is a read-time sum of recorded precursors, with the precursors named
 * so the player can be shown *why* ("they repay favours across places"). scripts/trajectory.ts checks whether such signs at one tick match what the world later became.
 */
export interface Lean { id: 'exchange' | 'keepers' | 'chiefs' | 'builders' | 'wayfarers'; label: string; weight: number; because: string[] }
export function leaningsOf(w: NativeCivilization): Lean[] {
  const live = alive(w), n = Math.max(1, live.length), top = (p: (typeof live)[number]) => Object.entries(p.work ?? {}).sort((a, b) => b[1] - a[1])[0]?.[0]?.split(':')[0] ?? '';
  const share = (acts: string[]) => live.filter(p => acts.includes(top(p))).length / n;
  const trade = (w.demands ?? []).filter(d => d.done !== undefined).length, owed = Object.values(w.hosting?.custom ?? {}).reduce((s, c) => s + c.repaid, 0), ties = Object.keys(w.hosting?.ties ?? {}).length;
  const rites = (w.fixations ?? []).length, laws = (w.keeps ?? []).filter(k => k.rule).length, halls = (w.works?.places ?? []).filter(p => p.purpose === 'hall').length;
  const leaders = new Set((w.followings ?? []).filter(f => f.until === undefined).map(f => f.leader)).size, taken = (w.takings ?? []).length;
  const built = Object.values(w.shelters?.at ?? {}).filter(s => s.kind !== 'cave' && s.kind !== 'hollow').length, estates = w.property?.estates.length ?? 0, tech = Object.values(w.techSite ?? {}).reduce((s, o) => s + Object.keys(o).length, 0);
  const hunters = share(['hunt']), fishers = share(['fish', 'boat']);
  const L: Lean[] = [
    { id: 'exchange', label: 'a trading people', weight: trade / 8 + owed / 12 + ties / 20, because: [trade && `${trade} sendings answered`, owed && `${owed} favours repaid`, ties && `${ties} ties between hosts and guests`].filter(Boolean) as string[] },
    { id: 'keepers', label: 'a people of keepers and rites', weight: share(['keep', 'serve', 'mind', 'mark']) * 4 + rites / 4 + laws / 3 + halls / 2, because: [rites && `${rites} fears and rites`, laws && `${laws} written rules`, halls && `${halls} halls`].filter(Boolean) as string[] },
    { id: 'chiefs', label: 'a people under strong leaders', weight: leaders / 2 + taken / 5 + hunters * 2, because: [leaders && `${leaders} leaders with followers`, taken && `${taken} takings from hosts`, hunters > .25 && 'many live by the hunt'].filter(Boolean) as string[] },
    { id: 'builders', label: 'a people of walls and holdings', weight: built / 4 + estates / 6 + tech / 6, because: [built && `${built} raised shelters`, estates && `${estates} estates`, tech && `${tech} techniques`].filter(Boolean) as string[] },
    { id: 'wayfarers', label: 'a people of the water and the road', weight: fishers * 4 + share(['trade', 'collect']) * 3, because: [fishers > .15 && 'many live by fishing'].filter(Boolean) as string[] },
  ];
  return L.sort((a, b) => b.weight - a.weight);
}
