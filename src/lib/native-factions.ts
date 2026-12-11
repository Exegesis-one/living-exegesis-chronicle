// Lasting factions (default off, `FAC.on`; needs EDGE.on). A faction is not assigned to anyone. It begins where a coalition has acted together against a taker (native-edges.ts, the sanction), with the one the
// wronged hold in highest regard as its first leader (Boehm 1999, reverse dominance; Wolf 1966, Bailey 1969, followings round a patron). After that: (1) a person without a side joins the faction whose members at her
// place she holds in the best regard, the more readily the larger it is (bandwagon: Henrich & Gil-White 2001, prestige and copying the many); (2) a child takes a parent's side (descent: Barth 1969 on groups kept up by
// recruitment and inheritance, not by blood alone); (3) one whose regard has come to rest more with another faction's people than her own may change sides, rarely; (4) two factions whose leaders hold each other
// in regard fold into one, the smaller into the larger (alliance and amalgamation: Carneiro 1970 on chiefdoms growing by absorption). Size is counted two ways: those alive now, and everyone who has ever belonged. Rates are
// this engine's posits.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { hash } from './library';
import { juvenile } from './native-grammar';

export const FAC = { on: false, EVERY: 40, JOIN: 0.15, SWITCH: 0.12, MARGIN: 0.15, INHERIT: 0.85, BANDWAGON: 0.35, MERGE: 0.3, ADULT: 200, SPLIT: 10, SPLITP: 0.3, DISSENT: 0.1, COOL: 400, QUORUM: 3 };
export interface Faction { id: string; name: string; founder: string; leader: string; born: number; ever: string[]; mergedInto?: string; absorbed: string[]; ended?: number; sites: string[]; cool?: number }
export const FSTATS = { founded: 0, joined: 0, inherited: 0, switched: 0, merged: 0, split: 0 };
const u = (w: NativeCivilization, ...k: (string | number)[]) => (hash(`${w.descent.seed}:fac:${k.join(':')}`) % 100000) / 100000;
const aff = (w: NativeCivilization, a: string, b: string) => (w.affinity ?? {})[`${a}>${b}`] ?? 0;
const facs = (w: NativeCivilization) => (w.factions ??= {});
const add = (f: Faction, p: NativePerson) => { p.side = f.id; if (!f.ever.includes(p.id)) f.ever.push(p.id); if (!f.sites.includes(p.siteId)) f.sites.push(p.siteId); };
/** A coalition has acted together: it founds a faction round its leader, or swells the leader's own. */
export function foundFromCoalition(w: NativeCivilization, lead: NativePerson, backers: NativePerson[], tick: number) {
  if (!FAC.on) return; const F = facs(w); let f = lead.side ? F[lead.side] : undefined;
  if (!f || f.mergedInto) { f = { id: `faction:${Object.keys(F).length + 1}`, name: `${lead.name ?? lead.id}'s following`, founder: lead.id, leader: lead.id, born: tick, ever: [], absorbed: [], sites: [] }; F[f.id] = f; add(f, lead); FSTATS.founded++; }
  for (const q of backers) if (!q.side) { add(f, q); FSTATS.joined++; }
}
const root = (F: Record<string, Faction>, id: string): string => { let r = id; while (F[r]?.mergedInto) r = F[r]!.mergedInto!; return r; };
export function stepFactions(w: NativeCivilization, tick: number) {
  if (!FAC.on || tick % FAC.EVERY) return; const F = facs(w), live = w.people.filter(p => p.diedAt === undefined && !juvenile(p, tick)), by = new Map(w.people.map(p => [p.id, p]));
  for (const p of w.people) if (p.side && F[p.side]?.mergedInto) p.side = root(F, p.side);
  const alive = new Map<string, NativePerson[]>(); for (const p of live) if (p.side) (alive.get(p.side) ?? alive.set(p.side, []).get(p.side)!).push(p);
  const here = (p: NativePerson, f: string) => (alive.get(f) ?? []).filter(q => q.id !== p.id && q.siteId === p.siteId);
  const sum = (p: NativePerson, f: string) => here(p, f).reduce((t, q) => t + aff(w, p.id, q.id), 0);
  const open = Object.values(F).filter(f => !f.mergedInto && (alive.get(f.id)?.length ?? 0) > 0);
  // descent and joining
  for (const p of live) { if (p.side) continue;
    const par = (p.parentIds ?? []).map(i => by.get(i)).filter((x): x is NativePerson => !!x && !!x.side).map(x => root(F, x.side!));
    if (par.length && u(w, 'inh', p.id) < FAC.INHERIT) { const f = F[par[Math.floor(u(w, 'ip', p.id) * par.length)]!]; if (f) { add(f, p); FSTATS.inherited++; continue; } }
    let best: Faction | undefined, bs = FAC.JOIN; for (const f of open) { const s = sum(p, f.id) * (1 + FAC.BANDWAGON * Math.log(1 + (alive.get(f.id)?.length ?? 0))); if (s > bs) { bs = s; best = f; } }
    if (best) { add(best, p); FSTATS.joined++; } }
  // a child grown up keeps what she was born into; changing sides is for those whose regard has moved
  for (const p of live) { if (!p.side || u(w, 'sw', p.id, tick) > FAC.SWITCH) continue; const own = sum(p, p.side); let best: Faction | undefined, bs = own + FAC.MARGIN; for (const f of open) if (f.id !== p.side) { const s = sum(p, f.id); if (s > bs) { bs = s; best = f; } } if (best) { add(best, p); FSTATS.switched++; } }
  // leaders: the member held in the highest regard by the rest; then amalgamation
  for (const f of open) { const m = alive.get(f.id) ?? []; if (m.length) f.leader = m.reduce((x, y) => (m.reduce((t, q) => t + aff(w, q.id, y.id), 0) > m.reduce((t, q) => t + aff(w, q.id, x.id), 0) ? y : x)).id; }
  // fission: where a faction is large and some of its people hold its leader in less regard than they hold the rest of it, enough of them together break away under the one they hold highest (Kopytoff 1987; Bailey 1969)
  for (const f of open) { const m = alive.get(f.id) ?? []; if (m.length < FAC.SPLIT || tick < (f.cool ?? 0) || u(w, 'sp', f.id, tick) > FAC.SPLITP) continue;
    const rest = (p: NativePerson) => { const o = m.filter(q => q.id !== p.id && q.id !== f.leader); return o.length ? o.reduce((t, q) => t + aff(w, p.id, q.id), 0) / o.length : 0; };
    const dis = m.filter(p => p.id !== f.leader && aff(w, p.id, f.leader) < rest(p) - FAC.DISSENT); if (dis.length < FAC.QUORUM) continue;
    const lead = dis.reduce((x, y) => (dis.reduce((t, q) => t + aff(w, q.id, y.id), 0) > dis.reduce((t, q) => t + aff(w, q.id, x.id), 0) ? y : x)), nf: Faction = { id: `faction:${Object.keys(F).length + 1}`, name: `${lead.name ?? lead.id}'s following`, founder: lead.id, leader: lead.id, born: tick, ever: [], absorbed: [], sites: [] };
    F[nf.id] = nf; f.cool = tick + FAC.COOL; for (const p of dis) add(nf, p); FSTATS.split++; FSTATS.founded++; }
  const ord = [...open].sort((a, b) => (alive.get(b.id)?.length ?? 0) - (alive.get(a.id)?.length ?? 0));
  for (let i = 0; i < ord.length; i++) for (let j = ord.length - 1; j > i; j--) { const A = ord[i]!, B = ord[j]!; if (A.mergedInto || B.mergedInto) continue; if (aff(w, A.leader, B.leader) > FAC.MERGE && aff(w, B.leader, A.leader) > FAC.MERGE) { B.mergedInto = A.id; B.ended = tick; A.absorbed.push(B.id); for (const id of B.ever) if (!A.ever.includes(id)) A.ever.push(id); for (const s of B.sites) if (!A.sites.includes(s)) A.sites.push(s); FSTATS.merged++; for (const p of alive.get(B.id) ?? []) p.side = A.id; } }
}
