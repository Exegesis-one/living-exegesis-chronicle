// Personalities from combination (default off, `PERSONA.on`). A person is not one temper at a time: a bold one may also be vain, a timid one vain, a wary one greedy, and what each does is not the sum
// of the parts. Here every signed feature she carries (her four belief gaps, her five bents, what she wants most) pushes on a few channels of conduct (guard, flaunt, flatter, boast, accuse, bully,
// give, dare, withdraw, scheme); pairs of features push on channels that neither would alone (a wary person who wants goods guards; a wary person who lies accuses; a bold one who is vain swaggers;
// a timid one who is vain fishes for praise and hides in company). The levels of the channels are then what she does: they bend her day, her risks, and are told, and the top two make her read as
// a kind of person ("guarded and suspicious", "showy and fawning"). With ten channels, sixteen features and their pairs, the personalities are many and nobody holds one by assignment: the same bent
// belongs to a different person with a different companion feature. Weights (W) and pair effects (U) are posits; which features a person carries is the world's.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { gapsOf, TEMPER } from './native-temper';
import { desiresOf } from './native-desire';
import { juvenile } from './native-grammar';
import { hash } from './library';
import { occupationOf } from './native-works';

export const CH = ['guard', 'flaunt', 'flatter', 'boast', 'accuse', 'bully', 'give', 'dare', 'withdraw', 'scheme'] as const;
type Ch = typeof CH[number]; type Eff = Partial<Record<Ch, number>>;
export const PERSONA = { on: false, EVERY: 40, TH: 0.2, SAY: 0.35, MIN: 0.3 };
export const PSTATS = { steps: 0, said: {} as Record<string, number>, pairs: {} as Record<string, number>, singles: {} as Record<string, number>, people: 0, withTwo: 0 };
/** What each feature (positive side; the negative side is the second entry) pushes on (posit). */
const W: Record<string, [Eff, Eff]> = {
  threat: [{ guard: 0.8, accuse: 0.5, withdraw: 0.5 }, { dare: 0.3 }], prospect: [{ dare: 0.8, boast: 0.5, flaunt: 0.3 }, { withdraw: 0.8 }], bid: [{ flatter: 0.8, give: 0.6 }, { withdraw: 0.3 }], worth: [{ flaunt: 0.8, boast: 0.6 }, { withdraw: 0.4, flatter: 0.3 }],
  fib: [{ scheme: 0.7 }, {}], filch: [{ scheme: 0.5 }, {}], tease: [{ bully: 0.8 }, {}], show: [{ flaunt: 0.4 }, {}], kind: [{ give: 0.7 }, {}],
  strain: [{ withdraw: 0.6 }, {}], goods: [{ guard: 0.4, scheme: 0.3 }, {}], standing: [{ boast: 0.3, bully: 0.3 }, {}], revenge: [{ accuse: 0.4, bully: 0.3 }, {}] };
/** What two features together push on beyond their parts: [feature a, side, feature b, side, effect] (posit). */
const U: [string, 1 | -1, string, 1 | -1, Eff][] = [
  ['threat', 1, 'goods', 1, { guard: 0.6 }], ['threat', 1, 'fib', 1, { accuse: 0.6 }], ['prospect', 1, 'worth', 1, { boast: 0.5, flaunt: 0.4 }], ['prospect', -1, 'worth', 1, { flatter: 0.5, withdraw: -0.3 }],
  ['bid', 1, 'tease', 1, { flatter: 0.4, bully: 0.4 }], ['prospect', 1, 'filch', 1, { dare: 0.5, scheme: 0.3 }], ['threat', 1, 'bid', 1, { withdraw: 0.3, flatter: 0.3 }], ['worth', 1, 'bid', 1, { flaunt: 0.3, flatter: 0.3 }],
  ['kind', 1, 'threat', 1, { give: -0.5 }], ['prospect', 1, 'kind', 1, { give: 0.4, boast: 0.3 }], ['goods', 1, 'prospect', 1, { dare: 0.4, scheme: 0.4 }], ['revenge', 1, 'threat', 1, { accuse: 0.5, bully: 0.3 }],
  ['worth', 1, 'threat', 1, { withdraw: 0.3, flaunt: -0.3 }], ['prospect', -1, 'threat', 1, { withdraw: 0.5 }], ['fib', 1, 'show', 1, { flatter: 0.3, boast: 0.3 }], ['standing', 1, 'tease', 1, { bully: 0.5 }] ];
