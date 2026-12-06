// Regimes (default off, `REGIME.on`): years that can be read, and are worth reading. The world has good years, bad years and the rare famine, and they come from a slow hidden cycle and from chance, so nobody can be sure of one.
// What each place shows early in the year (two signs, one clearer than the other, and each place's signs mean their own thing) is only a noisy hint of how the year will go. A person who has watched many years learns, by prediction error
// (Rescorla-Wagner, native-expect.ts), which sign has followed which kind of year at her place; one who is sure enough PREPARES: in the weeks between the signs and the hard season she works harder and lays food by (a cache that spoils
// more slowly where there are vessels and tending), and a lean season is lived from the cache. A glut she has foreseen she is placed to use (seed kept back, hands ready) and takes far more from. A wrong guess costs the effort. One who did not
// read it takes the year as it comes, and a famine kills the unprepared. Those who foresee tell those near them as far as they care (native-care.ts).
// Nothing says which sign means what: each is only a sign, and its meaning at a place is what the years there have shown. Rates are this engine's posits.
// Scholarship (from memory): Rescorla & Wagner (error-driven learning), Garnett/Halstead & O'Shea (storage as risk buffering in subsistence economies), Kahneman & Tversky (decisions under uncertainty), Bayesian cue combination.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { hasAccess } from './native-ecology';
import { expOf } from './native-expect';
import { recognise } from './native-rules';
import { CARE, concernOf } from './native-care';
import { hash } from './library';
import { MODEL, see, learn, ready as modelReady, imitate } from './native-model';
import { YIELD } from './native-yield';
import { WEB, buildWeb, runWeb, observe, outcome, type Web } from './native-web';

export const REGIME = { on: false, TEACH: 0, YEAR: 960, CUE_AT: 0.25, BITE_AT: 0.5, GLUT: 1.8, LEAN: 0.4, FAMINE: 0.12, HOARD: 0.6, EXPLOIT: 0.8, SURPLUS: 0.5, KEEP: 0.9992, KEEPV: 0.9998, COST: 0.03, SURE: 0.4, DRAW: 0.3, BLIND: false, CACHEMAX: 3, DRAIN: { lean: 0.03, famine: 0.09 } as Record<string, number>, GLUTGAIN: 0.04, STARVE: 0.07, STATS: { years: 0, glut: 0, lean: 0, famine: 0, preps: 0, hits: 0, false: 0, misses: 0, warned: 0, cacheUsed: 0 } };
/** The tree-of-life bridge (default off): an ecology candidate's pressure profile (public/prebake/ecology-candidates.json) sets how strong the cycle is, how noisy the years are and how reliable the signs are.
 *  Defaults equal the hand-set values, so off changes nothing. Mappings are this engine's posits: seasonAmp -> cycle strength, disturbance -> year-to-year noise, seasonPredictability -> sign reliability. */
