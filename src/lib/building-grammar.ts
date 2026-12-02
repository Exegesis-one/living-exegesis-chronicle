import type { NativeCivilization } from './native-civilization';
import type { Shelter } from './native-shelter';
import type { Tech } from './native-technique';
import { wealthOf } from './native-property';

export interface BuildingGrounds {
  problems: Readonly<Record<string, number>>;
  techniques: readonly Tech[];
  atTick?: number;
  /** tech id -> the first practice it descends from (techRoots): who learned the method from whom, so a tradition has an identity */
  roots?: Readonly<Record<string, string>>;
  /** the household's standing among those who have homes (0 poorest .. 1 richest), read from what its people hold: it picks the better or worse of the materials at hand and how much is spent on show */
  wealth?: number;
}
export interface BuildingGrammar {
  wall: string | undefined;
  covering: string | undefined;
  mass: 'straight' | 'battered' | 'rounded';
  roof: 'gable' | 'swept' | 'flat' | 'dome';
  frame: 'plain' | 'bracketed' | 'woven';
  foundation: 'low' | 'piers' | 'plinth';
  tiers: number;
  thickness: number;
  sources: string[];
  reasons: string[];
  /** the builders' own continuous practice: wall thickness, roof pitch, how far the floor is raised (0..1) */
  form: { thick: number; pitch: number; raise: number };
  method: string | undefined;
  /** the first practice this one descends from; empty if none was held */
  lineage: string;
  /** the builders' way of keeping fire (open, pit, ring, flue, bank), from what they held when the hearth was made */
  hearth: string | undefined;
  /** -1 made do with the cheapest at hand, 0 ordinary, 1 chose the better */
  grade: -1 | 0 | 1;
  /** how much was spent on show (0 none .. 3) */
  ornament: number;
}

/** A read-time structural interpretation, never a claim that a historical
 * builder invented an Earth style. No seed roll, age unlock or new material.
 * Only compatible practice held by builders before construction can qualify. */
export function buildingGrammar(s: Shelter, features: readonly string[], grounds?: BuildingGrounds): BuildingGrammar {
  const has = (m: string) => s.materials.includes(m);
  const grade = grounds?.wealth === undefined ? 0 : grounds.wealth < 0.3 ? -1 : grounds.wealth > 0.7 ? 1 : 0;
  const wall = (grade < 0 ? ['earth', 'reed', 'fibre', 'brush', 'snow', 'wood', 'clay', 'stone'] : ['stone', 'wood', 'clay', 'earth', 'snow', 'reed', 'fibre', 'brush']).find(has);
  const covering = features.includes('roof') ? (grade < 0 ? ['hide', 'fibre', 'reed', 'thatch', 'snow', 'wood', 'clay', 'stone'] : grade > 0 ? ['clay', 'stone', 'wood', 'thatch', 'reed', 'fibre', 'hide', 'snow'] : ['thatch', 'fibre', 'hide', 'reed', 'wood', 'clay', 'stone', 'snow']).find(has) : undefined;
  const recorded = s.construction;
  const at = grounds?.atTick ?? Infinity;
  const eligible = (grounds?.techniques ?? []).filter(t => t.domain === 'dwell' && t.tick <= Math.min(s.since, at) && has(t.material));
  const frozen = recorded && recorded.at <= at && recorded.technique.domain === 'dwell' && recorded.technique.tick <= recorded.at && has(recorded.technique.material) ? recorded.technique : undefined;
  const tech = frozen ?? [...eligible].sort((a, b) => b.tick - a.tick || a.id.localeCompare(b.id))[0];
  const hearthTech = features.includes('hearth') ? (recorded?.hearth && recorded.at <= at ? recorded.hearth : (grounds?.techniques ?? []).filter(t => t.domain === 'hearth' && t.tick <= Math.min(s.since, at)).sort((a, b) => b.fit - a.fit || a.id.localeCompare(b.id))[0]) : undefined;
  const p = grounds?.problems ?? {}, wet = p['wet'] ?? 0, cold = p['cold'] ?? 0, wind = p['wind'] ?? 0, flood = p['flood'] ?? 0;
  const thick = tech?.form['thick'] ?? .5, pitch = tech?.form['pitch'] ?? .5, raise = tech?.form['raise'] ?? 0;
  const solid = has('stone') || has('clay') || has('earth') || has('snow');
  const post = has('wood') && tech?.method === 'post', packed = solid && tech?.method === 'pack';
  const woven = tech?.method === 'weave' && (has('fibre') || has('reed') || has('thatch'));
  const vaulted = solid && tech?.method === 'stack' && thick > .65 && pitch < .45;
  const mass = packed && thick > .65 ? 'rounded' : solid && thick > .65 && (wind > .5 || cold > .5) ? 'battered' : 'straight';
  const roof = vaulted ? 'dome' : post && wet > .55 && pitch > .55 ? 'swept' : solid && !!tech && pitch < .3 && wet < .45 ? 'flat' : 'gable';
  const foundation = raise > .6 && flood > .45 ? has('wood') && post ? 'piers' : solid ? 'plinth' : 'low' : 'low';
  const frame = post && (tech?.gen ?? 0) > 1 ? 'bracketed' : woven ? 'woven' : 'plain';
  const tiers = roof === 'swept' && frame === 'bracketed' && s.kind === 'hall' ? 2 : 1;
  return { wall, covering, mass, roof, frame, foundation, tiers, thickness: thick, form: { thick, pitch, raise }, method: tech?.method, hearth: hearthTech?.method, grade, ornament: Math.max(grade > 0 ? 1 + ((grounds?.wealth ?? 0) > 0.9 ? 1 : 0) + (s.room >= 6 ? 1 : 0) : 0, Math.round(((tech as { show?: number } | undefined)?.show ?? 0) * 3)), lineage: tech ? (grounds?.roots?.[tech.id] ?? tech.from ?? tech.id) : '',
    sources: [s.id, ...s.materials.filter(m => m.includes(':')), ...(tech ? [tech.id] : [])],
    reasons: [wall ? `Recorded ${wall} walls.` : 'No recorded wall substance.',
      ...(tech ? [`Builder-held ${tech.method} practice ${tech.id}, recorded at ${tech.tick} before construction work ${frozen ? recorded?.at : s.since}.`] : ['No compatible pre-construction practice retained; conservative elevation.']),
      ...(roof === 'swept' ? ['Pitched timber construction sheds local rain through extended eaves.'] : []),
      ...(mass === 'battered' ? ['Thick recorded construction meets local cold or wind.'] : []),
      ...(mass === 'rounded' ? ['Thick packed material permits a continuous rounded envelope; no machinery or pressure hull implied.'] : []),
      ...(foundation !== 'low' ? ['Recorded raised form meets local flooding.'] : [])] };
}