export const WORD_OF = (c: string) => (WORD as Record<string, string>)[c] ?? c;
const WORD: Record<Ch, string> = { guard: 'guarded', flaunt: 'showy', flatter: 'fawning', boast: 'boastful', accuse: 'suspicious', bully: 'domineering', give: 'open-handed', dare: 'reckless', withdraw: 'aloof', scheme: 'scheming' };
const SINGLE: Record<Ch, string[]> = {
  guard: ['counted her store and let no one near it', 'kept what she had close and shared none of it'], flaunt: ['wore her best and walked the long way round', 'made sure the whole place saw her pass'], flatter: ['laughed at what the strong said and praised them', 'made much of those who mattered'],
  boast: ['told all what she had done and would do', 'spoke of her own deeds to anyone who would stand still'], accuse: ['said it was one of the neighbours who would take it', 'named a neighbour as no friend'], bully: ['put the weaker in their place', 'would not let the small forget who was stronger'],
  give: ['pressed gifts on all who passed', 'gave until she had little left'], dare: ['took the risk no one else would', 'went where the rest would not'], withdraw: ['kept away from the others', 'sat apart and would not be drawn in'], scheme: ['worked out how to get what she wanted', 'went about with a plan she told no one'] };
const PAIR: Record<string, string[]> = {
  'accuse+guard': ['counted her store and named a neighbour as the one who would take it'], 'boast+dare': ['swore she would do what none had done, and went to do it'], 'bully+flatter': ['praised those above her and kept the ones below in their place'], 'flaunt+withdraw': ['dressed well, then stayed where only a few could see'],
  'flatter+flaunt': ['made much of others in the hope they would speak of her'], 'boast+give': ['gave much, and made sure everyone knew it'], 'guard+scheme': ['hid what she had and planned how to get more'], 'flatter+withdraw': ['hung about the edge of company, hoping to be asked in'],
  'dare+scheme': ['laid a plan no one else would have risked'], 'accuse+bully': ['blamed the weak for whatever went wrong'], 'boast+flaunt': ['strutted and told of her deeds'], 'give+withdraw': ['left gifts at doors and was not seen'], 'guard+withdraw': ['stayed behind her own door with everything she had'] };
/** Bents and wants are measured against the world's own average, since in a world where nearly everyone leans toward something only the more-than-usual shows. */
const CENTRED = ['fib', 'filch', 'tease', 'show', 'kind', 'goods', 'standing', 'revenge'];
const c01 = (x: number) => Math.max(0, Math.min(1, x));
const u = (w: NativeCivilization, ...k: (string | number)[]) => (hash(`${w.descent.seed}:per:${k.join(':')}`) % 100000) / 100000;
/** The features she carries now, signed 0..1 (negative side as negative). */
function features(w: NativeCivilization, p: NativePerson, here: NativePerson[], adults: NativePerson[]): Record<string, number> {
  const g = gapsOf(w, p), d = desiresOf(w, p, here, adults) as unknown as Record<string, number>, b = p.bent ?? {};
  return { threat: g.threat, prospect: g.prospect, bid: g.bid, worth: g.worth, fib: Math.tanh(b['fib'] ?? 0), filch: Math.tanh(b['filch'] ?? 0), tease: Math.tanh(b['tease'] ?? 0), show: Math.tanh(b['show'] ?? 0), kind: Math.tanh(b['kind'] ?? 0), strain: c01((p.strain ?? 0) - 0.3), goods: c01(d['goods'] ?? 0), standing: c01(d['standing'] ?? 0), revenge: c01(d['revenge'] ?? 0) };
}
export function channelsOf(f: Record<string, number>): Record<Ch, number> {
  const out = Object.fromEntries(CH.map(c => [c, 0])) as Record<Ch, number>;
  for (const [k, v] of Object.entries(f)) { const w = W[k]; if (!w || Math.abs(v) < PERSONA.TH) continue; const eff = v > 0 ? w[0] : w[1]; for (const [c, x] of Object.entries(eff)) out[c as Ch] += x! * Math.abs(v); }
  for (const [a, sa, b, sb, eff] of U) { const va = f[a] ?? 0, vb = f[b] ?? 0; if (va * sa < PERSONA.TH || vb * sb < PERSONA.TH) continue; const m = Math.min(va * sa, vb * sb); for (const [c, x] of Object.entries(eff)) out[c as Ch] += x! * m; }
  for (const c of CH) out[c] = Math.max(0, out[c]);
  return out;
}
/** How she reads: her two strongest channels, as words. */
export const personaOf = (p: NativePerson): string => { const ch = Object.entries(p.persona ?? {}).filter(([, v]) => v >= PERSONA.MIN).sort((a, b) => b[1] - a[1]).slice(0, 2); return ch.length ? ch.map(([c]) => WORD[c as Ch]).join(' and ') : ''; };
/** How her channels bend the share of her day she gives to an act. */
export function personaMult(p: NativePerson, kind: string): number {
  const c = p.persona; if (!PERSONA.on || !c) return 1; const g = c['guard'] ?? 0, f = c['flaunt'] ?? 0, l = c['flatter'] ?? 0, v = c['give'] ?? 0, a = c['withdraw'] ?? 0, d = c['dare'] ?? 0;
  switch (kind) { case 'share': return Math.max(0.2, (1 - 0.6 * Math.min(1, g)) * (1 + 0.8 * Math.min(1.5, v)) * (1 + 0.3 * Math.min(1, l))); case 'swap': return Math.max(0.3, 1 - 0.4 * Math.min(1, g)); case 'greet': return Math.max(0.2, (1 - 0.3 * Math.min(1, g)) * (1 + 0.6 * Math.min(1, l)) * (1 - 0.5 * Math.min(1, a))); case 'play': case 'mark': return 1 + 0.6 * Math.min(1.5, f); case 'rest': return 1 + 0.5 * Math.min(1, a); case 'work': return 1 + 0.3 * Math.min(1, d); default: return 1; }
}
/** How far she will risk a wrong, and a blow, by what she is. */
export const personaRisk = (p: NativePerson, kind: 'steal' | 'injure') => { if (!PERSONA.on || !p.persona) return 1; const c = p.persona; return kind === 'steal' ? 1 + 0.4 * Math.min(1.5, c['dare'] ?? 0) + 0.4 * Math.min(1.5, c['scheme'] ?? 0) : 1 + 0.5 * Math.min(1.5, c['bully'] ?? 0); };
const ring = (p: NativePerson, t: number, src: string) => { (p.dayRing ??= []).push({ t, kind: 'persona', src }); if (p.dayRing.length > 8) p.dayRing.shift(); PSTATS.said[src] = (PSTATS.said[src] ?? 0) + 1; };
export const personaLine = (src: string, seed: string): string => { const lines = PAIR[src] ?? (src.includes('+') ? undefined : SINGLE[src as Ch]); if (lines) return lines[hash(seed) % lines.length]!; const [a, b] = src.split('+') as [Ch, Ch]; return `${SINGLE[a]![hash(seed) % SINGLE[a]!.length]}, and ${SINGLE[b]![hash(seed + 'b') % SINGLE[b]!.length]}`; };

