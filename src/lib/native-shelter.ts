// Where the people sleep, and what becomes of it. The map holds natural shelters read from its ground: a rock overhang
// where hard rock stands steeply over lower ground, a cave where such rock is also riddled (more likely in a world whose
// mineral regime dissolves, and in volcanic ash), a hollow tree in a wood, a burrow in soft slope (once there is an edge
// to dig with), a thicket in scrub. Each has a quality (dry, out of the wind, hidden), room for so many, and an opening
// the size of which the people's bodies fit or do not. Each person, each ecology step, looks over those near her site and
// settles in the best that has room, near kin and friends, sometimes trying another; with none she makes do with what she
// can pile and prop. She and the others in it improve it as they can, one more thing at a time: a windbreak, bedding, a
// wall, a roof, a hearth: each only with the materials at that tile (wood, stone, fibre, thatch, clay) and the tools
// the world has (an edge to cut and fit, woven material to bind, a way to carry, fire). A place made over enough, or made
// from nothing, is a building, named for what it is made of. Sheltering takes the edge off exposure and off what hunts at
// night. Bounded engine posits; nothing is saved but what stands and who is where.
import { hash } from './library';
import type { NativeCivilization, NativePerson } from './native-civilization';
import { mapOf, LAYERS, WOODED, SCRUBBY, GRASSY, coverAt, type WorldMap } from './native-map';
import { hasAccess, hasEffect } from './native-ecology';
import { noteAct } from './native-works';
import { buildsFrom, usedAt, USE } from './native-uses';
import { TECH } from './native-technique';

export const SHELTER = { on: false, R: 14, RELIEF: 0.045, EXPLORE: 0.1, WORK: 0.06, BUILD: 0.3, JITTER: 3, Q_STEP: 0.08, EXPOSURE: 0.7, NIGHT: 0.5 };
export type ShelterKind = 'overhang' | 'cave' | 'hollow' | 'burrow' | 'thicket' | 'built' | 'workshop' | 'hall';
export interface Shelter { tq?: number; hq?: number; construction?: { at: number; technique: import('./native-technique').Tech; hearth?: import('./native-technique').Tech }; id: string; kind: ShelterKind; tx: number; ty: number; quality: number; room: number; opening: number; features: string[]; materials: string[]; by: string[]; since: number; owner?: string }
export interface Shelters { tick: number; at: Record<string, Shelter> }
export const cloneShelters = (s: Shelters | undefined): Shelters | undefined => s && { tick: s.tick, at: Object.fromEntries(Object.entries(s.at).map(([k, v]) => [k, { ...v, features: [...v.features], materials: [...v.materials], by: [...v.by], ...(v.construction ? { construction: { at: v.construction.at, technique: { ...v.construction.technique, form: { ...v.construction.technique.form } }, ...(v.construction.hearth ? { hearth: { ...v.construction.hearth, form: { ...v.construction.hearth.form } } } : {}) } } : {}) }])) };
const u = (...k: (string | number)[]) => (hash(k.join(':')) % 10000) / 10000;
// A natural hollow holds a household, not a people (engine posit): once families outgrow the rock they must raise walls of their own.
const BASE: Record<ShelterKind, { q: number; room: number }> = { overhang: { q: 0.5, room: 3 }, cave: { q: 0.7, room: 4 }, hollow: { q: 0.45, room: 2 }, burrow: { q: 0.4, room: 2 }, thicket: { q: 0.2, room: 2 }, built: { q: 0.3, room: 4 }, workshop: { q: 0.3, room: 0 }, hall: { q: 0.4, room: 0 } };
/** Structures raised for work or gathering, not for sleeping. */
export const isCivic = (s: Shelter) => s.kind === 'workshop' || s.kind === 'hall';
const KARST: Record<string, number> = { 'carbon-neutral': 1.5, 'evaporite-brine': 1.2, 'ferrous-alkaline': 0.6, 'silica-heavy': 0.5 };
const yieldOf = (w: NativeCivilization, part: string) => w.descent.tools.find(t => t.process.includes(part))?.values['yield'] ?? 0;
// Asked for every shelter every tick, and the lineage list is thousands long: found once per list.
const sizeMemo = new WeakMap<object, number>();
const mySize = (w: NativeCivilization) => { const ns = w.descent.radiation.nodes, hit = sizeMemo.get(ns); if (hit !== undefined) return hit; const v = ns.find(n => n.id === w.descent.radiation.sapientId)?.traits.size ?? 0.5; sizeMemo.set(ns, v); return v; };

