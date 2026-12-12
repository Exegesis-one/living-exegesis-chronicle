// What draws a person to a practice (default off, `CALLING.on`). Not a list of who becomes what: for each practice (an occupation, a pastime, a passion) a person has an inclination read from
// four things, and the inclination only multiplies how often she takes it up, so practice and chance still decide the rest.
//   PREDISPOSITION  how well her inherited and shaped temperament (the ten loci) matches what the practice calls on (posit table LOC).
//   SENSITIVITY     how she takes the world in: her lens (acuity, retention, dexterity, openness, security, credulity, skepticism, reflexivity, anticipation), which suits some practices and not others (posit table LENS).
//   PERSPECTIVE     what she has come to see: the living kinds she knows at her place, for the practices that live on them.
//   PRESSURE        what those about her do and what her kin did, and who is esteemed for it; felt more by the sociable and the insecure.
// And it feeds back: what she practises leans her temperament a little toward what it asks (the same plasticity that upbringing uses), so a practice tends to deepen the disposition that took it up.
// The posit tables are mine; the seeds' own variation in genes, lens, kin and place decides who is drawn where. Read the effect with `callingOf(w, p, kind)`, a multiplier near 1.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { nativeConcepts } from './native-civilization';
import { express, lean, type Locus } from './native-temperament';
import { lensOf, type LensFacet } from './native-inner';
import { occupationOf } from './native-works';
import { fameNow } from './native-acclaim';