/** What she is and how she is, said now and then: her work, her fairness, her sickness. */
function stateRings(w: NativeCivilization, p: NativePerson, tick: number) {
  const note = (kind: string, src?: string) => { const r = (p.dayRing ??= []); if (r.some(x => x.kind === kind && tick - x.t < 800)) return; r.push({ t: tick, kind, ...(src ? { src } : {}) }); if (r.length > 8) r.shift(); PSTATS.said[kind] = (PSTATS.said[kind] ?? 0) + 1; };
  const o = occupationOf(p); if (o !== 'general' && u(w, 'ply', p.id, tick) < 0.2) note('ply', o);
  if ((p.looks ?? 0) > 0.85 && u(w, 'fairr', p.id, tick) < 0.1) note('fair'); if ((p.health ?? 1) < 0.5 && u(w, 'ail', p.id, tick) < 0.3) note('ail');
}
export function stepPersona(w: NativeCivilization, tick: number) {
  if (!PERSONA.on || !TEMPER.on || tick % PERSONA.EVERY) return; PSTATS.steps++;
  const live = w.people.filter(p => p.diedAt === undefined), by = new Map<string, NativePerson[]>(); for (const p of live) (by.get(p.siteId) ?? by.set(p.siteId, []).get(p.siteId)!).push(p);
  const raw = new Map<string, Record<string, number>>(), mean: Record<string, number> = {}; for (const p of live) { if (juvenile(p, tick) || !p.feel) continue; const here = by.get(p.siteId) ?? [], f = features(w, p, here, here.filter(q => !juvenile(q, tick))); raw.set(p.id, f); for (const k of CENTRED) mean[k] = (mean[k] ?? 0) + (f[k] ?? 0) / Math.max(1, live.length); }
  const cs = new Map<string, Record<Ch, number>>(), cm: Record<string, number> = {};
  for (const p of live) { const f0 = raw.get(p.id); if (!f0) continue; const f = { ...f0 }; for (const k of CENTRED) f[k] = (f[k] ?? 0) - (mean[k] ?? 0); cs.set(p.id, channelsOf(f)); }
  for (const k of CH) { const xs = [...cs.values()].map(c => c[k]).sort((a, b) => a - b); cm[k] = xs.length ? xs[Math.floor(xs.length / 2)]! : 0; }
  for (const p of live) {
    const c0 = cs.get(p.id); if (!c0) continue; const c = { ...c0 }; for (const k of CH) c[k] = Math.max(0, c[k] - cm[k]!);
    stateRings(w, p, tick); p.persona = Object.fromEntries(CH.filter(k => c[k] >= 0.05).map(k => [k, +c[k].toFixed(2)])); PSTATS.people++;
    const top = Object.entries(c).filter(([, v]) => v >= PERSONA.MIN).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k]) => k as Ch); if (top.length >= 2) { PSTATS.withTwo++; const key = [...top].sort().join('+'); PSTATS.pairs[key] = (PSTATS.pairs[key] ?? 0) + 1; } for (const k of top) PSTATS.singles[k] = (PSTATS.singles[k] ?? 0) + 1;
    if (top.length && u(w, 'say', p.id, tick) < PERSONA.SAY * Math.min(1, c[top[0]!])) ring(p, tick, top.length >= 2 && u(w, 'two', p.id, tick) < 0.6 ? [...top].sort().join('+') : top[0]!);
  }
}
