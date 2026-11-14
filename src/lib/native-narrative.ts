import { resentOf } from './native-psyche';
import type { NativeCivilization, NativePerson } from './native-civilization';

/**
 * The first narratives, read off what the world recorded (nothing is assigned them):
 *  1. A warning follows a death: the survivors at that site tell what to be careful of and the value that would have kept the dead one safe.
 *  2. Its villain is whatever the survivors can point to: strangers who had been at the site just before (a rival tribe), else the living ground there.
 *  3. A rival named as villain, once it hears (a contact after the tale), answers with a tale of its own that blames the teller.
 *  4. The first tribe, once it hears that answer, tells its original tale again in defence of it.
 * Engine posits (not calibrated): strangers are suspected only if a tribe came to the site markedly more than it usually does (SUSPECT_RISE × its usual rate, at least 2 visits)
 * within SUSPECT_WINDOW ticks before the death; where everyone is always about, nobody is singled out.
 */
export const SUSPECT_WINDOW = 400, SUSPECT_RISE = 2;
export type Threat = 'hunger' | 'wounds';
export type Value = 'share-what-is-gathered' | 'keep-watch-together' | 'guard-the-store';
export interface Tale {
  id: string; kind: 'warning' | 'rejoinder' | 'defence'; siteId: string; tick: number; threat: Threat;
  villain: { kind: 'tribe' | 'ground'; id: string }; value: Value;
  /** Living at the site when it was first told. */
  holders: string[]; deathId?: string; answers?: string;
  /** 'grievance' when those who hold the tale carry ressentiment (mean over 0.15), otherwise 'caution' (native-psyche.ts). */
  tone?: 'caution' | 'grievance';
  /** Why this villain: strangers took from the dead one or their site just before (recorded takings), or a surge of their visits. */
  evidence?: 'taking' | 'surge';
}
export interface Narratives { tales: Tale[]; byStage: { warnings: number; tribeVillains: number; rejoinders: number; defences: number }; standing: Record<string, number>;
  /** Of the tales that blame a tribe: how many blame the stronger (more living people) vs the weaker. */
  blame: { stronger: number; weaker: number; equal: number } }

const VALUE: Record<Threat, Value> = { hunger: 'share-what-is-gathered', wounds: 'keep-watch-together' };

const toneOf = (w: NativeCivilization, ids: string[]): 'caution' | 'grievance' => { const ps = w.people.filter(p => ids.includes(p.id)); return ps.length && ps.reduce((s, p) => s + resentOf(p), 0) / ps.length > 0.15 ? 'grievance' : 'caution'; };
export function nativeNarratives(w: NativeCivilization): Narratives {
  const siteOf = new Map<string, string>(w.people.map(p => [p.id, p.siteId]));
  const aliveAt = (p: NativePerson, t: number) => (p.bornAt ?? 0) <= t && (p.diedAt === undefined || p.diedAt > t);
  const tales: Tale[] = [], standing: Record<string, number> = Object.fromEntries(w.sites.map(s => [s.id, w.people.filter(p => p.siteId === s.id && p.diedAt === undefined).length]));
  // Contacts between sites, in time order: who was where, and whom they met.
  const visits = w.episodes.filter(e => e.visitSiteId && siteOf.get(e.actor) && siteOf.get(e.actor) !== e.visitSiteId).sort((a, b) => a.tick - b.tick);
  const firstContactAfter = (a: string, b: string, t: number) => visits.find(e => e.tick > t && ((siteOf.get(e.actor) === a && e.visitSiteId === b) || (siteOf.get(e.actor) === b && e.visitSiteId === a)))?.tick;
  const deaths = w.people.filter(p => p.diedAt !== undefined && (p.cause === 'hunger' || p.cause === 'wounds')).sort((a, b) => a.diedAt! - b.diedAt!);
  for (const d of deaths) {
    const t = d.diedAt!, threat = d.cause as Threat, holders = w.people.filter(p => p.siteId === d.siteId && p.id !== d.id && aliveAt(p, t)).map(p => p.id);
    if (!holders.length) continue;
    const near = new Map<string, number>(); for (const e of visits) if (e.visitSiteId === d.siteId && e.tick <= t && e.tick >= t - SUSPECT_WINDOW) { const s = siteOf.get(e.actor)!; near.set(s, (near.get(s) ?? 0) + 1); }
    const usual = (s: string) => visits.filter(e => e.visitSiteId === d.siteId && siteOf.get(e.actor) === s && e.tick <= t).length / Math.max(t, SUSPECT_WINDOW) * SUSPECT_WINDOW;
    // Recorded takings are the strongest ground: strangers who took from the dead one, or from their site, in the window before the death.
    const took = new Map<string, number>(); for (const k of w.takings ?? []) if (k.tick <= t && k.tick >= t - SUSPECT_WINDOW && (k.hostId === d.id || k.atSite === d.siteId)) took.set(k.fromSite, (took.get(k.fromSite) ?? 0) + k.amount);
    const taker = threat === 'hunger' ? [...took.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0]?.[0] : undefined;
    const suspect = taker ?? [...near.entries()].filter(([s, n]) => n >= 2 && n > SUSPECT_RISE * usual(s)).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0]?.[0];
    const warning: Tale = { id: `tale:${d.id}`, kind: 'warning', siteId: d.siteId, tick: t, threat, value: taker ? 'guard-the-store' : VALUE[threat], ...(suspect ? { evidence: taker ? 'taking' as const : 'surge' as const } : {}), holders, tone: toneOf(w, holders), deathId: d.id, villain: suspect ? { kind: 'tribe', id: suspect } : { kind: 'ground', id: w.sites.find(s => s.id === d.siteId)?.ecologyId ?? d.siteId } };
    tales.push(warning);
    if (warning.villain.kind !== 'tribe') continue;
    const rival = warning.villain.id, heard = firstContactAfter(d.siteId, rival, t);
    const rivalHolders = w.people.filter(p => p.siteId === rival && p.id !== d.id && heard !== undefined && aliveAt(p, heard)).map(p => p.id);
    if (heard === undefined || !rivalHolders.length) continue;
    const rejoinder: Tale = { id: `rejoinder:${warning.id}`, kind: 'rejoinder', siteId: rival, tick: heard, threat, value: warning.value === 'guard-the-store' ? 'share-what-is-gathered' : VALUE[threat], holders: rivalHolders, answers: warning.id, villain: { kind: 'tribe', id: d.siteId } };
    tales.push(rejoinder);
    const back = firstContactAfter(rival, d.siteId, heard);
    if (back !== undefined) { const h = w.people.filter(p => p.siteId === d.siteId && aliveAt(p, back)).map(p => p.id); if (h.length) tales.push({ id: `defence:${warning.id}`, kind: 'defence', siteId: d.siteId, tick: back, threat, value: warning.value, holders: h, answers: rejoinder.id, villain: warning.villain }); }
  }
  const blame = { stronger: 0, weaker: 0, equal: 0 };
  for (const t of tales) if (t.kind === 'warning' && t.villain.kind === 'tribe') { const a = standing[t.siteId] ?? 0, b = standing[t.villain.id] ?? 0; if (b > a) blame.stronger++; else if (b < a) blame.weaker++; else blame.equal++; }
  return { tales, standing, blame, byStage: { warnings: tales.filter(t => t.kind === 'warning').length, tribeVillains: tales.filter(t => t.kind === 'warning' && t.villain.kind === 'tribe').length, rejoinders: tales.filter(t => t.kind === 'rejoinder').length, defences: tales.filter(t => t.kind === 'defence').length } };
}
