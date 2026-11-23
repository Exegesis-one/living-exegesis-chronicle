// Repute: how far a person is believed to keep the place's customs, as the people around them have seen it (norm grid; default off, `REPUTE.on`).
// It reuses the trust ledger (native-claims.ts: listener>speaker counts) instead of a new store: a visible conforming act is a claim held for those who saw it,
// and a deed found out is already a claim shown false there. So repute(p) = the mean credence the others at p's place have in p. Only what is SEEN counts: a
// custom kept unseen earns nothing, a deed unseen costs nothing, and that gap is where hypocrisy pays.
// Benefits are other people's choices reading repute, not assigned: tribute goes to the famed and reputable, a candidate's repute is a mating cue (CHOICE),
// repute adds to standing, and a denial is already believed by how far the speaker's word has held (native-deeds `answer`).
import type { NativeCivilization, NativePerson } from './native-civilization';
import { credence, noteClaim } from './native-claims';
import { express } from './native-temperament';
import { standingOf } from './native-power';
import { hash } from './library';

export const REPUTE = { on: false, SEE: 1, ACT: 0.5, VOICE: 0.15, WEIGHT: 0.5 };
export const RSTATS = { shows: 0, voiced: 0, slacked: 0 };
const c01 = (x: number) => Math.max(0, Math.min(1, x));
let tk = -1, by = new Map<string, NativePerson[]>();
const siteMates = (w: NativeCivilization, p: NativePerson) => { if (tk !== w.ticks) { tk = w.ticks; by = new Map(); for (const q of w.people) if (q.diedAt === undefined) (by.get(q.siteId) ?? by.set(q.siteId, []).get(q.siteId)!).push(q); } return (by.get(p.siteId) ?? []).filter(q => q.id !== p.id); };
/** What the people at p's place believe of p's keeping the customs (0..1; 0.5 where nothing is known). */
export function reputeOf(w: NativeCivilization, p: NativePerson): number { if (!REPUTE.on) return 0.5; const m = siteMates(w, p); return m.length ? m.reduce((t, q) => t + credence(w, q.id, p.id), 0) / m.length : 0.5; }
/** A conforming act done in view: those who can see it (by their sensing) take it as a claim held. `voice` marks a condemnation spoken. */
export function show(w: NativeCivilization, p: NativePerson, weight = REPUTE.ACT, voice = false) {
  if (!REPUTE.on) return;
  const seers = siteMates(w, p).filter(q => (hash(`${w.descent.seed}:see:${w.ticks}:${q.id}:${p.id}`) % 1000) / 1000 < c01(REPUTE.SEE * (0.3 + 0.7 * express(w, q, 'sensing'))));
  noteClaim(w, seers, p.id, true, weight); p.shows = (p.shows ?? 0) + 1; RSTATS.shows++; if (voice) { p.voiced = (p.voiced ?? 0) + 1; RSTATS.voiced++; }
}
export const slack = (p: NativePerson) => { p.slacked = (p.slacked ?? 0) + 1; RSTATS.slacked++; };
/** Read-time: does what is said match what is done, and who is seen to keep what they do not keep? */
export function reputeReport(w: NativeCivilization) {
  const P = w.people.filter(p => p.diedAt === undefined), deeds = w.mores?.deeds ?? [];
  const own = (p: NativePerson) => deeds.filter(d => d.actor === p.id).length;
  const sorted = [...P].sort((a, b) => standingOf(w, a) - standingOf(w, b)), q = (i: number) => sorted.slice(Math.floor(i * sorted.length / 4), Math.floor((i + 1) * sorted.length / 4));
  const quart = [0, 1, 2, 3].map(i => { const g = q(i), ids = new Set(g.map(p => p.id)), ds = deeds.filter(d => ids.has(d.actor)); return { n: g.length, deeds: ds.length, found: ds.filter(d => d.found).length, hidden: ds.filter(d => d.hidden).length, lies: ds.filter(d => d.lie).length, repute: +(g.reduce((t, p) => t + reputeOf(w, p), 0) / Math.max(1, g.length)).toFixed(2), shows: g.reduce((t, p) => t + (p.shows ?? 0), 0), slacked: g.reduce((t, p) => t + (p.slacked ?? 0), 0) }; });
  const corr = (a: number[], b: number[]) => { const n = a.length; if (n < 4) return null; const ma = a.reduce((x, y) => x + y, 0) / n, mb = b.reduce((x, y) => x + y, 0) / n; let nu = 0, da = 0, db = 0; for (let i = 0; i < n; i++) { nu += (a[i]! - ma) * (b[i]! - mb); da += (a[i]! - ma) ** 2; db += (b[i]! - mb) ** 2; } return da && db ? +(nu / Math.sqrt(da * db)).toFixed(2) : null; };
  const voiced = P.filter(p => (p.voiced ?? 0) > 0), hypo = voiced.filter(p => own(p) + (p.slacked ?? 0) > 0);
  return { people: P.length, quart, corrVoiceVsPractice: corr(P.map(p => p.voiced ?? 0), P.map(p => own(p) + (p.slacked ?? 0))), voicers: voiced.length, hypocrites: hypo.length, corrReputeStanding: corr(P.map(p => reputeOf(w, p)), P.map(p => standingOf(w, p))) };
}
