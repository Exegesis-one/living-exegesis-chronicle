// A person's theory: what she has come to believe causes harm, built the way Kuhn says a paradigm is: early teaching sets the first
// frame, high-impact wounds weigh heavily, each repetition adds a layer, and once the frame is laden it decides what she notices and how a
// new harm is read. Nothing is invented here: it is read off what the engine already records, the wounds she took, what she named as their
// cause (native-attribution: the true cause, the place she was in, or someone near), the beliefs that grew from that (native-expect:
// strength, confirmations, misses), and what her parents' wounds taught her. Frame is one of
//   cause  — she names the thing that did it (the hunt, the water, the cold)
//   place  — she names where it happened
//   person — she names someone near
import type { NativeCivilization, NativePerson } from './native-civilization';
import { LEARNING_PERIOD } from './native-power';
import type { LifeEvent } from './native-power';

export type Frame = 'cause' | 'place' | 'person';
export const THEORY = { EARLY: 2, TAUGHT: 3, DEPTH: 2, FIRM: 0.6, LAID: 6 };
export interface Wound { tick: number; truth: string; frame: Frame; said: string; siteId: string; other?: string; value: number; early: boolean; weight: number }
export interface Tenet { cause: string; s: number; n: number; miss: number }
export interface Theory {
  frame: Frame; share: Record<Frame, number>; laid: number; wounds: Wound[]; taught: Record<Frame, number> | undefined; tenets: Tenet[];
  /** a firm belief she has seen fail: what a laden frame must explain away */ anomalies: Tenet[]; mature: boolean;
}
const byPerson = new WeakMap<object, Map<string, LifeEvent[]>>();
const woundsOf = (w: NativeCivilization, id: string): LifeEvent[] => {
  const evs = w.lifeEvents ?? []; let m = byPerson.get(evs);
  if (!m) { m = new Map(); for (const e of evs) if (e.kind === 'wound') { const a = m.get(e.personId); if (a) a.push(e); else m.set(e.personId, [e]); } byPerson.set(evs, m); }
  return m.get(id) ?? [];
};
const frameOf = (said: string | undefined, truth: string): Frame => !said || said === truth || (!said.startsWith('place:') && !said.startsWith('person:')) ? 'cause' : said.startsWith('place:') ? 'place' : 'person';
const FRAMES: Frame[] = ['cause', 'place', 'person'], zero = (): Record<Frame, number> => ({ cause: 0, place: 0, person: 0 });
const cache = new WeakMap<object, Map<string, Theory>>();
export function theoryOf(w: NativeCivilization, p: NativePerson, depth = THEORY.DEPTH): Theory {
  let m = cache.get(w); if (!m || (m as Map<string, Theory> & { t?: number }).t !== w.ticks) { m = new Map(); (m as Map<string, Theory> & { t?: number }).t = w.ticks; cache.set(w, m); }
  const key = `${p.id}:${depth}`, hit = m.get(key); if (hit) return hit;
  const born = p.bornAt ?? -LEARNING_PERIOD, wounds: Wound[] = woundsOf(w, p.id).map(e => {
    const truth = (e.ref ?? '').replace(/^cause:/, ''), early = e.tick - born <= LEARNING_PERIOD;
    return { tick: e.tick, truth, frame: frameOf(e.said, truth), said: e.said ?? truth, siteId: e.siteId, ...(e.other ? { other: e.other } : {}), value: e.value, early, weight: (0.5 + e.value) * (early ? THEORY.EARLY : 1) };
  });
  // early teaching: what the ones who raised her had come to believe, as a first frame worth a few wounds
  let taught: Record<Frame, number> | undefined;
  if (depth > 0 && p.parentIds?.length) {
    const ps = p.parentIds.map(id => w.people.find(x => x.id === id)).filter((x): x is NativePerson => !!x);
    if (ps.length) { const t = zero(); for (const q of ps) { const th = theoryOf(w, q, depth - 1); for (const f of FRAMES) t[f] += th.share[f] / ps.length; } taught = t; }
  }
  const sum = zero(); if (taught) for (const f of FRAMES) sum[f] += taught[f] * THEORY.TAUGHT; for (const x of wounds) sum[x.frame] += x.weight;
  const tot = FRAMES.reduce((a, f) => a + sum[f], 0), share = zero(); for (const f of FRAMES) share[f] = tot ? sum[f] / tot : 1 / 3;
  const frame = FRAMES.slice().sort((a, b) => share[b] - share[a] || (a < b ? -1 : 1))[0]!;
  const tenets: Tenet[] = Object.entries(p.expect ?? {}).filter(([k, e]) => k.endsWith('>harm') && e.s >= THEORY.FIRM).map(([k, e]) => ({ cause: k.slice(0, -5), s: e.s, n: e.n, miss: e.miss })).sort((a, b) => b.s * Math.log1p(b.n) - a.s * Math.log1p(a.n));
  const th: Theory = { frame, share, laid: wounds.length, wounds, taught, tenets, anomalies: tenets.filter(t => t.miss > 0), mature: wounds.length >= THEORY.LAID && share[frame] >= 0.5 };
  m.set(key, th); return th;
}
