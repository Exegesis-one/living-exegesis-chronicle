// Historical Physics Provenance Audit, v1 — instrumentation only (observe, measure, rank; no prescriptions).
// Decision point instrumented: functional-niche pressure ranking → apparatus niche (functional-niches.ts →
// civilization-metabolism.ts). Other subsystems are NOT yet instrumented and are listed as such in the output.
//
// Three separate measurements per term:
//   1. Provenance composition — what class of input the term reads and what kind of authored number scales it.
//   2. Effective causal influence — ablate the term (set to 0) and count how often the #1 niche flips.
//   3. Sensitivity profile — each term's share of the winning niche's pressure.
// Causal Mass v1 = flip rate × (1 if the term's input is semantic/authored, else 0). Version 1, not a law.
//
// The demand formula is re-expressed here so terms can be ablated individually; a self-check aborts the run if
// the re-expression drifts from functionalProfile(), so the audit cannot silently measure a stale copy.
// Run: bun scripts/audit-reverse-lineage.ts [seeds=10] [prehistoryTicks=240]
import { beginAmnesiac, type AmnesiacState, type Community } from '../src/lib/amnesiac';
import { rng } from '../src/lib/library';
import { functionalProfile } from '../src/lib/functional-niches';
import { proposeApparatus } from '../src/lib/civilization-metabolism';
import { groundOf } from '../src/lib/niche';
import { lifeOf } from '../src/lib/livelihood';
import { unit } from '../src/lib/replicators';
import { FUNCTIONAL_NICHES, type FunctionalNiche } from '../src/lib/apparatus-types';
import { writeFileSync, mkdirSync } from 'node:fs';

type InputClass = 'physical' | 'ledger' | 'semantic' | 'authored-constant';
type Term = { id: string; niche: FunctionalNiche; input: string; inputClass: InputClass; coefficient: number; coefficientKind: 'authored-constant' | 'authored-weight' };

const WET = /marsh|river|water|fog|fen|bog/i, HIGH = /mountain|ridge|hill|height|crag/i;
// Mirrors functional-niches.ts:83. Inputs: wet/high are regex tests on narrative text (semantic);
// hungry/empty/density/friction read live resident/community state (physical); losses reads ledger events.
const TERMS: Term[] = [
  ['Observation', 'const', 0.35], ['Observation', 'wet', 0.6], ['Observation', 'losses', 0.3],
  ['Communication', 'const', 0.25], ['Communication', 'density', 0.5], ['Communication', 'wet', 0.5],
  ['Memory', 'const', 0.3], ['Memory', 'losses', 0.5], ['Memory', 'density', 0.25],
  ['Transit', 'const', 0.3], ['Transit', 'wet', 0.5], ['Transit', 'high', 0.6],
  ['Energy', 'const', 0.3], ['Energy', 'empty', 0.7],
  ['Agriculture', 'const', 0.25], ['Agriculture', 'hungry', 1],
  ['Authority', 'const', 0.25], ['Authority', 'friction', 1],
  ['Measurement', 'const', 0.3], ['Measurement', 'density', 0.5], ['Measurement', 'empty', 0.2],
].map(([niche, input, coefficient]) => ({
  id: `${niche}.${input}`, niche: niche as FunctionalNiche, input: input as string, coefficient: coefficient as number,
  inputClass: (input === 'const' ? 'authored-constant' : input === 'wet' || input === 'high' ? 'semantic' : input === 'losses' ? 'ledger' : 'physical') as InputClass,
  coefficientKind: input === 'const' ? 'authored-constant' : 'authored-weight',
}));
const ATTENTION_FLOOR = 0.25, APPARATUS_THRESHOLD = 0.2; // functional-niches.ts:92, civilization-metabolism.ts:51

function inputsOf(s: AmnesiacState, g: Community, groundText: string) {
  const people = s.characters.filter(c => g.residents.includes(c.id) && c.diedAt === undefined), count = Math.max(1, people.length);
  const tick = s.world?.ticks ?? 0;
  const recent = (s.world?.events ?? []).filter(e => e.settlementId === g.id && (e.tick ?? 0) < tick && (e.tick ?? 0) >= tick - 240);
  return {
    const: 1, wet: WET.test(groundText) ? 1 : 0, high: HIGH.test(groundText) ? 1 : 0,
    hungry: people.filter(c => lifeOf(c).food <= 2).length / count,
    empty: people.filter(c => Object.values(lifeOf(c).stores).reduce((v, n) => v + (n ?? 0), 0) < 3).length / count,
    friction: unit((g.resentment ?? 0) / 6 + people.filter(c => Object.values(c.bonds ?? {}).some(v => v < -1)).length / count),
    losses: Math.min(1, recent.filter(e => /death|wreck|flood|blight/.test(e.kind)).length / count),
    density: unit(people.length / 20),
  } as Record<string, number>;
}
const siteOnlyGround = (s: AmnesiacState, g: Community) => { const p = s.world?.infill.find(p => p.id === g.siteId); return p ? `${p.terrain} ${p.name} ${p.description} ${p.fauna ?? ''}` : ''; };

