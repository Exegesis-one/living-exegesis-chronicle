// Small causal models (default off, `MODEL.on`, needs WEB.on): a person holds a few hypotheses of the form "this thing I can see, so many years back, goes with how the year turns out for me", some only when a second thing she sees is high or low.
// Nothing is named for her. What she can see are unlabelled readings (she does not know what they are readings of); what she feels is how the year went, which she judges against the years she has lived, not against a class someone defined.
// She tests every hypothesis her own few years allow, keeps those her own record supports best, and acts when what they predict is well off her usual. She does not hold conclusions from others: she looks where a well-fed neighbour looks and tries the links that one is trying, and her own years confirm or drop them.
// Rates are this engine's posits.
import type { NativePerson } from './native-civilization';

export interface Link { i: number; lag: number; gate?: { j: number; high: boolean } }
export interface Mind { att: number[]; X: number[][]; Y: number[]; links: Link[]; hint?: Link[]; took?: number }
export const MODEL = { on: false, ATTEND: 4, MINN: 6, KEEP: 3, MAXH: 24, LOOK: 0.3, NEED: 0.3, MARGIN: 0.5, RECALL: 0, STATS: { fits: 0, gated: 0, copied: 0, held: 0, byLen: {} as Record<number, [number, number]> } };
declare module './native-civilization' { interface NativePerson { causal?: Mind | undefined } }

const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / (a.length || 1), sd = (a: number[]) => { const m = mean(a); return Math.sqrt(mean(a.map(v => (v - m) ** 2))); };
const slope = (x: number[], y: number[]) => { const mx = mean(x), my = mean(y); let c = 0, v = 0, d = 0; for (let k = 0; k < x.length; k++) { c += (x[k]! - mx) * (y[k]! - my); v += (x[k]! - mx) ** 2; d += (y[k]! - my) ** 2; } return { b: v > 1e-9 ? c / v : 0, r: v > 1e-9 && d > 1e-9 ? c / Math.sqrt(v * d) : 0 }; };
/** Her reading of thing `i` as it stood `lag` years before year index `t` of her record (undefined if before she began). */
const rd = (m: Mind, t: number, i: number, lag: number) => { const row = m.X[t - lag]; return row ? row[m.att.indexOf(i)] : undefined; };
/** For a link, the (reading, outcome) pairs her own record gives, where the gate (if any) holds. */
function pairs(m: Mind, l: Link, upTo = m.Y.length, medJ?: number) { const xs: number[] = [], ys: number[] = []; for (let t = 0; t < upTo; t++) { const x = rd(m, t, l.i, l.lag); if (x === undefined) continue; if (l.gate) { const g = rd(m, t, l.gate.j, l.lag); if (g === undefined || (l.gate.high ? g < (medJ ?? 0) : g > (medJ ?? 0))) continue; } xs.push(x); ys.push(m.Y[t]!); } return { xs, ys }; }
const medianOf = (m: Mind, j: number, lag: number) => { const v = m.X.map((_, t) => rd(m, t, j, lag)).filter((x): x is number => x !== undefined).sort((a, b) => a - b); return v.length ? v[v.length >> 1]! : 0; };

/** She begins looking at a few of the unlabelled readings, picked by nothing she knows. */
export const mindOf = (p: NativePerson, nPercepts: number, pick: (k: number) => number): Mind => (p.causal ??= { att: [...new Set(Array.from({ length: MODEL.ATTEND }, (_, k) => 1 + Math.floor(pick(k) * (nPercepts - 1))))], X: [], Y: [], links: [] });

/** Early in the year she looks at what she attends to. */
export function see(p: NativePerson, ob: number[], nPercepts: number, pick: (k: number) => number) { const m = mindOf(p, nPercepts, pick); m.took = m.X.length; m.X[m.X.length] = m.att.map(i => ob[i] ?? 0); }