/** Natural shelters near a tile, found once per world from the map's ground. */
const found = new WeakMap<object, Map<string, Shelter[]>>();
function naturalNear(w: NativeCivilization, m: WorldMap, tx: number, ty: number): Shelter[] {
  let per = found.get(m); if (!per) { per = new Map(); found.set(m, per); }
  const key = `${tx}:${ty}`, hit = per.get(key); if (hit) return hit;
  const out: Shelter[] = [], seed = w.descent.seed, regime = KARST[(w.descent.pav as { mineralPrecipitation?: string }).mineralPrecipitation ?? 'carbon-neutral'] ?? 1;
  for (let y = Math.max(1, ty - SHELTER.R); y <= Math.min(m.h - 2, ty + SHELTER.R); y++) for (let x = Math.max(1, tx - SHELTER.R); x <= Math.min(m.w - 2, tx + SHELTER.R); x++) {
    const i = y * m.w + x; if (m.sea[i] || m.river[i]) continue;
    const h = m.height[i]!, relief = Math.max(h - m.height[i - 1]!, h - m.height[i + 1]!, h - m.height[i - m.w]!, h - m.height[i + m.w]!), layer = LAYERS[m.strata[i]!]!, r = u(seed, 'shl', x, y), r2 = u(seed, 'shl2', x, y);
    let kind: ShelterKind | undefined;
    if ((layer === 'bedrock' || layer === 'orogen' || layer === 'ash') && relief > SHELTER.RELIEF) kind = r < 0.25 * regime * (layer === 'ash' ? 2 : 1) ? 'cave' : r < 0.55 ? 'overhang' : undefined;
    else if (WOODED.has(coverAt(m, i)) && r < 0.07) kind = 'hollow';
    else if ((layer === 'soil' || layer === 'clay') && relief > 0.03 && m.wet[i]! < 0.5 && r < 0.05 && yieldOf(w, 'separating') >= 0.2) kind = 'burrow';
    else if (SCRUBBY.has(coverAt(m, i)) && r < 0.04) kind = 'thicket';
    if (!kind) continue;
    out.push({ id: `shelter:${x}:${y}`, kind, tx: x, ty: y, quality: BASE[kind].q * (0.8 + 0.4 * r2), room: BASE[kind].room, opening: kind === 'cave' ? 0.6 + 0.4 * r2 : r2, features: [], materials: [], by: [], since: 0 });
  }
  per.set(key, out); return out;
}
/** How well a body of this size gets through the opening. */
const fits = (w: NativeCivilization, s: Shelter) => Math.max(0.05, Math.min(1, 1.25 - 1.5 * Math.abs(s.opening - Math.min(1, mySize(w) + 0.15))));
const dist = (s: { tx: number; ty: number }, tx: number, ty: number) => Math.hypot(s.tx - tx, s.ty - ty);

