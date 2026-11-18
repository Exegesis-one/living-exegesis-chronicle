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

export const JOURNEY = { on: false, LENS_EVERY: 128, MAX_FIRSTS: 1200 };
export type Trail = [number, string][]; export type First = [number, string, string]; export type LensSample = number[];

/** Once per contact: note where everyone is, and sample the lens of anyone who is due. */
export function journeyStep(w: NativeCivilization) {
  if (!JOURNEY.on) return;
  for (const p of w.people) {
    if (p.diedAt !== undefined) continue;
    const trail = (p.trail ??= []); if (!trail.length || trail[trail.length - 1]![1] !== p.siteId) trail.push([w.ticks, p.siteId]);
    const log = (p.lensLog ??= []), last = log[log.length - 1];
    if (!last || w.ticks - last[0]! >= JOURNEY.LENS_EVERY) { const l = lensOf(w, p); log.push([w.ticks, ...LENS_FACETS.map(f => Math.round(l[f] * 100))]); }
  }
}
/** Called when a person senses a thing at a place for the first time. */
export function noteFirst(w: NativeCivilization, p: NativePerson, site: string, thing: string) {
  if (!JOURNEY.on) return; const f = (p.firsts ??= []); if (f.length < JOURNEY.MAX_FIRSTS) f.push([w.ticks, site, thing]);
}

export type KnotKind = 'sensed' | 'contact' | 'witnessed' | 'wound' | 'warned' | 'recalled' | 'deed' | 'grievance' | 'craft' | 'other';
export interface Knot { t: number; site: string; kind: KnotKind; ref: string; other?: string; value?: number; id: string; /** A telling this person could give can point to it. */ citable: boolean }
export interface Journey { path: { t: number; site: string; visit?: boolean }[]; knots: Knot[]; lens: { t: number; v: Record<string, number> }[]; ends: number }

const KIND: Record<string, KnotKind> = { witness: 'witnessed', wound: 'wound', warn: 'warned', recall: 'recalled', deed: 'deed', grievance: 'grievance', craft: 'craft' };
export function journeyOf(w: NativeCivilization, p: NativePerson): Journey {
  const path: Journey['path'] = (p.trail ?? []).map(([t, site]) => ({ t, site }));
  const siteAt = (t: number) => { let s = path[0]?.site ?? p.siteId; for (const x of path) { if (x.t <= t) s = x.site; else break; } return s; };
  for (const e of w.episodes) if (e.actor === p.id && e.visitSiteId && e.visitSiteId !== siteAt(e.tick)) path.push({ t: e.tick, site: e.visitSiteId, visit: true });
  path.sort((a, b) => a.t - b.t);
  const knots: Knot[] = [];
  // A telling can point to: the contacts they hold stories of, what those were about, and the things their own life turns on (what they would be asked of first).
  const cited = new Set<string>([...p.stories.map(s => s.episodeId), ...p.stories.map(s => s.referent ?? w.episodes.find(e => e.id === s.episodeId)?.referent ?? ''), ...caredFor(p, 8, w)]);
  for (const [t, site, thing] of p.firsts ?? []) knots.push({ t, site, kind: 'sensed', ref: thing, id: `first:${thing}:${site}:${t}`, citable: cited.has(thing) });
  for (const e of w.episodes) if (e.actor === p.id || e.listener === p.id) knots.push({ t: e.tick, site: e.siteId ?? e.visitSiteId ?? siteAt(e.tick), kind: 'contact', ref: e.referent, other: e.actor === p.id ? e.listener : e.actor, value: e.success ? 1 : 0, id: e.id, citable: cited.has(e.id) });
  for (const l of w.lifeEvents ?? []) if (l.personId === p.id) knots.push({ t: l.tick, site: l.siteId ?? siteAt(l.tick), kind: KIND[l.kind] ?? 'other', ref: l.ref ?? '', ...(l.other ? { other: l.other } : {}), value: l.value, id: l.id, citable: !!l.ref && cited.has(l.ref) });
  knots.sort((a, b) => a.t - b.t || (a.id < b.id ? -1 : 1));
  const lens = (p.lensLog ?? []).map(s => ({ t: s[0]!, v: Object.fromEntries(LENS_FACETS.map((f, i) => [f, (s[i + 1] ?? 0) / 100])) }));
  return { path, knots, lens, ends: p.diedAt ?? w.ticks };
}
