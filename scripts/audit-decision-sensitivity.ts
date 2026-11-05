// Decision-Sensitivity Audit, v1 — instrumentation only (observe, measure, rank; no prescriptions).
// Four decision sites, all called through the real engine functions (no re-expressed formulas):
//   1. Functional pressures   functionalProfile() top niche            (functional-niches.ts)
//   2. Occupation assignment  rankNiches(nicheContext()) top trade      (niche.ts)
//   3. Cultural speciation    speciateTrade() child trade               (cultural-speciation.ts)
//   4. Arbitration            settleAmongNeighbours() ruling outcome    (dispute.ts)
// Method: perturb a copy of real state, re-run the decision, count winner flips.
//   Crisis Leverage  — hunger (food 0), death (+2 deaths), crime (+2 crimes), resentment (+6).
//   Persistence      — flip rate when accumulated history is erased: ledger (events + rulings) and, separately, social memory (bonds, recollections, motif vectors).
//   State feedback   — flip rate when prior assignments (occupation counts) are erased; occupations only.
//   Menu Ceiling     — reachable outcome alphabet: authored entries the decision can return vs. composed ones.
//   Loop Closure     — STATIC CODE TRACE (not measured): does the output write state the same decision later reads?
// Run: bun scripts/audit-decision-sensitivity.ts [seeds=6] [prehistoryTicks=240]
import { beginAmnesiac, type AmnesiacState, type Community, type CharacterCard } from '../src/lib/amnesiac';
import { rng } from '../src/lib/library';
import { functionalProfile } from '../src/lib/functional-niches';
import { rankNiches, nicheContext, capacitiesOf, NICHES, LANDSCAPE_NICHES, SPECIATED_NICHES } from '../src/lib/niche';
import { speciateTrade, TRADE_BRANCHES } from '../src/lib/cultural-speciation';
import { settleAmongNeighbours } from '../src/lib/dispute';
import { lifeOf } from '../src/lib/livelihood';
import { tradeOf } from '../src/lib/replicators';
import { FUNCTIONAL_NICHES } from '../src/lib/apparatus-types';
import { writeFileSync, mkdirSync } from 'node:fs';

type Perturb = (s: AmnesiacState, g: Community) => AmnesiacState;
const withWorld = (s: AmnesiacState, f: (w: NonNullable<AmnesiacState['world']>) => Partial<NonNullable<AmnesiacState['world']>>): AmnesiacState => s.world ? { ...s, world: { ...s.world, ...f(s.world) } } : s;
const inject = (kind: string): Perturb => (s, g) => withWorld(s, w => {
  const template = w.events[0]; if (!template) return {};
  const extra = [0, 1].map(i => ({ ...template, id: `audit-${kind}-${g.id}-${i}`, kind: kind as typeof template.kind, settlementId: g.id, tick: Math.max(0, w.ticks - 1), arbitration: undefined }));
  return { events: [...w.events, ...extra] };
});
const PERTURB: Record<string, Perturb> = {
  hunger: (s, g) => ({ ...s, characters: s.characters.map(c => g.residents.includes(c.id) ? { ...c, life: { ...lifeOf(c), food: 0 } } : c) }),
  death: inject('death'),
  crime: inject('crime'),
  resentment: (s, g) => withWorld(s, w => ({ communities: w.communities.map(x => x.id === g.id ? { ...x, resentment: (x.resentment ?? 0) + 6 } : x) })),
  socialMemoryErased: (s, g) => ({ ...s, characters: s.characters.map(c => g.residents.includes(c.id) ? { ...c, bonds: {}, recollections: [], lasting: [], motifVector: {} } : c) }),
  historyErased: (s, g) => withWorld(s, w => ({ events: w.events.filter(e => e.settlementId !== g.id), communities: w.communities.map(x => x.id === g.id ? { ...x, rulings: [] } : x) })),
};
const CRISES = ['hunger', 'death', 'crime', 'resentment'] as const;
const comm = (s: AmnesiacState, id: string) => s.world!.communities.find(g => g.id === id)!;
const living = (s: AmnesiacState, g: Community) => s.characters.filter(c => g.residents.includes(c.id) && c.diedAt === undefined);

