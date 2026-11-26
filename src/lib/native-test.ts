// Personality test: a read-time questionnaire anyone may take (no state, no switch needed beyond the ones whose traits it reads).
// Each scale is a signed score centred on the world's own median and spread, so every pole of every scale is open to everyone,
// and each world fills the space differently. Nothing is assigned; the test only reads what the other modules made.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { gapsOf } from './native-temper';
import { attuneZ, focusZ } from './native-attune';
import { skillOf, willOf2 } from './native-switch';
import { leanOf, driveOf, NOVELTY } from './native-kinship';

export interface Scale { key: string; lo: string; hi: string; read: (w: NativeCivilization, p: NativePerson) => number }
const b = (p: NativePerson, k: string) => Math.tanh(p.bent?.[k] ?? 0);
/** Hold the stories her neighbours hold (read from what she holds against her site): many held and shared reads as devout, few as unobservant. */
const piety = (w: NativeCivilization, p: NativePerson) => { const here = w.people.filter(q => q.siteId === p.siteId && q.id !== p.id && q.diedAt === undefined); if (!here.length) return 0; let s = 0; for (const e of p.etiologies ?? []) { const same = here.filter(q => (q.etiologies ?? []).some(x => x.practiceId === e.practiceId && x.causeKind === e.causeKind && x.causeId === e.causeId)).length; s += same / here.length; } return s; };
/** Jests that landed (native-discourse.ts keeps them as `c:jest:move`). */
const humour = (p: NativePerson) => { let ok = 0, n = 0; for (const [k, g] of Object.entries(p.disc ?? {})) if (k.split(':')[1] === 'jest') { ok += g.ok; n += g.n; } return n ? ok + 0.5 * ok / n : 0; };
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
  { key: 'dil', lo: 'unstable', hi: 'diligent', read: (_w, p) => p.tr?.dil ?? 0 },
  { key: 'imp', lo: 'deliberate', hi: 'impulsive', read: (_w, p) => p.tr?.imp ?? 0 },
  { key: 'envy', lo: 'content', hi: 'envious', read: (_w, p) => p.tr?.envy ?? 0 },
  { key: 'jeal', lo: 'trusting', hi: 'jealous', read: (_w, p) => p.tr?.jeal ?? 0 },
  { key: 'grat', lo: 'unmindful', hi: 'grateful', read: (_w, p) => p.tr?.grat ?? 0 },
  { key: 'loyal', lo: 'fair-weather', hi: 'loyal', read: (_w, p) => p.tr?.loyal ?? 0 },
  { key: 'grief', lo: 'unmourning', hi: 'grieving', read: (_w, p) => p.tr?.grief ?? 0 },
  { key: 'forg', lo: 'grudging', hi: 'forgiving', read: (_w, p) => p.tr?.forg ?? 0 },
  { key: 'spite', lo: 'spiteless', hi: 'spiteful', read: (_w, p) => p.tr?.spite ?? 0 },
  { key: 'cre', lo: 'conventional', hi: 'inventive', read: (_w, p) => p.tr?.cre ?? 0 },
  { key: 'lean', lo: 'drawn to the other sex', hi: 'drawn to the same sex', read: (w, p) => leanOf(w, p) },
  { key: 'give', lo: 'acquisitive', hi: 'unacquisitive', read: (_w, p) => p.tr?.give ?? 0 },
  { key: 'live', lo: 'subdued', hi: 'lively', read: (_w, p) => p.tr?.live ?? 0 },
  { key: 'perf', lo: 'easily satisfied', hi: 'exacting', read: (_w, p) => p.tr?.perf ?? 0 },
  { key: 'art', lo: 'plain-eyed', hi: 'aesthetic', read: (_w, p) => p.tr?.art ?? 0 },
  { key: 'piety', lo: 'unobservant', hi: 'devout', read: (w, p) => piety(w, p) },
  { key: 'humour', lo: 'earnest', hi: 'witty', read: (_w, p) => humour(p) },
  { key: 'drive', lo: 'faithful', hi: 'roving', read: (w, p) => NOVELTY.on ? driveOf(w, p) : 0 },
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

