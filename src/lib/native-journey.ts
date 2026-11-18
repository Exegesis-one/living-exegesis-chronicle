// A life as it went: where each person was, what they first took in at each place, and how the way they take the world in changed.
// Three plain logs are kept as it happens (nothing is reconstructed after the fact):
//   trail    each time they were somewhere new: [tick, site]
//   firsts   each time they first sensed a thing at a place: [tick, site, thing]  (the knots; a thing met again at the same place is not a new knot)
//   lensLog  the nine facets of the lens, as whole hundredths, sampled every LENS_EVERY ticks: [tick, ...facets]
// `journeyOf` lays these beside the contacts, wounds, warnings and lessons already on record, so a reader can see everything a person could
// speak of from a given moment, and `citable` marks which of those a telling can actually point to.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { LENS_FACETS, lensOf } from './native-inner';
import { caredFor } from './native-musing';
import { eventText } from './native-things';

export const JOURNEY = { on: false, LENS_EVERY: 128, MAX_FIRSTS: 1200 };
export type Trail = [number, string, string?][]; export type First = [number, string, string]; export type LensSample = number[];

/** Why a person is about to change where they live, noted by whatever moved them and read the next time the trail is kept. */
const MOVED = new WeakMap<NativePerson, string>();
export const noteMove = (p: NativePerson, why: string) => { if (JOURNEY.on) MOVED.set(p, why); };
/** Once per contact: note where everyone is, and sample the lens of anyone who is due. */
export function journeyStep(w: NativeCivilization) {
  if (!JOURNEY.on) return;
  for (const p of w.people) {
    if (p.diedAt !== undefined) continue;
    const trail = (p.trail ??= []); if (!trail.length || trail[trail.length - 1]![1] !== p.siteId) { const why = MOVED.get(p); MOVED.delete(p); trail.push(why ? [w.ticks, p.siteId, why] : [w.ticks, p.siteId]); }
    const log = (p.lensLog ??= []), last = log[log.length - 1];
    if (!last || w.ticks - last[0]! >= JOURNEY.LENS_EVERY) { const l = lensOf(w, p); log.push([w.ticks, ...LENS_FACETS.map(f => Math.round(l[f] * 100))]); }
  }
}
/** Called when a person senses a thing at a place for the first time. */
export function noteFirst(w: NativeCivilization, p: NativePerson, site: string, thing: string) {
  if (!JOURNEY.on) return; const f = (p.firsts ??= []); if (f.length < JOURNEY.MAX_FIRSTS) f.push([w.ticks, site, thing]);
}

export type KnotKind = 'sensed' | 'contact' | 'witnessed' | 'wound' | 'warned' | 'recalled' | 'deed' | 'grievance' | 'craft' | 'other';
export interface Knot { t: number; site: string; kind: KnotKind; ref: string; other?: string; value?: number; id: string; /** A telling this person could give can point to it. */ citable: boolean; /** Why they were there, where the engine recorded it. */ why?: string; /** Who sent them, when that was why. */ by?: string; /** What happened, in words, where the record is of a thing's life. */ text?: string }
export interface Journey { path: { t: number; site: string; visit?: boolean; why?: string }[]; knots: Knot[]; lens: { t: number; v: Record<string, number> }[]; ends: number }