// Decision sites: each returns a comparable outcome key (or undefined when the site does not fire).
type Site = { id: string; cases: (s: AmnesiacState, g: Community) => { label: string; run: (s: AmnesiacState, g: Community) => string | undefined }[] };
const SITES: Site[] = [
  { id: 'Functional pressures', cases: () => [{ label: 'top', run: (s, g) => { const p = functionalProfile(s, g).pressures; return [...FUNCTIONAL_NICHES].sort((a, b) => p[b] - p[a])[0]; } }] },
  { id: 'Occupation assignment', cases: (s, g) => living(s, g).slice(0, 8).map((c, i) => ({ label: c.id, run: (s2, g2) => {
    const me = s2.characters.find(x => x.id === c.id) ?? c;
    return rankNiches(capacitiesOf(me), nicheContext(s2, g2), 7000 + i)[0]?.niche.trade.toLowerCase();
  } })) },
  { id: 'Cultural speciation', cases: (s, g) => living(s, g).map((c, i) => ({ label: c.id, run: (s2: AmnesiacState) => {
    const me = s2.characters.find(x => x.id === c.id) ?? c; return speciateTrade(s2, me, tradeOf(me), 9000 + i);
  } })) },
  { id: 'Arbitration', cases: (s, g) => living(s, g).flatMap(c => (c.questions ?? []).slice(0, 1).map(q => ({ label: `${c.id}:${q.id}`, run: (s2: AmnesiacState, g2: Community) => {
    const before = s2.world?.events.length ?? 0, after = settleAmongNeighbours(s2, c.id, q.id);
    const e = after.world?.events.slice(before).find(e => e.arbitration) ?? after.world?.events.slice(before).at(-1);
    if (!e) return undefined;
    const r = comm(after, g2.id).rulings?.at(-1);
    return `${e.arbitration?.outcome ?? e.kind}:${e.arbitration?.winnerId ?? r?.stance ?? '-'}`;
  } }))).slice(0, 4) },
];

const N = Number(process.argv[2] ?? 6), PRE = Number(process.argv[3] ?? 240);
type Tally = { cases: number; fired: number; flips: Record<string, number>; outcomes: Record<string, number> };
const tally: Record<string, Tally> = Object.fromEntries(SITES.map(x => [x.id, { cases: 0, fired: 0, flips: { ...Object.fromEntries([...CRISES, 'historyErased', 'socialMemoryErased', 'assignmentsErased'].map(k => [k, 0])) }, outcomes: {} }]));
const authoredTrades = new Set([...NICHES, ...LANDSCAPE_NICHES, ...SPECIATED_NICHES].map(n => n.trade.toLowerCase()));
let communities = 0, occupationComposedWins = 0, occupationWins = 0;
const t0 = Date.now();

for (let i = 0; i < N; i++) {
  const s = beginAmnesiac(rng(1000 + i * 7919), PRE);
  for (const g of s.world?.communities ?? []) {
    communities++;
    for (const site of SITES) for (const c of site.cases(s, g)) {
      const T = tally[site.id]; T.cases++;
      const base = c.run(s, g); if (base === undefined && site.id !== 'Cultural speciation') continue;
      T.fired += base !== undefined ? 1 : 0; T.outcomes[base ?? '(none)'] = (T.outcomes[base ?? '(none)'] ?? 0) + 1;
      if (site.id === 'Occupation assignment' && base) { occupationWins++; if (!authoredTrades.has(base)) occupationComposedWins++; }
      for (const k of [...CRISES, 'historyErased', 'socialMemoryErased'] as const) { const s2 = PERTURB[k](s, g); if (c.run(s2, comm(s2, g.id)) !== base) T.flips[k]++; }
      if (site.id === 'Occupation assignment') {
        const me = s.characters.find(x => x.id === c.label)!, ctx = nicheContext(s, g);
        if (rankNiches(capacitiesOf(me), { ...ctx, counts: {} }, 7000 + site.cases(s, g).findIndex(x => x.label === c.label))[0]?.niche.trade.toLowerCase() !== base) T.flips.assignmentsErased++;
      }
    }
  }
}