/** The standard inventories (HEXACO facets, Dark Tetrad, and traits the literature adds), each with the scales that carry it here. `[]` = nothing in the world feeds it. */
export const INVENTORY: [string, string, string[]][] = [
  ['HEXACO', 'sincerity', ['fib']], ['HEXACO', 'fairness', ['filch']], ['HEXACO', 'greed avoidance', ['give']], ['HEXACO', 'modesty', ['worth', 'show']],
  ['HEXACO', 'fearfulness', ['threat']], ['HEXACO', 'anxiety', ['strain']], ['HEXACO', 'dependence', ['bid']], ['HEXACO', 'sentimentality', ['grief']],
  ['HEXACO', 'social self-esteem', ['worth', 'prospect']], ['HEXACO', 'social boldness', ['prospect']], ['HEXACO', 'sociability', ['bid']], ['HEXACO', 'liveliness', ['live']],
  ['HEXACO', 'forgiveness', ['forg']], ['HEXACO', 'gentleness', ['tease']], ['HEXACO', 'flexibility', ['switch']], ['HEXACO', 'patience', ['imp']],
  ['HEXACO', 'organization', ['dil']], ['HEXACO', 'diligence', ['dil']], ['HEXACO', 'perfectionism', ['perf']], ['HEXACO', 'prudence', ['threat']],
  ['HEXACO', 'aesthetic appreciation', ['art']], ['HEXACO', 'inquisitiveness', ['focus']], ['HEXACO', 'creativity', ['cre']], ['HEXACO', 'unconventionality', ['attune']],
  ['Dark', 'machiavellianism', ['fib', 'switch']], ['Dark', 'narcissism', ['worth', 'show']], ['Dark', 'psychopathy', ['kind', 'filch']], ['Dark', 'sadism', ['tease']],
  ['Other', 'empathy', ['attune', 'kind']], ['Other', 'envy', ['envy']], ['Other', 'jealousy', ['jeal']], ['Other', 'grief', ['grief']], ['Other', 'loyalty', ['loyal']], ['Other', 'piety', ['piety']],
  ['Other', 'humour', ['humour']], ['Other', 'impulsivity', ['imp']], ['Other', 'curiosity', ['focus']], ['Other', 'grit', ['dil']], ['Other', 'gratitude', ['grat']], ['Other', 'spite', ['spite']], ['Other', 'shame', ['strain']],
];
const corr = (a: number[], b: number[]) => { const n = a.length, ma = a.reduce((x, y) => x + y, 0) / n, mb = b.reduce((x, y) => x + y, 0) / n; let s = 0, va = 0, vb = 0; for (let i = 0; i < n; i++) { s += (a[i]! - ma) * (b[i]! - mb); va += (a[i]! - ma) ** 2; vb += (b[i]! - mb) ** 2; } return va && vb ? s / Math.sqrt(va * vb) : 0; };
/** What the test says is missing: traits nothing feeds; poles nobody holds in this world; scales that say the same thing. */
export function gaps(rs: Result[]) {
  const m = mix(rs), held = new Set(Object.keys(m.poles)), emptyPoles = SCALES.flatMap(s => [s.lo, s.hi]).filter(x => !held.has(x));
  const unfed = INVENTORY.filter(([, , f]) => !f.length).map(([g, n]) => `${g}:${n}`), thin = INVENTORY.filter(([, , f]) => f.length && f.every(k => SCALES.find(s => s.key === k) && SCALES.every(() => true)) && f.length === 1).map(([, n, f]) => `${n}<-${f[0]}`);
  const redundant: string[] = []; for (let i = 0; i < SCALES.length; i++) for (let j = i + 1; j < SCALES.length; j++) { const r = corr(rs.map(x => x.z[SCALES[i]!.key]!), rs.map(x => x.z[SCALES[j]!.key]!)); if (Math.abs(r) > 0.6) redundant.push(`${SCALES[i]!.key}~${SCALES[j]!.key}:${r.toFixed(2)}`); }
  return { emptyPoles, unfed, unfedShare: +(unfed.length / INVENTORY.length).toFixed(2), thin, redundant };
}