/** No unrelated neighbour's skills, later technology or invented early choices. */
export function builderTechniques(w: NativeCivilization, s: Shelter): Tech[] {
  const builders = new Set([...s.by, ...(s.owner ? [s.owner] : [])]);
  return w.people.filter(p => builders.has(p.id)).flatMap(p => p.tech ?? []);
}
const ROOTS = new WeakMap<object, Record<string, string>>();
/** For every practice anyone holds, the first practice it descends from (following `from`): the identity of a building tradition. */
export function techRoots(w: NativeCivilization): Record<string, string> {
  const hit = ROOTS.get(w); if (hit) return hit;
  const from = new Map<string, string | undefined>(); for (const p of w.people) for (const t of p.tech ?? []) from.set(t.id, t.from);
  const out: Record<string, string> = {}, root = (id: string): string => { let cur = id, n = 0; while (n++ < 64) { const f = from.get(cur); if (!f || !from.has(f)) break; cur = f; } return cur; };
  for (const id of from.keys()) out[id] = root(id);
  ROOTS.set(w, out); return out;
}

const WEALTH = new WeakMap<object, Record<string, number>>();
/** Each home's standing among homes (0..1), from what those who live in it hold (store, worked things, houses owned). Read-time: nothing is assigned. */
export function homeWealth(w: NativeCivilization): Record<string, number> {
  const hit = WEALTH.get(w); if (hit) return hit;
  const sums: Record<string, number> = {}, live = w.people.filter(p => p.diedAt === undefined);
  for (const p of live) if (p.home && w.shelters?.at[p.home]) sums[p.home] = (sums[p.home] ?? 0) + wealthOf(w, p);
  const ids = Object.keys(sums).sort((a, b) => sums[a]! - sums[b]! || a.localeCompare(b)), out: Record<string, number> = {};
  ids.forEach((id, i) => { out[id] = ids.length > 1 ? i / (ids.length - 1) : 0.5; });
  WEALTH.set(w, out); return out;
}