const pct = (x: number, d: number) => +(100 * x / Math.max(1, d)).toFixed(1);
const band = (p: number) => p >= 25 ? 'High' : p >= 8 ? 'Medium' : p > 0 ? 'Low' : 'None';
// Loop closure is a static trace of the code paths, recorded with its evidence so it can be checked by hand.
const LOOP: Record<string, { closure: string; trace: string }> = {
  'Functional pressures': { closure: 'Partial', trace: 'top niche → proposeApparatus → registered tech raises capacity → capacity damps the same niche (negative loop); attention regex reads labels, not outcomes' },
  'Occupation assignment': { closure: 'Partial (state, not need)', trace: 'assigned trade → ctx.counts → crowding term for later residents; no read of whether the work met a need' },
  'Cultural speciation': { closure: 'Weak', trace: 'child trade → ctx.counts → has() gates of other branches; ledger gates read events the trade does not produce' },
  'Arbitration': { closure: 'High', trace: 'ruling → ledger arbitration event + community.rulings + bonds/recollections → grievance, precedent weight, appointArbiter on later disputes' },
};
const MENU: Record<string, { ceiling: string; alphabet: number | string; note: string }> = {
  'Functional pressures': { ceiling: 'High', alphabet: FUNCTIONAL_NICHES.length, note: 'fixed authored niche list' },
  'Occupation assignment': { ceiling: 'High', alphabet: `${authoredTrades.size} authored + composed`, note: `composed share of winners ${pct(occupationComposedWins, occupationWins)}%` },
  'Cultural speciation': { ceiling: 'High', alphabet: new Set(TRADE_BRANCHES.map(b => b.child)).size, note: 'TRADE_BRANCHES children only' },
  'Arbitration': { ceiling: 'None (outcomes are relations among real residents)', alphabet: 'asker / interjector / common / self-help × residents', note: 'stance set is small but winners are realized people' },
};
const rows = SITES.map(({ id }) => {
  const T = tally[id], d = T.fired || T.cases;
  const crisis = Object.fromEntries(CRISES.map(k => [k, pct(T.flips[k], d)])) as Record<string, number>;
  const maxCrisis = Math.max(...Object.values(crisis)), social = pct(T.flips.socialMemoryErased, d), persistence = Math.max(pct(T.flips.historyErased, d), social);
  return {
    subsystem: id, cases: T.cases, fired: T.fired,
    persistence: { band: band(persistence), historyErasureFlipPct: pct(T.flips.historyErased, d), socialMemoryErasureFlipPct: social, ...(id === 'Occupation assignment' ? { assignmentErasureFlipPct: pct(T.flips.assignmentsErased, d) } : {}) },
    crisisLeverage: { band: band(maxCrisis), flipPct: crisis },
    loopClosure: { band: LOOP[id].closure, method: 'static code trace (not measured)', trace: LOOP[id].trace },
    menuCeiling: MENU[id],
    distinctOutcomes: Object.keys(T.outcomes).length, outcomeKinds: Object.fromEntries(Object.entries(T.outcomes).map(([k, v]) => [k.replace(/:.*/, ''), v]).reduce((m, [k, v]) => m.set(k as string, (m.get(k as string) ?? 0) + (v as number)), new Map<string, number>())),
  };
});
const report = {
  version: 'decision-sensitivity-v1', seeds: N, seedRule: 'rng(1000 + i*7919)', prehistoryTicks: PRE, communities, runtimeSec: Math.round((Date.now() - t0) / 1000),
  caveats: ['Perturbations are single-step injections on a snapshot; they measure immediate decision control, not long-run dynamics.', 'Loop Closure and Menu Ceiling bands are code-traced, not measured.', 'Bands: High ≥25%, Medium ≥8%, Low >0%, None = 0% flips.'],
  consequenceArchitecture: rows,
  rankings: {
    byPersistence: [...rows].sort((a, b) => Math.max(b.persistence.historyErasureFlipPct, b.persistence.socialMemoryErasureFlipPct) - Math.max(a.persistence.historyErasureFlipPct, a.persistence.socialMemoryErasureFlipPct)).map(r => `${r.subsystem} ledger ${r.persistence.historyErasureFlipPct}% / social ${r.persistence.socialMemoryErasureFlipPct}%`),
    byCrisisLeverage: [...rows].sort((a, b) => Math.max(...Object.values(b.crisisLeverage.flipPct)) - Math.max(...Object.values(a.crisisLeverage.flipPct))).map(r => `${r.subsystem} ${Math.max(...Object.values(r.crisisLeverage.flipPct))}%`),
  },
};
mkdirSync('.lovable', { recursive: true });
writeFileSync('.lovable/decision-sensitivity-v1.json', JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