type Knock = { terms?: Set<string>; noAttention?: boolean; noCapacity?: boolean; inputs?: Record<string, number> };
function pressures(inp: Record<string, number>, att: Record<FunctionalNiche, number>, cap: Record<FunctionalNiche, number>, k: Knock = {}) {
  const out = {} as Record<FunctionalNiche, number>;
  for (const n of FUNCTIONAL_NICHES) {
    const d = TERMS.filter(t => t.niche === n && !k.terms?.has(t.id)).reduce((v, t) => v + t.coefficient * (k.inputs ?? inp)[t.input], 0);
    out[n] = d * (ATTENTION_FLOOR + (k.noAttention ? 0 : att[n])) / (1 + (k.noCapacity ? 0 : cap[n]));
  }
  return out;
}
const top = (p: Record<FunctionalNiche, number>) => [...FUNCTIONAL_NICHES].sort((a, b) => p[b] - p[a])[0];

const N = Number(process.argv[2] ?? 10), PRE = Number(process.argv[3] ?? 240);
const ablations: Record<string, Knock> = {
  ...Object.fromEntries(TERMS.map(t => [`term:${t.id}`, { terms: new Set([t.id]) }])),
  'input:wet (all niches)': { terms: new Set(TERMS.filter(t => t.input === 'wet').map(t => t.id)) },
  'input:high (all niches)': { terms: new Set(TERMS.filter(t => t.input === 'high').map(t => t.id)) },
  'class:all authored constants': { terms: new Set(TERMS.filter(t => t.input === 'const').map(t => t.id)) },
  'class:all semantic terrain terms': { terms: new Set(TERMS.filter(t => t.inputClass === 'semantic').map(t => t.id)) },
  'attention multiplier (regex attention)': { noAttention: true },
  'capacity damping': { noCapacity: true },
};
const flips: Record<string, number> = Object.fromEntries(Object.keys(ablations).map(k => [k, 0]));
const winners: Record<string, number> = {}, siteOnlyWinners: Record<string, number> = {}, apparatusNiches: Record<string, number> = {};
const sens: Record<string, { sum: number; n: number }> = {};
const comp: Record<InputClass | 'attention', number> = { physical: 0, ledger: 0, semantic: 0, 'authored-constant': 0, attention: 0 };
let communities = 0, aboveThreshold = 0, nichesTotal = 0, siteOnlyFlips = 0, wetAgg = 0, highAgg = 0, wetSite = 0, highSite = 0, proposals = 0;