const KIND: Record<string, KnotKind> = { witness: 'witnessed', wound: 'wound', warn: 'warned', recall: 'recalled', deed: 'deed', grievance: 'grievance', craft: 'craft' };
export function journeyOf(w: NativeCivilization, p: NativePerson): Journey {
  const path: Journey['path'] = (p.trail ?? []).map(([t, site, why]) => ({ t, site, ...(why ? { why } : {}) }));
  const siteAt = (t: number) => { let s = path[0]?.site ?? p.siteId; for (const x of path) { if (x.t <= t) s = x.site; else break; } return s; };
  for (const e of w.episodes) if (e.actor === p.id && e.visitSiteId && e.visitSiteId !== siteAt(e.tick)) path.push({ t: e.tick, site: e.visitSiteId, visit: true, ...(e.visitWhy ? { why: e.visitWhy } : {}) });
  path.sort((a, b) => a.t - b.t);
  const knots: Knot[] = [];
  // A telling can point to: the contacts they hold stories of, what those were about, and the things their own life turns on (what they would be asked of first).
  const cited = new Set<string>([...p.stories.map(s => s.episodeId), ...p.stories.map(s => s.referent ?? w.episodes.find(e => e.id === s.episodeId)?.referent ?? ''), ...caredFor(p, 8, w)]);
  for (const [t, site, thing] of p.firsts ?? []) knots.push({ t, site, kind: 'sensed', ref: thing, id: `first:${thing}:${site}:${t}`, citable: cited.has(thing) });
  for (const e of w.episodes) if (e.actor === p.id || e.listener === p.id) knots.push({ t: e.tick, site: e.siteId ?? e.visitSiteId ?? siteAt(e.tick), kind: 'contact', ref: e.referent, other: e.actor === p.id ? e.listener : e.actor, value: e.success ? 1 : 0, id: e.id, citable: cited.has(e.id), ...(e.visitWhy && e.actor === p.id ? { why: e.visitWhy, ...(e.visitWhy === 'sent' && e.visitRef ? { by: e.visitRef } : {}) } : {}) });
  for (const l of w.lifeEvents ?? []) if (l.personId === p.id) knots.push({ t: l.tick, site: l.siteId ?? siteAt(l.tick), kind: KIND[l.kind] ?? 'other', ref: l.ref ?? '', ...(l.other ? { other: l.other } : {}), value: l.value, id: l.id, citable: !!l.ref && cited.has(l.ref) });
  // What they built or devised: practices that came into use at a place by their hand, and the shelters they raised.
  for (const [site, se] of Object.entries(w.eco?.sites ?? {})) for (const a of se.access) if (a.by === p.id) knots.push({ t: a.tick, site, kind: 'craft', ref: `skill:${a.kind}`, id: `made:${a.kind}:${site}`, citable: cited.has(`skill:${a.kind}`) });
  for (const [site, sh] of Object.entries(w.shelters?.at ?? {})) if (sh.by.includes(p.id)) knots.push({ t: sh.since, site, kind: 'craft', ref: `shelter:${sh.kind}`, id: `shelter:${site}`, citable: false });
  // Craft handed on: what they learned and from whom, and what they passed to others (native-craft.ts writes each when it happens).
  const HOW: Record<string, string> = { raised: 'raised into it by', worked: 'worked it out beside', shown: 'was shown by', told: 'heard how from' };
  const pname = (id: string) => id === p.id ? 'I' : (w.people.find(q => q.id === id)?.name ?? 'someone');
  for (const [k, l] of Object.entries(p.learnt ?? {})) if (l.how !== 'devised') knots.push({ t: l.tick, site: siteAt(l.tick), kind: 'craft', ref: `skill:${k}`, id: `learnt:${k}:${l.tick}`, citable: cited.has(`skill:${k}`), ...(l.from ? { other: l.from } : {}), text: `${l.from ? `${HOW[l.how] ?? 'learned from'} ${pname(l.from)}: ` : ''}${k} (learned)` });
  for (const q of w.people) for (const [k, l] of Object.entries(q.learnt ?? {})) if (l.from === p.id && l.how !== 'told') knots.push({ t: l.tick, site: siteAt(l.tick), kind: 'craft', ref: `skill:${k}`, id: `taught:${k}:${q.id}`, citable: false, other: q.id, text: `${k}: passed to ${pname(q.id)} (${l.how === 'raised' ? 'raised into it' : l.how === 'shown' ? 'shown' : 'worked beside'})` });
  // The lives of things they took a part in: each event on a thing they handled, as it was written when it happened.
  const nm = (id: string) => id === p.id ? 'I' : (w.people.find(q => q.id === id)?.name ?? 'someone');
  for (const th of w.things ?? []) for (const e of th.log) if (e.by === p.id || e.to === p.id) knots.push({ t: e.tick, site: e.site, kind: 'craft', ref: th.ref, id: `${th.id}:${e.tick}:${e.kind}`, citable: false, ...(e.to ? { other: e.to === p.id ? e.by : e.to } : {}), text: `${eventText(w, th, e, nm)} (${th.label})` });
  knots.sort((a, b) => a.t - b.t || (a.id < b.id ? -1 : 1));
  const lens = (p.lensLog ?? []).map(s => ({ t: s[0]!, v: Object.fromEntries(LENS_FACETS.map((f, i) => [f, (s[i + 1] ?? 0) / 100])) }));
  return { path, knots, lens, ends: p.diedAt ?? w.ticks };
}