/** Materials at a tile, from what is there: wood where it is wooded, fibre and thatch where plants grow, stone and clay from the strata. */
export function materialsAt(m: WorldMap, tx: number, ty: number): string[] {
  const out = new Set<string>(); for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const x = tx + dx, y = ty + dy; if (x < 0 || y < 0 || x >= m.w || y >= m.h) continue; const i = y * m.w + x; if (m.sea[i]) continue; const c = coverAt(m, i), l = LAYERS[m.strata[i]!]!;
    if (WOODED.has(c)) out.add('wood'); if (GRASSY.has(c)) { out.add('thatch'); out.add('fibre'); } if (WOODED.has(c) || SCRUBBY.has(c)) out.add('brush'); if (l === 'bedrock' || l === 'orogen' || l === 'gravel') out.add('stone'); if (l === 'clay') out.add('clay'); }
  return [...out];
}
/** What a place's practices add to what the ground has: a plant whose sheets are kept for covering gives thatch where no grass grows, and so on (native-uses.ts). */
const withUses = (w: NativeCivilization, siteId: string, mats: string[]) => [...new Set([...mats, ...buildsFrom(w, siteId)])];
/** The next thing that can be done to a shelter, given what is at hand and what the world can do. */
export function nextFeature(w: NativeCivilization, s: Shelter, mats: string[]): { feature: string; uses: string[] } | undefined {
  const has = (f: string) => s.features.includes(f), edge = yieldOf(w, 'separating') >= 0.2, bind = yieldOf(w, 'interlaced') >= 0.2;
  if (!has('windbreak') && (mats.includes('brush') || mats.includes('stone'))) return { feature: 'windbreak', uses: [mats.includes('stone') ? 'stone' : 'brush'] };
  if (!has('bedding') && mats.includes('thatch')) return { feature: 'bedding', uses: ['thatch'] };
  if (!has('wall') && edge && (mats.includes('stone') || mats.includes('wood'))) return { feature: 'wall', uses: [mats.includes('stone') ? 'stone' : 'wood', ...(mats.includes('clay') && yieldOf(w, 'container') >= 0.2 ? ['clay'] : [])] };
  if (!has('roof') && bind && (mats.includes('thatch') || mats.includes('fibre')) && (edge || hasAccess(w, 'site:0', 'carry'))) return { feature: 'roof', uses: [mats.includes('thatch') ? 'thatch' : 'fibre', ...(mats.includes('wood') ? ['wood'] : [])] };
  if (!has('hearth') && mats.includes('stone') && s.by.some(id => { const p = w.people.find(x => x.id === id); return p && hasEffect(w, p.siteId, 'warmth'); })) return { feature: 'hearth', uses: ['stone'] };
  return undefined;
}
/** Freeze actual compatible builder practice only while a feature is made,
 * never on page load or because neighbours acquire a new technology. */
export function recordConstruction(s: Shelter, builders: readonly NativePerson[], tick: number) {
  const eligible = builders.flatMap(p => p.tech ?? []).filter(t => t.domain === 'dwell' && t.tick <= tick && s.materials.includes(t.material));
  const chosen = [...eligible].sort((a, b) => b.fit - a.fit || a.id.localeCompare(b.id))[0];
  const hearths = builders.flatMap(p => p.tech ?? []).filter(t => t.domain === 'hearth' && t.tick <= tick), hearth = [...hearths].sort((a, b) => b.fit - a.fit || a.id.localeCompare(b.id))[0];
  if (chosen) s.construction = { at: tick, technique: { ...chosen, form: { ...chosen.form } }, ...(hearth && s.features.includes('hearth') ? { hearth: { ...hearth, form: { ...hearth.form } } } : {}) };
}
/** What a place made over is called, from what it is made of. */
export const describeShelter = (s: Shelter) => {
  const work = s.features.find(f => f.startsWith('work:'))?.slice(5);
  const mats = s.materials.filter(x => x !== 'brush' && x !== 'fibre'), base = s.kind === 'built' ? 'house' : s.kind === 'workshop' ? `workshop${work ? ` for ${work}` : ''}` : s.kind === 'hall' ? 'gathering hall' : `${s.kind}`, made = s.features.includes('wall') ? `${mats.includes('stone') ? 'stone' : mats.includes('wood') ? 'timber' : 'earth'}-walled` : '', roof = s.features.includes('roof') ? `${mats.includes('thatch') ? 'thatch' : 'bound'}-roofed` : '';
  return [made, roof, base].filter(Boolean).join(' ');
};

export const homeOf = (w: NativeCivilization, p: NativePerson) => { const home = p.home ? w.shelters?.at[p.home] : undefined; return home && !isCivic(home) ? home : undefined; };
/** What sheltering does: how much of the exposure, and of what hunts at night, still reaches her. */
export const exposureLeft = (w: NativeCivilization, p: NativePerson) => { const s = SHELTER.on ? homeOf(w, p) : undefined; return s ? 1 - SHELTER.EXPOSURE * qualityOf(s) : 1; };
/** A shelter's quality with the worth of the way it was built added (native-technique.ts sets `tq`). */
export const qualityOf = (s: Shelter) => Math.min(0.95, s.quality + (s.tq ? TECH.GAIN * s.tq : 0) + (s.hq ? TECH.WARM * s.hq : 0));
export const nightLeft = (w: NativeCivilization, p: NativePerson) => { const s = SHELTER.on ? homeOf(w, p) : undefined; return s ? 1 - SHELTER.NIGHT * qualityOf(s) : 1; };

