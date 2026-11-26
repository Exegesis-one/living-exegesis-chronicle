// Temper: how belief about one's own situation drifts from the situation (default off, `TEMPER.on`). Paranoia, mania, eagerness to please, vanity and their opposites are not given to anyone; each is a
// belief a person keeps about the world (that it is dangerous, that her luck is running, that she is wanted, that she is admired) held beside the evidence she actually has, and the temper is the
// gap between them. A belief takes in an event more strongly than the evidence does when the person is insecure, sceptical, or sharp-sensed; it is corrected back toward the evidence the more she
// checks herself (reflexivity) and the more she is reassured by those about her. So the same wound gives one person a wary year and another a fixed fear, the same good fortune one a steady
// confidence and another a run of boldness that ends in a fall. Read from the belief-evidence gap, it is a classification, not a flag: the named tempers (`temperName`) are labels on a gap, so
// others (despair, aloofness, heedlessness, self-abasement) come from the same gap going the other way.
//   threat    belief: danger. Evidence: the harm that has really come to her. Fed too by menace seen about her that was not hers.
//   prospect  belief: her luck and strength. Evidence: what she actually holds and is held in. Belief runs ahead of a rise (and below a fall, harder).
//   bid       belief: need to be wanted. Evidence: the warmth she actually has. Grows with insecurity and with shortfall.
//   worth     (vanity: native-develop.ts) belief: how she is regarded. Evidence: what she has earned.
// A gap acts on her days (the wary withdraw and hoard, the bold do more of everything and take more risk, the eager give more), and on the deeds she may do; it is told in ordinary acts.
// Posits throughout (rates, thresholds, weights); the world's own harm, warmth and lens decide who goes which way.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { express } from './native-temperament';
import { lensOf } from './native-inner';
import { fameNow } from './native-acclaim';
import { vainOf } from './native-develop';
import { hash } from './library';