export const CALLING = { on: false, EVERY: 40, B: 1.2, WP: 1, WL: 1, WV: 0.5, WS: 1, LEAN: 0.002 };
export const CSTATS = { lean: 0, leaders: {} as Record<string, { n: number; m: number }>, all: { n: 0, m: 0 }, steps: 0 };
export const LOC: Record<string, Locus[]> = { host: ['cohesion', 'flexibility', 'memory'], steal: ['sensing', 'manipulation', 'mobility'], poison: ['memory', 'manipulation', 'sensing'], gather: ['harvest', 'sensing'], hunt: ['mobility', 'sensing', 'size'], trade: ['cohesion', 'memory'], farm: ['manipulation', 'memory', 'harvest'], herd: ['cohesion', 'sensing'], fish: ['sensing', 'manipulation'], mark: ['manipulation', 'memory', 'flexibility'], play: ['mobility', 'flexibility'], mind: ['cohesion', 'memory'], greet: ['cohesion'], swap: ['cohesion', 'memory'], share: ['cohesion'], wash: ['manipulation'], eat: ['ingestion'] };
/** Facets a practice suits, with a minus where it suits their lack (posit). */
const LENS: Record<string, [LensFacet, 1 | -1][]> = { host: [['openness', 1], ['security', 1]], steal: [['skepticism', 1], ['dexterity', 1], ['security', -1]], poison: [['skepticism', 1], ['reflexivity', -1]], gather: [['acuity', 1]], hunt: [['acuity', 1], ['anticipation', 1]], trade: [['skepticism', 1], ['retention', 1]], farm: [['anticipation', 1], ['retention', 1], ['security', 1]], herd: [['acuity', 1], ['security', 1]], fish: [['acuity', 1], ['anticipation', 1]], mark: [['dexterity', 1], ['reflexivity', 1], ['openness', 1]], play: [['openness', 1], ['security', 1]], mind: [['security', 1], ['reflexivity', 1]], greet: [['openness', 1], ['security', 1]], swap: [['skepticism', 1], ['retention', 1]], share: [['security', 1], ['credulity', 1]], wash: [['dexterity', 1]], eat: [] };
const BENT: Record<string, string> = { steal: 'filch', poison: 'tease', trade: 'fib', mark: 'show', host: 'show', play: 'show', share: 'kind', mind: 'kind' };
const LIVES_ON = new Set(['gather', 'hunt', 'farm', 'herd', 'fish']);
const c01 = (x: number) => Math.max(0, Math.min(1, x));
let cacheTick = -1; const site = new Map<string, { n: number; occ: Map<string, number>; top: Map<string, number>; know: Map<string, number> }>(), mem = new Map<string, number>();
function warm(w: NativeCivilization) {
  if (cacheTick === w.ticks) return; cacheTick = w.ticks; site.clear(); mem.clear();
  const orgs = new Set([...nativeConcepts(w).values()].filter(c => c.kind === 'organism').map(c => c.id));
  for (const p of w.people) { if (p.diedAt !== undefined) continue; const s = site.get(p.siteId) ?? site.set(p.siteId, { n: 0, occ: new Map(), top: new Map(), know: new Map() }).get(p.siteId)!; s.n++; const o = occupationOf(p); if (o !== 'general') { s.occ.set(o, (s.occ.get(o) ?? 0) + 1); s.top.set(o, Math.max(s.top.get(o) ?? 0, fameNow(w, p))); } let k = 0; for (const id of Object.keys(p.known)) if (orgs.has(id)) k++; s.know.set(p.id, k); }
}
function rawOf(w: NativeCivilization, p: NativePerson, kind: string, L: ReturnType<typeof lensOf>): number {
  const loci = LOC[kind]!, pred = loci.reduce((t, l) => t + express(w, p, l), 0) / loci.length, fs = LENS[kind] ?? [], lens = fs.length ? fs.reduce((t, [f, s]) => t + (s > 0 ? L[f] : 1 - L[f]), 0) / fs.length : 0.5;
  const s = site.get(p.siteId), persp = LIVES_ON.has(kind) ? c01(((s?.know.get(p.id) ?? 0)) / 6) : 0.5;
  const share = s && s.n > 1 ? (s.occ.get(kind) ?? 0) / s.n : 0, kin = (p.parentIds ?? []).map(id => byId.get(id)).filter((q): q is NativePerson => !!q).filter(q => occupationOf(q) === kind).length / 2;
  const pressure = c01(2 * share + 0.5 * kin + (s?.top.get(kind) ?? 0)), sus = 0.4 + 0.6 * express(w, p, 'cohesion') * (1.2 - L.security);
  const bk = BENT[kind], bent = bk ? Math.tanh(p.bent?.[bk] ?? 0) : 0;
  const int = p.interest?.kind === 'practice' && p.interest.ref === kind ? 0.5 * Math.tanh(p.interest.depth) : 0;
  return int + 0.5 * bent + CALLING.WP * pred + CALLING.WL * lens + CALLING.WV * persp * 0.5 + CALLING.WS * sus * pressure;
}
let byId = new Map<string, NativePerson>();
/** Measured against the others in the world, so that the multiplier is near 1 for the typical person and moves with how far she stands from them (a z-score; no world's loci or lens sit at the same level). */
function fill(w: NativeCivilization) {
  warm(w); if (mem.size) return; byId = new Map(w.people.map(p => [p.id, p])); const live = w.people.filter(p => p.diedAt === undefined); if (live.length < 3) return;
  const Ls = new Map(live.map(p => [p.id, lensOf(w, p)]));
  for (const kind of Object.keys(LOC)) {
    const xs = live.map(p => rawOf(w, p, kind, Ls.get(p.id)!)), mu = xs.reduce((a, b) => a + b, 0) / xs.length, sd = Math.sqrt(xs.reduce((a, b) => a + (b - mu) ** 2, 0) / xs.length);
    live.forEach((p, i) => mem.set(`${p.id}:${kind}`, Math.max(0.4, Math.min(2.5, Math.exp(CALLING.B * 0.4 * (xs[i]! - mu) / Math.max(0.05, sd))))));
  }
}
export function callingOf(w: NativeCivilization, p: NativePerson, kind: string): number { if (!CALLING.on || !LOC[kind]) return 1; fill(w); return mem.get(`${p.id}:${kind}`) ?? 1; }
/** What she practises leans her toward what it asks; and the draw is tallied against who ends up leading in what. */
export function stepCalling(w: NativeCivilization, tick: number) {
  if (!CALLING.on || tick % CALLING.EVERY) return; CSTATS.steps++;
  for (const p of w.people) {
    if (p.diedAt !== undefined) continue; const o = occupationOf(p); if (o === 'general' || !LOC[o]) continue;
    for (const l of LOC[o]!) { lean(w, p, l, CALLING.LEAN / LOC[o]!.length); CSTATS.lean++; }
    const m = callingOf(w, p, o), r = CSTATS.leaders[o] ??= { n: 0, m: 0 }; r.n++; r.m += m; CSTATS.all.n++; CSTATS.all.m += m;
  }
}