export const PRESSURE = { amp: 1.0, noise: 0.9, signNoise: 1.0 };
export function setPressure(p?: { seasonAmp: number; disturbance: number; seasonPredictability: number }) {
  if (!p) { PRESSURE.amp = 1.0; PRESSURE.noise = 0.9; PRESSURE.signNoise = 1.0; return; }
  const c = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
  PRESSURE.amp = 0.5 + 1.5 * c(p.seasonAmp, 0, 1); PRESSURE.noise = 0.6 + 4 * c(p.disturbance, 0, 0.3); PRESSURE.signNoise = c(1.6 - 1.4 * p.seasonPredictability, 0.3, 1.5);
}
export type Cls = 'glut' | 'normal' | 'lean' | 'famine';
const u = (w: NativeCivilization, ...k: (string | number)[]) => (hash(`${w.descent.seed}:regime:${k.join(':')}`) % 100000) / 100000;
const gauss = (w: NativeCivilization, ...k: (string | number)[]) => (u(w, ...k, 'a') + u(w, ...k, 'b') + u(w, ...k, 'c') - 1.5) * 2;
/** The food web of this world (WEB.on): the year's food is the web's base-fed species, and the signs are readings of other species in it, so a sign means something because of what it feeds or follows. */
const WEBS = new WeakMap<object, { web: Web; x: number[][]; seed: number }>();
const ANC = new WeakMap<object, Set<number>>();
const webOf = (w: NativeCivilization, year: number) => { let c = WEBS.get(w.descent); if (!c || c.x.length <= year) { const seed = hash(`${w.descent.seed}:web`) % 1000003, web = c?.web ?? buildWeb(seed); c = { web, seed, x: runWeb(seed, web, Math.max(year + 1, 120) * 2) }; WEBS.set(w.descent, c); } return c; };
/** How the year goes at a place: a hidden slow cycle and chance. */
export function yearAt(w: NativeCivilization, site: string, year: number): { raw: number; cls: Cls } {
  if (WEB.on) { const c = webOf(w, year), raw = outcome(c.web, c.x[year]!).food / 0.46 + 0.35 * gauss(w, 'ws', site, year); return { raw, cls: raw > 1.0 ? 'glut' : raw < -1.5 ? 'famine' : raw < -0.9 ? 'lean' : 'normal' }; }
  const period = 4 + Math.floor(u(w, 'per') * 4), phase = u(w, 'ph', site) * 6.283, raw = PRESSURE.amp * Math.cos(6.283 * year / period + phase) + PRESSURE.noise * gauss(w, 'n', site, year);
  return { raw, cls: raw > 1.0 ? 'glut' : raw < -1.5 ? 'famine' : raw < -0.9 ? 'lean' : 'normal' };
}
/** The two signs a place shows early in the year: which side each fell on. The meaning of a side is arbitrary and differs by place. */
export function signsAt(w: NativeCivilization, site: string, year: number): { id: string; side: 0 | 1 }[] {
  if (WEB.on) { const c = webOf(w, year), ob = observe(c.seed, c.x, year), n = c.web.n; const pick = [0, 1, 2].map(k => 1 + Math.floor(u(w, 'wp', site, k) * (n - 1))); return [...new Set(pick)].map(i => ({ id: `${site}:W${i}`, side: (ob[i]! > 0 ? 1 : 0) as 0 | 1 })); }
  const z = yearAt(w, site, year).raw / 1.35; return [['A', 0.75, 0.66], ['B', 0.5, 0.87]].map(([n, a, b]) => { const flip = u(w, 'flip', site, n as string) < 0.5 ? -1 : 1, v = flip * ((a as number) * z + (b as number) * PRESSURE.signNoise * gauss(w, 'sg', site, year, n as string)); return { id: `${site}:${n}`, side: (v > 0 ? 1 : 0) as 0 | 1 }; });
}
const yearOf = (tick: number) => Math.floor(tick / REGIME.YEAR), phaseOf = (tick: number) => (tick % REGIME.YEAR) / REGIME.YEAR;
const keep = (w: NativeCivilization, p: NativePerson) => (hasAccess(w, p.siteId, 'vessel') ? 1 : 0) + (p.lessons?.spoils ? 1 : 0) >= 1 ? REGIME.KEEPV : REGIME.KEEP;
/** How likely she holds a lean (or glut) year to be, from how often each sign she saw has been followed by one: counted, not averaged (so few years give little), and the signs combined as odds against how common such years are. */
const BASE = { lean: 0.2, glut: 0.17 };
const odds = (x: number) => x / (1 - x);
const believe = (p: NativePerson, out: 'lean' | 'glut'): number => { let o = odds(BASE[out]); for (const s of p.omen?.s ?? []) { const e = p.expect?.[`rg:${s}>${out}`]; if (!e || e.n < 2) continue; const q = (e.miss + 2 * BASE[out]) / (e.n + 2); o *= odds(q) / odds(BASE[out]); } return o / (1 + o); };
/** Her yield this trip: the year's weather in the hard season, and the work she put in beforehand. */
export function regimeMul(w: NativeCivilization, p: NativePerson): number {
  if (!REGIME.on) return 1; const t = w.ticks, ph = phaseOf(t), y = yearAt(w, p.siteId, yearOf(t)).cls;
  if (ph < REGIME.CUE_AT) return 1;
  if (ph < REGIME.BITE_AT) return p.ready ? 1 + REGIME.HOARD : 1;
  const q = y === 'glut' ? REGIME.GLUT * (p.ready === 'glut' ? 1 + REGIME.EXPLOIT : 1) : y === 'lean' ? REGIME.LEAN : y === 'famine' ? REGIME.FAMINE : 1; return q;
}
export function stepRegime(w: NativeCivilization, tick: number) {
  if (!REGIME.on || tick % 40) return; const ph = phaseOf(tick), yr = yearOf(tick), S = REGIME.STATS, live = w.people.filter(p => p.diedAt === undefined);
  if (tick > 0 && tick % REGIME.YEAR < 40) { // the year just ended: what came of it, and what each of them had made of the signs
    const done = yr - 1; S.years++; const seen = new Set<string>();
    for (const p of live) { const o = p.omen; if (!o || o.y !== done) { if (!o) continue; } else { const cls = yearAt(w, p.siteId, done).cls, lean = cls === 'lean' || cls === 'famine', glut = cls === 'glut'; if (!seen.has(p.siteId)) { seen.add(p.siteId); if (cls !== 'normal') S[cls]++; }
      if (MODEL.on) { learn(p, yearAt(w, p.siteId, done).raw); const top = p.causal?.links[0]; if (top) { const web = webOf(w, done).web; let anc = ANC.get(web); if (!anc) { anc = new Set(web.food); for (let g = true; g;) { g = false; for (const e of web.edges) if (anc.has(e.to) && !anc.has(e.from)) { anc.add(e.from); g = true; } } ANC.set(web, anc); } const T = MODEL.STATS.truth; if (anc.has(top.i)) T.upstream++; else T.unrelated++; } } else for (const s of o.s) for (const [out, hit] of [['lean', lean], ['glut', glut]] as const) { const k = `rg:${s}>${out}`, e = (expOf(p)[k] ??= { s: BASE[out], n: 0, miss: 0, last: tick }); e.n++; if (hit) e.miss++; e.s = (e.miss + 2 * BASE[out]) / (e.n + 2); e.last = tick; }
      if (p.ready) { S.preps++; if ((p.ready === 'lean' && lean) || (p.ready === 'glut' && glut)) S.hits++; else S.false++; } else if (lean || glut) S.misses++; }
      delete p.omen; delete p.ready; }
    if (MODEL.on) for (const p of live) imitate(p, live.filter(q => q.siteId === p.siteId), u(w, 'im', p.id, tick));
    if (REGIME.TEACH > 0 && !MODEL.on) { // what the elders have learned of the signs is passed on (default off): each person takes a share of the counts of the best-evidenced elder at the place, where she holds fewer
      const elder = new Map<string, NativePerson>(), weight = (q: NativePerson) => Object.entries(q.expect ?? {}).reduce((a, [k, e]) => a + (k.startsWith('rg:') ? e.n : 0), 0);
      for (const p of live) { const b = elder.get(p.siteId); if (!b || weight(p) > weight(b)) elder.set(p.siteId, p); }
      for (const p of live) { const el = elder.get(p.siteId); if (!el || el === p) continue; for (const [k, e] of Object.entries(el.expect ?? {})) { if (!k.startsWith('rg:')) continue; const mine = (expOf(p)[k] ??= { s: e.s, n: 0, miss: 0, last: tick }), take = Math.floor(e.n * REGIME.TEACH); if (mine.n < take) { mine.n = take; mine.miss = Math.round(e.miss * REGIME.TEACH); mine.s = (mine.miss + 2 * (k.endsWith('>lean') ? BASE.lean : BASE.glut)) / (mine.n + 2); mine.last = tick; } } }
    }
  }
  if (ph >= REGIME.CUE_AT && ph < REGIME.CUE_AT + 40 / REGIME.YEAR) { // the signs show; those who watch see them
    const bySite = new Map<string, { id: string; side: 0 | 1 }[]>();
    for (const p of live) { if (u(w, 'att', p.id, yr) >= 0.3 + 0.7 * recognise(w, p)) continue; if (MODEL.on) { const c = webOf(w, yr); see(p, observe(c.seed, c.x, yr), c.web.n, k => u(w, 'wa', p.id, k)); p.omen = { y: yr, s: [] }; continue; } const sg = bySite.get(p.siteId) ?? bySite.set(p.siteId, signsAt(w, p.siteId, yr)).get(p.siteId)!; p.omen = { y: yr, s: sg.map(x => `${x.id}:${x.side}`) }; }
  }
  if (ph >= REGIME.CUE_AT && ph < REGIME.BITE_AT) { // between the signs and the hard season: those who are sure make ready
    for (const p of live) { if (!p.omen || p.omen.y !== yr) continue; const bl = MODEL.on ? 0 : believe(p, 'lean'), bg = MODEL.on ? 0 : believe(p, 'glut'); const was = p.ready; p.ready = MODEL.on ? (modelReady(p) ?? was) : bl >= REGIME.SURE && bl >= bg ? 'lean' : bg >= REGIME.SURE ? 'glut' : was;
      if (REGIME.BLIND) p.ready = undefined; // control: nobody prepares
      if (p.ready) { p.store = Math.max(0, (p.store ?? 0) - REGIME.COST); const spare = Math.max(0, (p.store ?? 0) - 0.3); const mv = Math.min(spare, REGIME.SURPLUS * 0.25); p.store = (p.store ?? 0) - mv; p.cache = Math.min(REGIME.CACHEMAX, (p.cache ?? 0) + mv); } }
    if (CARE.on) for (const p of live) { if (!p.ready || u(w, 'wn', p.id, tick) >= 0.3 * concernOf(w, p)) continue; const here = live.filter(q => q.siteId === p.siteId && q.id !== p.id && !q.ready && q.omen?.y !== yr); const q = here[Math.floor(u(w, 'wq', p.id, tick) * here.length)]; if (!q) continue; q.ready = p.ready; q.omen = { y: yr, s: [...(p.omen?.s ?? [])] }; S.warned++; CARE.STATS.offered++; }
  }
  if (ph >= REGIME.BITE_AT) { // the hard season: a bad year eats the stores of everyone at the place (a body goes on eating whatever the year gave), a good one adds to them, more to those placed to use it
    const cls = new Map<string, Cls>(); YIELD.now.clear(); for (const p of live) { const c = cls.get(p.siteId) ?? cls.set(p.siteId, yearAt(w, p.siteId, yr).cls).get(p.siteId)!; if (c === 'lean' || c === 'famine') { YIELD.now.set(p.siteId, c); if (c === 'famine' && (p as { fy?: number }).fy !== yr) { (p as { fy?: number; fr?: boolean }).fy = yr; (p as { fr?: boolean }).fr = !!p.ready; const k = p.ready ? 'expReady' : 'expNot'; (S as Record<string, number>)[k] = ((S as Record<string, number>)[k] ?? 0) + 1;  const A = S as Record<string, number>, ka = p.ready ? 'ageR' : 'ageN', ks = p.ready ? 'storeR' : 'storeN'; A[ka] = (A[ka] ?? 0) + (tick - (p.bornAt ?? 0)); const band = (tick - (p.bornAt ?? 0)) >= 2000 ? 'Old' : 'Young', kb = (p.ready ? 'expReady' : 'expNot') + band; A[kb] = (A[kb] ?? 0) + 1; (p as { fb?: string }).fb = band; A[ks] = (A[ks] ?? 0) + (p.store ?? 0); } p.store = Math.max(0, (p.store ?? 0) - REGIME.DRAIN[c]!); if ((p.store ?? 0) <= 0.02) p.health = Math.max(0, (p.health ?? 1) - REGIME.STARVE); } else if (c === 'glut') p.store = Math.min(8, (p.store ?? 0) + REGIME.GLUTGAIN * (p.ready === 'glut' ? 1 + REGIME.EXPLOIT : 1)); }
  }
  for (const p of live) { if (!p.cache) continue; p.cache *= keep(w, p) ** 40; if (p.cache < 0.01) { delete p.cache; continue; } if (ph >= REGIME.BITE_AT && (p.store ?? 0) < REGIME.DRAW) { const d = Math.min(p.cache, REGIME.DRAW - (p.store ?? 0)); p.store = (p.store ?? 0) + d; p.cache -= d; S.cacheUsed += d; } }
}