export const TEMPER = { on: false, EVERY: 40, R: 0.25, AMP: 1, AMB: 0.5, DEC: 0.12, TH: 0.25, Z: 1.28, RISK: 0.5, SAY: 0.5 };
export const TSTATS = { steps: 0, said: {} as Record<string, number>, labels: {} as Record<string, number>, cells: {} as Record<string, Record<string, number>>, mixed: 0, seen: 0, series: [] as number[][] };
export interface Feel { b: number; e: number }
const levy = (p: NativePerson) => Object.values(p.levied ?? {}).reduce((a, b) => a + b, 0);
const c01 = (x: number) => Math.max(0, Math.min(1, x));
const u = (w: NativeCivilization, ...k: (string | number)[]) => (hash(`${w.descent.seed}:tmp:${k.join(':')}`) % 100000) / 100000;
const DIMS = ['threat', 'prospect', 'bid'] as const; type Dim = typeof DIMS[number];
/** The need to be wanted is measured against how it sits in this world (nobody's need is zero, so the gap is read from the typical one). */
let worthSpread = 0.2, worthShift = 0;
const med = (xs: number[]) => { if (!xs.length) return 0; const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]!; };
const iqr = (xs: number[]) => { if (xs.length < 4) return 0.2; const s = [...xs].sort((a, b) => a - b); return Math.max(0.02, (s[Math.floor(s.length * 0.75)]! - s[Math.floor(s.length * 0.25)]!) / 1.35); };
const shift: Record<Dim, number> = { threat: 0, prospect: 0, bid: 0 }, spread: Record<Dim, number> = { threat: 0.2, prospect: 0.2, bid: 0.2 };
export const gapsOf = (w: NativeCivilization, p: NativePerson): Record<Dim | 'worth', number> => { const f = p.feel; return { threat: f ? f.threat.b - f.threat.e - shift.threat : 0, prospect: f ? f.prospect.b - f.prospect.e - shift.prospect : 0, bid: f ? f.bid.b - f.bid.e - shift.bid : 0, worth: vainOf(w, p) - worthShift } };
export function temperName(g: Record<Dim | 'worth', number>, f0?: NativePerson['feel']): string[] {
  const out: string[] = [], t = (d: Dim) => Math.max(TEMPER.TH * 0.5, TEMPER.Z * spread[d]);
  if (g.threat > t('threat')) out.push('wary'); if (g.threat < -t('threat')) out.push('heedless'); if (g.prospect > t('prospect')) out.push('bold'); if (g.prospect < -t('prospect')) out.push('despairing'); if (g.bid > t('bid')) out.push('eager to please'); if (g.bid < -t('bid')) out.push('aloof'); if (g.worth > Math.max(TEMPER.TH * 0.5, TEMPER.Z * worthSpread)) out.push('vain');
  return out;
}
/** How her state bends the share of her day she gives to an act. */
export function temperMult(w: NativeCivilization, p: NativePerson, kind: string): number {
  if (!TEMPER.on || !p.feel) return 1; const g = gapsOf(w, p), T = Math.max(0, g.threat), M = Math.max(0, g.prospect), D = Math.max(0, -g.prospect), B = Math.max(0, g.bid), A = Math.max(0, -g.bid);
  switch (kind) { case 'greet': return (1 - 0.5 * T) * (1 + B) * (1 - 0.3 * A); case 'share': return (1 - 0.6 * T) * (1 + 1.2 * B); case 'swap': return (1 - 0.4 * T) * (1 + 0.5 * B); case 'play': return 1 + 0.5 * M; case 'work': return (1 + 0.5 * M) * (1 - 0.5 * D); case 'rest': return (1 + D) * (1 - 0.5 * M); case 'mark': return 1 + 0.5 * M; default: return 1; }
}
/** How far she will risk a wrong (the bold and the afraid more, the eager less). */
export const riskOf = (w: NativeCivilization, p: NativePerson) => { if (!TEMPER.on || !p.feel) return 1; const g = gapsOf(w, p); return Math.max(0.3, 1 + TEMPER.RISK * (Math.max(0, g.prospect) + Math.max(0, g.threat) - Math.max(0, g.bid))); };
const ring = (p: NativePerson, t: number, kind: string, withId?: string) => { (p.dayRing ??= []).push({ t, kind, ...(withId ? { with: withId } : {}) }); if (p.dayRing.length > 8) p.dayRing.shift(); TSTATS.said[kind] = (TSTATS.said[kind] ?? 0) + 1; };

