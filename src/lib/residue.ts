import type { AmnesiacState, SettlementBuilding } from './amnesiac';
import type { WorldEvent } from './events';

/**
 * Material residue and semantic partition loops. Derived at read time from saved
 * buildings and the ledger (never saved), so old books load and history never rewrites.
 *
 * Residue: working sites leave exhaust (smoke, slag, lye) that taints local ground and
 * drifts to neighbours. Material cut before a site's own taint set in is "clean"; once
 * taint is high, fine work needs clean stock, which only survives in old ruins — so the
 * present salvages its own past, and contests other communities' ruins.
 *
 * Partition: repeated cross-community grievances coin a deed-epithet for the offenders,
 * and the epithet hardens into a boundary custom that changes where people walk.
 */

export const TAINT_ONSET = 1;
const WORK_EXHAUST = 0.004;
const EVENT_EXHAUST = 0.03;
const DRIFT_RANGE = 4;
export const EPITHET_THRESHOLD = 3;

const exhaustOf = (b: SettlementBuilding, t: number) =>
  b.kind !== 'workshop' || b.completedTick === undefined || b.completedTick > t ? 0
    : (Math.min(t, (b.state === 'ruined' || b.state === 'salvaged') ? (b.since ?? t) : t) - b.completedTick) * WORK_EXHAUST;

function centre(bs: SettlementBuilding[]) {
  if (!bs.length) return null;
  return { x: bs.reduce((a, b) => a + b.x, 0) / bs.length, y: bs.reduce((a, b) => a + b.y, 0) / bs.length };
}

export interface SiteResidue { communityId: string; taint: number; limit: number; onset?: number; cleanRuins: SettlementBuilding[]; trapped: boolean; salvage?: { ruin: SettlementBuilding; contested: boolean } }

export function residueOf(s: AmnesiacState): SiteResidue[] {
  const w = s.world; if (!w) return [];
  const T = w.ticks, bs = w.buildings ?? [], ev = w.events ?? [];
  const by = new Map<string, SettlementBuilding[]>();
  for (const b of bs) by.set(b.communityId, [...(by.get(b.communityId) ?? []), b]);
  const crafts = new Map<string, number[]>();
  for (const e of ev) if (e.kind === 'invention' && e.settlementId) crafts.set(e.settlementId, [...(crafts.get(e.settlementId) ?? []), e.tick ?? 0]);
  const own = (id: string, t: number) => (by.get(id) ?? []).reduce((a, b) => a + exhaustOf(b, t), 0) + (crafts.get(id) ?? []).filter(x => x <= t).length * EVENT_EXHAUST;
  const centres = new Map(w.communities.map(c => [c.id, centre(by.get(c.id) ?? [])]));
  const taintAt = (id: string, t: number) => {
    const me = centres.get(id); let v = own(id, t);
    if (me) for (const c of w.communities) { if (c.id === id) continue; const o = centres.get(c.id); if (o) v += own(c.id, t) * Math.exp(-Math.hypot(o.x - me.x, o.y - me.y) / DRIFT_RANGE); }
    return v;
  };
  const now = w.communities.map(c => taintAt(c.id, T));
  const mean = now.reduce((a, b) => a + b, 0) / Math.max(1, now.length);
  const sd = Math.sqrt(now.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, now.length));
  const limit = Math.max(TAINT_ONSET, mean + sd);
  const sites = w.communities.map(c => {
    let onset: number | undefined;
    for (let t = 0; t <= T; t += Math.max(1, Math.floor(T / 60))) if (taintAt(c.id, t) >= limit) { onset = t; break; }
    const cleanRuins = (by.get(c.id) ?? []).filter(b => b.state !== undefined && b.completedTick !== undefined && (onset === undefined || b.completedTick < onset));
    const taint = taintAt(c.id, T);
    return { communityId: c.id, taint, limit, onset, cleanRuins, trapped: taint >= limit && (by.get(c.id) ?? []).some(b => b.kind === 'workshop' && (b.state !== 'ruined' && b.state !== 'salvaged')) } as SiteResidue;
  });
  const pool = sites.flatMap(x => x.cleanRuins);
  for (const site of sites) {
    if (!site.trapped) continue;
    const me = centres.get(site.communityId); if (!me || !pool.length) continue;
    const ruin = [...pool].sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y) || a.id.localeCompare(b.id))[0]!;
    site.salvage = { ruin, contested: ruin.communityId !== site.communityId };
  }
  return sites;
}

export interface Partition { offenders: string; aggrieved: string; count: number; epithet: string; custom: string; eventIds: string[] }

const DEED: [RegExp, string][] = [[/weight|scale|measure/i, 'weight-shavers'], [/steal|took|stole|lift/i, 'pocket-lifters'], [/lie|lied|false|deceiv/i, 'tongue-forkers'], [/strike|struck|blow|fist|hit/i, 'fist-swingers'], [/fence|bound|field|land/i, 'stone-shifters'], [/water|weir|well/i, 'well-souers']];
const deedOf = (es: WorldEvent[]) => { for (const [re, w] of DEED) if (es.some(e => re.test(e.text))) return w; return 'grudge-folk'; };

export function partitionsOf(s: AmnesiacState): Partition[] {
  const w = s.world; if (!w) return [];
  const home = new Map(s.characters.map(c => [c.id, c.communityId]));
  const name = new Map(w.communities.map(c => [c.id, c.name]));
  const pairs = new Map<string, WorldEvent[]>();
  for (const e of w.events ?? []) {
    if (e.kind !== 'crime' && e.kind !== 'dispute' && e.kind !== 'raid') continue;
    const actor = e.arbitration?.actorId ?? e.id.match(/resident-\d+/)?.[0];
    const from = actor ? home.get(actor) : undefined; if (!from) continue;
    const to = new Set((e.witnesses ?? []).map(id => home.get(id)).filter((x): x is string => !!x && x !== from));
    if (e.settlementId && e.settlementId !== from) to.add(e.settlementId);
    for (const t of to) pairs.set(`${from}|${t}`, [...(pairs.get(`${from}|${t}`) ?? []), e]);
  }
  return [...pairs.entries()].filter(([, es]) => es.length >= EPITHET_THRESHOLD).map(([k, es]) => {
    const [o, a] = k.split('|') as [string, string];
    const on = (name.get(o) ?? o).split(/\s/)[0]!, an = name.get(a) ?? a;
    const epithet = `${on} ${deedOf(es)}`;
    return { offenders: o, aggrieved: a, count: es.length, epithet, eventIds: es.map(e => e.id),
      custom: `In ${an} they call them "${epithet}"; ${an} folk now cross to the far side of the track when ${on} people come to market` };
  }).sort((x, y) => y.count - x.count || x.epithet.localeCompare(y.epithet));
}