/** One ecology step: people settle, shelters are improved. */
export function stepShelter(w: NativeCivilization, tick: number) {
  if (!SHELTER.on || !w.sites.length) return;
  const m = mapOf(w), sh = (w.shelters ??= { tick, at: {} }); sh.tick = tick;
  const alive = w.people.filter(p => p.diedAt === undefined), occ = (id: string) => alive.filter(p => p.home === id).length;
  for (const p of alive) {
    const site = m.sites.find(s => s.id === p.siteId); if (!site) continue;
    const cur = homeOf(w, p); if (cur && cur.quality >= 0.25 && occ(cur.id) <= cur.room && u(w.descent.seed, 'stay', p.id, tick) > SHELTER.EXPLORE) continue;
    const cands = [...naturalNear(w, m, site.tx, site.ty), ...Object.values(sh.at).filter(s => !isCivic(s) && dist(s, site.tx, site.ty) <= SHELTER.R)];
    const score = (s: Shelter) => { const have = sh.at[s.id] ?? s, kin = alive.filter(q => q.home === s.id && q.id !== p.id && ((w.affinity?.[`${p.id}>${q.id}`] ?? 0) > 0.2 || q.parentIds?.includes(p.id) || p.parentIds?.includes(q.id))).length; return (have.quality * fits(w, s)) - 0.02 * dist(s, site.tx, site.ty) + 0.08 * Math.min(2, kin) - (occ(s.id) >= s.room ? 1 : 0); };
    const ranked = cands.sort((a, b) => score(b) - score(a)), pick = u(w.descent.seed, 'try', p.id, tick) < SHELTER.EXPLORE ? ranked[Math.floor(u(w.descent.seed, 'tryi', p.id, tick) * Math.min(ranked.length, 4))] : ranked[0];
    // Crowded or poor: where the best she can find is full or draughty, she may make her own beside it, if there is something to make it of; the more edge and binding the people have, the likelier.
    const mats = withUses(w, site.id, materialsAt(m, site.tx, site.ty)), have = pick ? (sh.at[pick.id] ?? pick) : undefined, crowded = !have || occ(have.id) >= have.room || have.quality < 0.4;
    const hands = 0.35 + 0.35 * Math.min(1, yieldOf(w, 'separating') / 0.4) + 0.3 * Math.min(1, yieldOf(w, 'interlaced') / 0.4);
    if (pick && score(pick) > 0.1 && !(crowded && mats.length && u(w.descent.seed, 'bld', p.id, tick) < SHELTER.BUILD * hands)) { const s = (sh.at[pick.id] ??= { ...pick, since: tick }); p.home = s.id; if (!s.by.includes(p.id)) s.by.push(p.id); continue; }
    // Nothing fit to settle in, or nothing with room: she piles and props what she can, a little way off, so a settlement spreads over the ground.
    if (!mats.length || (!crowded && u(w.descent.seed, 'mk', p.id, tick) > 0.3)) continue;
    const jx = Math.round((u(w.descent.seed, 'jx', p.id, tick) - 0.5) * 2 * SHELTER.JITTER), jy = Math.round((u(w.descent.seed, 'jy', p.id, tick) - 0.5) * 2 * SHELTER.JITTER), bx = Math.max(1, Math.min(m.w - 2, site.tx + jx)), by = Math.max(1, Math.min(m.h - 2, site.ty + jy));
    if (m.sea[by * m.w + bx] || m.river[by * m.w + bx]) continue;
    const id = `shelter:built:${p.id}:${tick}`; sh.at[id] = { owner: p.id, id, kind: 'built', tx: bx, ty: by, quality: BASE.built.q, room: BASE.built.room, opening: Math.min(1, mySize(w) + 0.1), features: [], materials: [], by: [p.id], since: tick }; p.home = id; noteAct(p, 'build');
  }
  // Improve what is occupied.
  for (const s of Object.values(sh.at)) {
    if (isCivic(s)) continue;
    const here = alive.filter(p => p.home === s.id); if (!here.length || u(w.descent.seed, 'wk', s.id, tick) > SHELTER.WORK * here.length) continue;
    const siteId = here[0]?.siteId; if (!siteId) continue;
    const ground = materialsAt(m, s.tx, s.ty), f = nextFeature(w, s, withUses(w, siteId, ground)); if (!f) continue;
    // What the ground lacks and the place's practices supply is named for the body it came from.
    const given = f.uses.map(g => { const own = ground.includes(g) ? undefined : usedAt(w, siteId).find(x => USE[x.use].builds === g); return own ? { g, tok: own.token, say: `${g} (the ${own.use} of ${own.ref})` } : { g, tok: undefined, say: g }; });
    s.features.push(f.feature); for (const x of f.uses) if (!s.materials.includes(x)) s.materials.push(x); for (const x of given) if (x.tok && !s.materials.includes(x.tok)) s.materials.push(x.tok); s.quality = Math.min(0.95, s.quality + SHELTER.Q_STEP); const grow = s.kind === 'built' ? 2 : 1; if (f.feature === 'wall') s.room += grow; if (f.feature === 'roof') s.room += grow;
    recordConstruction(s, here, tick);
    w.records.push({ id: `${s.id}:${f.feature}`, parents: [s.id, ...here.map(p => p.id), ...(s.construction?.at === tick ? [s.construction.technique.id] : [])], step: tick, domain: 'usage', process: `${f.feature} made at a ${s.kind} shelter`, parts: ['tether', 'compartment'], values: { quality: s.quality }, reason: `Made from ${given.map(x => x.say).join(' and ')} at hand.` });
  }
  for (const s of Object.values(sh.at)) if (!isCivic(s)) s.by = s.by.filter(id => alive.some(p => p.id === id && p.home === s.id));
}
/** A workshop or hall raised on cleared ground near a settlement by those who share its work: walls and roof from what is at hand, set a little off from the homes so a village spreads. Nothing sleeps in it. */
export function raiseCivic(w: NativeCivilization, kind: 'workshop' | 'hall', siteId: string, purpose: string, by: string[], tick: number): Shelter | undefined {
  if (!SHELTER.on) return undefined;
  const m = mapOf(w), site = m.sites.find(x => x.id === siteId), sh = (w.shelters ??= { tick, at: {} }); if (!site) return undefined;
  const id = `shelter:${kind}:${siteId}:${purpose}`; if (sh.at[id]) return sh.at[id];
  for (let k = 0; k < 12; k++) {
    const jx = Math.round((u(w.descent.seed, 'cvx', id, k) - 0.5) * 2 * (SHELTER.JITTER + 1)), jy = Math.round((u(w.descent.seed, 'cvy', id, k) - 0.5) * 2 * (SHELTER.JITTER + 1)), x = Math.max(1, Math.min(m.w - 2, site.tx + jx)), y = Math.max(1, Math.min(m.h - 2, site.ty + jy)), i = y * m.w + x;
    if (m.sea[i] || m.river[i] || Object.values(sh.at).some(o => o.tx === x && o.ty === y)) continue;
    const mats = materialsAt(m, x, y), wall = mats.includes('stone') ? 'stone' : mats.includes('wood') ? 'wood' : mats.includes('clay') ? 'clay' : undefined, roof = mats.includes('thatch') ? 'thatch' : mats.includes('wood') ? 'wood' : undefined;
    const features = [...(wall ? ['wall'] : []), ...(roof ? ['roof'] : []), `work:${purpose}`];
    const building: Shelter = { id, kind, tx: x, ty: y, quality: BASE[kind].q + (wall ? 0.2 : 0) + (roof ? 0.2 : 0), room: 0, opening: 1, features, materials: [wall, roof].filter((v): v is string => !!v), by: [...by], since: tick };
    recordConstruction(building, w.people.filter(p => by.includes(p.id)), tick);
    return (sh.at[id] = building);
  }
  return undefined;
}
export function shelterReport(w: NativeCivilization) {
  const sh = w.shelters?.at ?? {}, all = Object.values(sh), alive = w.people.filter(p => p.diedAt === undefined), housed = alive.filter(p => p.home && sh[p.home]).length, kinds: Record<string, number> = {}, feats: Record<string, number> = {};
  for (const s of all) { if (!alive.some(p => p.home === s.id)) continue; const k = describeShelter(s); kinds[k] = (kinds[k] ?? 0) + 1; for (const f of s.features) feats[f] = (feats[f] ?? 0) + 1; }
  return { people: alive.length, housed, inUse: Object.keys(kinds).length ? Object.values(kinds).reduce((a, b) => a + b, 0) : 0, kinds, features: feats, meanQuality: +(all.length ? all.reduce((a, s) => a + s.quality, 0) / all.length : 0).toFixed(2) };
}