export function stepTemper(w: NativeCivilization, tick: number) {
  if (!TEMPER.on || tick % TEMPER.EVERY) return; TSTATS.steps++;
  const live = w.people.filter(p => p.diedAt === undefined); { const fs = live.filter(p => p.feel); { const ws = live.map(p => vainOf(w, p)); worthShift = med(ws); worthSpread = iqr(ws); } for (const d of DIMS) { const xs = fs.map(p => p.feel![d].b - p.feel![d].e); shift[d] = med(xs); spread[d] = iqr(xs); } }
  const deeds = (w.mores?.deeds ?? []).filter(d => tick - d.tick <= TEMPER.EVERY), aff = (w.affinity ??= {}), by = new Map<string, NativePerson[]>();
  for (const p of live) (by.get(p.siteId) ?? by.set(p.siteId, []).get(p.siteId)!).push(p);
  for (const p of live) {
    const here = (by.get(p.siteId) ?? []).filter(q => q.id !== p.id), L = lensOf(w, p), last = (p.feelLast ??= { store: p.store ?? 0, fame: fameNow(w, p), health: p.health ?? 1, taken: levy(p) }), f = (p.feel ??= { threat: { b: 0, e: 0 }, prospect: { b: 0.3, e: 0.3 }, bid: { b: 0.3, e: 0.3 } });
    const harm = c01(deeds.filter(d => d.victims.includes(p.id)).length + Math.max(0, last.health - (p.health ?? 1)) * 2 + Math.max(0, levy(p) - last.taken)), menace = c01(deeds.filter(d => d.siteId === p.siteId && d.found && !d.victims.includes(p.id) && d.actor !== p.id).length / 3);
    const inc = here.length ? here.reduce((t, o) => t + (aff[`${o.id}>${p.id}`] ?? 0), 0) / here.length : 0, warm = c01((inc + 1) / 2), amp = TEMPER.AMP * (0.5 + 0.5 * L.skepticism + 0.5 * (1 - L.security) + 0.5 * L.acuity), check = TEMPER.DEC * (0.2 + L.reflexivity + 0.5 * warm);
    // threat: evidence is the harm that really came; belief takes harm and menace with the weight of her lens and is corrected slowly
    f.threat.e += 0.15 * (harm - f.threat.e); f.threat.b = c01(f.threat.b + TEMPER.R * (amp * harm + TEMPER.AMB * amp * menace) - check * f.threat.b);
    // prospect: evidence is what she holds; belief runs with the change, more by a fall, and is corrected by self-checking
    const nowE = c01(0.6 * (p.store ?? 0) / 4 + 0.4 * fameNow(w, p)), dE = nowE - f.prospect.e; f.prospect.e += 0.3 * dE;
    f.prospect.b = c01(f.prospect.b + (dE > 0 ? 2.5 : 3.6) * dE * (1.2 - L.reflexivity) - TEMPER.DEC * (0.3 + L.reflexivity) * (f.prospect.b - f.prospect.e));
    // bid: evidence is the warmth she has; belief grows with insecurity and shortfall, falls when she is loved and sure
    f.bid.e += 0.3 * (warm - f.bid.e); f.bid.b = c01(f.bid.b + 0.25 * ((1 - L.security) * (1 - warm) * 1.4 + 0.2 * (p.days ? ((p.days['share'] ?? 0) + (p.days['greet'] ?? 0)) / Math.max(1, p.dayTotal ?? 1) : 0) - f.bid.b));
    last.store = p.store ?? 0; last.fame = fameNow(w, p); last.health = p.health ?? 1; last.taken = levy(p);
    // what it looks like to others: now and then she does a thing that shows it
    const g = gapsOf(w, p), says = (k: string, x: number, withId?: string) => { if (x > TEMPER.TH && u(w, k, p.id, tick) < TEMPER.SAY * x) ring(p, tick, k, withId); };
    says('watch', g.threat); says('surge', g.prospect); says('low', -g.prospect);
    if (g.bid > TEMPER.TH && here.length && (p.store ?? 0) > 0.5 && u(w, 'pl', p.id, tick) < TEMPER.SAY * g.bid) { const to = here.sort((a, b) => (aff[`${p.id}>${b.id}`] ?? 0) - (aff[`${p.id}>${a.id}`] ?? 0) || (b.store ?? 0) - (a.store ?? 0))[0]!, give = Math.min(0.3, 0.1 * (p.store ?? 0) * g.bid); p.store = (p.store ?? 0) - give; to.store = Math.min(8, (to.store ?? 0) + give); aff[`${to.id}>${p.id}`] = (aff[`${to.id}>${p.id}`] ?? 0) + 0.02; ring(p, tick, 'please', to.id); }
    // tallies: the names, and in what lens they fall
    const names = temperName(g, p.feel); TSTATS.seen++; for (const n of names) { TSTATS.labels[n] = (TSTATS.labels[n] ?? 0) + 1; const cell = `${L.security > 0.55 ? 'secure' : 'unsure'}/${L.skepticism > 0.3 ? 'doubting' : 'trusting'}/${L.reflexivity > 0.4 ? 'reflective' : 'unreflective'}`; ((TSTATS.cells[n] ??= {})[cell] = (TSTATS.cells[n]![cell] ?? 0) + 1); }
    if (names.length > 1) TSTATS.mixed++;
  }
  if (TSTATS.steps % 16 === 0) TSTATS.series.push([tick, live.length, ...(['wary', 'bold', 'eager to please', 'vain', 'despairing', 'aloof'] as const).map(n => live.filter(p => temperName(gapsOf(w, p), p.feel).includes(n)).length)]);
}
