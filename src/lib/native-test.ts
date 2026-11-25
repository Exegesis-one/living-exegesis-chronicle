// Personality test: a read-time questionnaire anyone may take (no state, no switch needed beyond the ones whose traits it reads).
// Each scale is a signed score centred on the world's own median and spread, so every pole of every scale is open to everyone,
// and each world fills the space differently. Nothing is assigned; the test only reads what the other modules made.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { gapsOf } from './native-temper';
import { attuneZ, focusZ } from './native-attune';
import { skillOf, willOf2 } from './native-switch';

export interface Scale { key: string; lo: string; hi: string; read: (w: NativeCivilization, p: NativePerson) => number }
const b = (p: NativePerson, k: string) => Math.tanh(p.bent?.[k] ?? 0);
export const SCALES: Scale[] = [
  { key: 'threat', lo: 'heedless', hi: 'wary', read: (w, p) => gapsOf(w, p).threat },
  { key: 'prospect', lo: 'despairing', hi: 'bold', read: (w, p) => gapsOf(w, p).prospect },
  { key: 'bid', lo: 'aloof', hi: 'eager to please', read: (w, p) => gapsOf(w, p).bid },
  { key: 'worth', lo: 'humble', hi: 'vain', read: (w, p) => gapsOf(w, p).worth },
  { key: 'attune', lo: 'literal', hi: 'quick at people', read: (w, p) => attuneZ(w, p) },
  { key: 'focus', lo: 'many-sided', hi: 'single-minded', read: (w, p) => focusZ(w, p) },
  { key: 'fib', lo: 'candid', hi: 'deceitful', read: (_w, p) => b(p, 'fib') },
  { key: 'filch', lo: 'scrupulous', hi: 'light-fingered', read: (_w, p) => b(p, 'filch') },
  { key: 'tease', lo: 'gentle', hi: 'cutting', read: (_w, p) => b(p, 'tease') },
  { key: 'show', lo: 'modest', hi: 'showy', read: (_w, p) => b(p, 'show') },
  { key: 'kind', lo: 'hard', hi: 'kind', read: (_w, p) => b(p, 'kind') },
  { key: 'switch', lo: 'one face', hi: 'many faces', read: (w, p) => skillOf(w, p) - willOf2(w, p) + skillOf(w, p) },
  { key: 'strain', lo: 'at ease', hi: 'strained', read: (_w, p) => p.strain ?? 0 },
];
const med = (xs: number[]) => { const s = [...xs].sort((a, c) => a - c); return s.length ? s[Math.floor(s.length / 2)]! : 0; };
const iqr = (xs: number[]) => { if (xs.length < 4) return 0.2; const s = [...xs].sort((a, c) => a - c); return Math.max(0.02, (s[Math.floor(s.length * 0.75)]! - s[Math.floor(s.length * 0.25)]!) / 1.35); };
export interface Result { id: string; z: Record<string, number>; poles: string[]; type: string }
/** Give the test to everyone alive; each score is a z against the world's median and spread. A pole is named past ±TH. */
export function administer(w: NativeCivilization, TH = 1): Result[] {
  const live = w.people.filter(p => p.diedAt === undefined && p.feel), raw = new Map<string, Record<string, number>>();
  for (const p of live) raw.set(p.id, Object.fromEntries(SCALES.map(s => [s.key, s.read(w, p)])));
  const stat: Record<string, [number, number]> = {}; for (const s of SCALES) { const xs = live.map(p => raw.get(p.id)![s.key]!); stat[s.key] = [med(xs), iqr(xs)]; }
  return live.map(p => { const z: Record<string, number> = {}, poles: string[] = []; for (const s of SCALES) { const [m, sd] = stat[s.key]!; const v = (raw.get(p.id)![s.key]! - m) / sd; z[s.key] = +v.toFixed(2); if (v > TH) poles.push(s.hi); else if (v < -TH) poles.push(s.lo); } return { id: p.id, z, poles, type: poles.length ? poles.sort().join(' + ') : 'even-keeled' }; });
}
/** Which poles the world has given anyone, and how many hold each. */
export function mix(rs: Result[]) { const c: Record<string, number> = {}; for (const r of rs) for (const x of r.poles) c[x] = (c[x] ?? 0) + 1; const types = new Set(rs.map(r => r.type)); return { people: rs.length, poles: c, polesOpen: Object.keys(c).length, polesTotal: SCALES.length * 2, types: types.size, evenKeeled: rs.filter(r => !r.poles.length).length }; }