/** When the year is over she adds how it went to her record, and refits. */
export function learn(p: NativePerson, felt: number) {
  const m = p.causal; if (!m || m.took === undefined || m.X.length !== m.Y.length + 1) return; m.Y.push(felt); if (m.Y.length > MODEL.MAXH) { m.Y.shift(); m.X.shift(); }
  if (m.Y.length < MODEL.MINN) return; MODEL.STATS.fits++;
  const cand: Link[] = []; for (const i of m.att) for (const lag of [0, 1, 2]) { cand.push({ i, lag }); for (const j of m.att) if (j !== i) for (const high of [true, false]) cand.push({ i, lag, gate: { j, high } }); }
  for (const h of m.hint ?? []) if (m.att.includes(h.i) && (!h.gate || m.att.includes(h.gate.j)) && !cand.some(c => c.i === h.i && c.lag === h.lag && c.gate?.j === h.gate?.j && c.gate?.high === h.gate?.high)) cand.push(h);
  const scored = cand.map(l => { const med = l.gate ? medianOf(m, l.gate.j, l.lag) : undefined, { xs, ys } = pairs(m, l, m.Y.length, med); if (xs.length < MODEL.MINN) return undefined; const { r } = slope(xs, ys); return { l, score: Math.abs(r) * Math.sqrt(xs.length - 2) - (l.gate ? 1.0 : 0) }; }).filter((x): x is { l: Link; score: number } => !!x && x.score > 2).sort((a, b) => b.score - a.score);
  m.links = scored.slice(0, MODEL.KEEP).map(x => x.l); { const b = (MODEL.STATS.byLen[m.Y.length] ??= [0, 0]); b[0]++; if (m.links.length) b[1]++; } if (m.links.some(l => l.gate)) MODEL.STATS.gated++; if (m.links.length) MODEL.STATS.held++;
}

/** What her held links lead her to expect of the coming year, set against the years she has lived (undefined if she holds nothing). */
export function ready(p: NativePerson): 'lean' | 'glut' | undefined {
  const m = p.causal; if (!m || !m.links.length || m.Y.length < MODEL.MINN || m.X.length !== m.Y.length + 1) return undefined; const t = m.Y.length, ys: number[] = [];
  for (const l of m.links) { const med = l.gate ? medianOf(m, l.gate.j, l.lag) : undefined, x = rd(m, t, l.i, l.lag); if (x === undefined) continue; if (l.gate) { const g = rd(m, t, l.gate.j, l.lag); if (g === undefined || (l.gate.high ? g < med! : g > med!)) continue; } const { xs, ys: yy } = pairs(m, l, m.Y.length, med), { b } = slope(xs, yy); ys.push(mean(yy) + b * (x - mean(xs))); }
  if (!ys.length) return undefined; const e = mean(ys), mu = mean(m.Y), s = sd(m.Y); if (s < 1e-6) return undefined;
  return e < mu - MODEL.MARGIN * s ? 'lean' : e > mu + MODEL.MARGIN * s ? 'glut' : undefined;
}

/** She looks where a well-fed neighbour looks and tries what that one is trying: attention and hypotheses move, never conclusions. */
export function imitate(p: NativePerson, others: NativePerson[], roll: number) {
  const m = p.causal; if (!m || roll >= MODEL.LOOK) return; const best = others.filter(q => q !== p && q.causal?.links.length).sort((a, b) => (b.store ?? 0) - (a.store ?? 0))[0]; if (!best || (best.store ?? 0) <= (p.store ?? 0)) return;
  const ls = best.causal!.links, i = ls[0]!.i; if (!m.att.includes(i)) { m.att[m.att.length - 1] = i; m.X.length = 0; m.Y.length = 0; m.links = []; } // a new thing to watch starts her record afresh
  if (MODEL.RECALL > 0 && m.Y.length < MODEL.RECALL) { // she hears how past years went (the readings and what came of them, not what to conclude) and tests her hypotheses on that as on her own
    const b = best.causal!, rows: number[][] = [], ys: number[] = [];
    for (let t = Math.max(0, b.Y.length - MODEL.RECALL); t < b.Y.length; t++) { const row = m.att.map(a => { const k = b.att.indexOf(a); return k < 0 ? NaN : b.X[t]![k]!; }); if (row.every(Number.isFinite)) { rows.push(row); ys.push(b.Y[t]!); } }
    if (rows.length > m.Y.length) { const cur = m.X.length === m.Y.length + 1 ? m.X[m.X.length - 1] : undefined; m.X = cur ? [...rows, cur] : rows; m.Y = ys; } // the reading of the year in progress stays, so the record keeps its shape
  }
  m.hint = ls.map(l => ({ ...l, ...(l.gate ? { gate: { ...l.gate } } : {}) })); MODEL.STATS.copied++;
}