for (let i = 0; i < N; i++) {
  const s = beginAmnesiac(rng(1000 + i * 7919), PRE);
  for (const g of s.world?.communities ?? []) {
    communities++;
    const prof = functionalProfile(s, g), inp = inputsOf(s, g, groundOf(s, g));
    const p = pressures(inp, prof.attention, prof.capacity);
    for (const n of FUNCTIONAL_NICHES) if (Math.abs(Math.round(p[n] * 1000) / 1000 - prof.pressures[n]) > 0.0015)
      throw new Error(`Self-check failed: re-expressed ${n} pressure ${p[n]} ≠ engine ${prof.pressures[n]} — functional-niches.ts changed; update TERMS.`);
    const win = top(p); winners[win] = (winners[win] ?? 0) + 1;
    for (const n of FUNCTIONAL_NICHES) { nichesTotal++; if (p[n] >= APPARATUS_THRESHOLD) aboveThreshold++; }
    for (const [k, knock] of Object.entries(ablations)) if (top(pressures(inp, prof.attention, prof.capacity, knock)) !== win) flips[k]++;
    // Sensitivity: share of the winner's pressure carried by each term, plus the attention-multiplier share.
    const mult = (ATTENTION_FLOOR + prof.attention[win]) / (1 + prof.capacity[win]);
    const parts = TERMS.filter(t => t.niche === win).map(t => [t.id, t.coefficient * inp[t.input] * ATTENTION_FLOOR / (1 + prof.capacity[win])] as const);
    const attnPart = p[win] - parts.reduce((v, [, x]) => v + x, 0);
    for (const [id, x] of [...parts, [`${win}.attention`, attnPart] as const]) { const r = sens[id] ??= { sum: 0, n: 0 }; r.sum += x / Math.max(1e-9, p[win]); r.n++; }
    // Composition: across all niches, magnitude of each term in the demand sum (pre-multiplier) and attention's share of the multiplier.
    // Same decomposition as sensitivity: each demand term at the 0.25 floor, attention carries the remainder.
    void mult;
    for (const t of TERMS) comp[t.inputClass] += t.coefficient * inp[t.input] * ATTENTION_FLOOR / (1 + prof.capacity[t.niche]);
    comp.attention += FUNCTIONAL_NICHES.reduce((v, n) => v + p[n] * prof.attention[n] / (ATTENTION_FLOOR + prof.attention[n]), 0);
    // groundOf aggregation audit: does reading only the community's own site change the terrain tags and the winner?
    const site = inputsOf(s, g, siteOnlyGround(s, g));
    wetAgg += inp.wet; highAgg += inp.high; wetSite += site.wet; highSite += site.high;
    const siteWin = top(pressures(inp, prof.attention, prof.capacity, { inputs: { ...inp, wet: site.wet, high: site.high } }));
    siteOnlyWinners[siteWin] = (siteOnlyWinners[siteWin] ?? 0) + 1; if (siteWin !== win) siteOnlyFlips++;
    const t = proposeApparatus(s, g, s.world?.ticks ?? PRE); if (t?.apparatus) { proposals++; apparatusNiches[t.apparatus.niche] = (apparatusNiches[t.apparatus.niche] ?? 0) + 1; }
  }
}

const pct = (x: number, d: number) => +(100 * x / Math.max(1, d)).toFixed(1);
const termMeta = (k: string) => TERMS.find(t => `term:${t.id}` === k);
const influence = Object.entries(flips).map(([k, f]) => {
  const t = termMeta(k);
  const artificial = t ? (t.inputClass === 'semantic' || t.inputClass === 'authored-constant') : !/capacity/.test(k);
  return { ablation: k, flipRatePct: pct(f, communities), inputClass: t?.inputClass ?? 'aggregate', coefficient: t?.coefficient, causalMassV1: +(f / communities * (artificial ? 1 : 0)).toFixed(3) };
}).sort((a, b) => b.flipRatePct - a.flipRatePct);
const compTotal = Object.values(comp).reduce((a, b) => a + b, 0);
const report = {
  version: 'provenance-audit-v1', seeds: N, seedRule: 'rng(1000 + i*7919)', prehistoryTicks: PRE, communities,
  instrumented: ['functional-niches.ts pressure ranking', 'civilization-metabolism.ts apparatus niche'],
  notInstrumented: ['niche.ts occupation assignment', 'composed-trades.ts operations', 'cultural-speciation.ts', 'dispute/council arbitration', 'work-method.ts'],
  outcome: { topPressureNiche: winners, apparatusProposals: proposals, apparatusNiche: apparatusNiches, nichesAboveApparatusThresholdPct: pct(aboveThreshold, nichesTotal) },
  provenanceCompositionPct: Object.fromEntries(Object.entries(comp).map(([k, v]) => [k, pct(v, compTotal)])),
  effectiveCausalInfluence: influence,
  sensitivityProfileOfWinner: Object.entries(sens).map(([term, r]) => ({ term, meanShareOfWinnerPressurePct: pct(r.sum, r.n), timesWinner: r.n })).sort((a, b) => b.meanShareOfWinnerPressurePct - a.meanShareOfWinnerPressurePct),
  groundAggregation: { wetPct: { aggregate8Place: pct(wetAgg, communities), siteOnly: pct(wetSite, communities) }, highPct: { aggregate8Place: pct(highAgg, communities), siteOnly: pct(highSite, communities) }, winnerFlipsWhenSiteOnlyPct: pct(siteOnlyFlips, communities), siteOnlyTopPressureNiche: siteOnlyWinners },
};
mkdirSync('.lovable', { recursive: true });
writeFileSync('.lovable/provenance-audit-v1.json', JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
