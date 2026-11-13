// The record of trials run and the faults each one found. This file IS the method's memory: a trial
// that is not recorded here teaches nothing the next one can use. Append; never rewrite history
// (change a fault's `resolution` and add a `note` when it is dealt with).
//
// A fault is anything a trial showed to be wrong or missing in the CAF map, the world readings, the
// body, or an end-state point. `recurringFaults` counts them across trials: a fault seen in two or
// more different worlds is the signal to turn it into a rule in code. One seen once stays a note.
import type { CafId, GlobId } from './registry';

export type FaultKind = 'atom-too-narrow' | 'missing-check' | 'missing-channel' | 'telos-unreachable' | 'premise-conflict';
export type Resolution = 'open' | 'needs-decision' | 'widened' | 'checked';
export interface TrialFault {
  /** The CAF or glob the fault is in, or 'premise' for a fault in something fixed above them all. */
  caf: CafId | GlobId | 'premise';
  kind: FaultKind;
  /** Short and stable: the same fault found again in another world must be worded the same. */
  fault: string;
  resolution: Resolution;
  note?: string;
}
export interface TrialRecord { id: string; date: string; worldSeed: number; telosId?: string; by: string; summary: string; faults: TrialFault[] }

export const TRIAL_LOG: TrialRecord[] = [
  { id: 'trial-001', date: '2026-11-11', worldSeed: 1976082691, telosId: 'hatching-order', by: 'Tony with Claude, by hand',
    summary: 'Deep abyss, dark, no seasons, things mineralise. A mandible-mouthed, voiceless, self-feeding people who sign by touch.',
    faults: [
      { caf: 'rites', kind: 'telos-unreachable', fault: 'end-state says "each year" but the world has no seasons', resolution: 'checked', note: 'world-reading.ts cycle; the regular-cycle need suggests the body\'s own cycle' },
      { caf: 'architecture', kind: 'atom-too-narrow', fault: 'atoms assume weight bears down', resolution: 'checked', note: 'world-reading.ts bearing; the sheet warns. Atoms themselves not yet split by bearing' },
      { caf: 'tools', kind: 'atom-too-narrow', fault: 'atoms assume fire', resolution: 'checked', note: 'world-reading.ts fire; the sheet warns for tools, architecture and foodways' },
      { caf: 'kin-rules', kind: 'atom-too-narrow', fault: 'kin as parent lines assumes one young at a birth', resolution: 'open', note: 'the body has no record of how young are born' },
      { caf: 'phonesemes', kind: 'missing-channel', fault: 'sound carries but the body has no voice; tool-made signals are not a channel', resolution: 'open' },
      { caf: 'premise', kind: 'premise-conflict', fault: 'a voiceless people cannot speak English aloud', resolution: 'needs-decision', note: 'default shown on the sheet: English held in the body\'s own channel. Tony has not confirmed' },
    ] },
  // World survey round 0 (world-survey.ts), slow tier. Fault wording is fixed so recurrence counts across worlds.
  ...[777, 11, 23, 2746, 3328, 3522].map((worldSeed): TrialRecord => ({ id: `survey-r0-${worldSeed}`, date: '2026-11-13', worldSeed, by: 'world survey round 0',
    summary: 'Batch survey of the conditions for a playable world before any fix.',
    faults: [
      { caf: 'premise', kind: 'missing-check', fault: 'ground has no hardness, porosity or saturation', resolution: 'open' },
      { caf: 'premise', kind: 'telos-unreachable', fault: 'no rival schools: every contested practice has singleton camps', resolution: [11, 23, 2746, 3328, 3522].includes(worldSeed) ? 'checked' : 'open',
        note: 'round 1: residents born during growth now reason in nativePhilosophy/theoriesOf; founders alone fell to ~6 by entry. 5 of 6 worlds pass after, 777 still fails. Passing reasons between exchange partners was tried and reverted: it cut passes to 3 of 6' },
      { caf: 'premise', kind: 'telos-unreachable', fault: 'rival camps live at the same settlement, not on differing ground', resolution: 'open' },
      { caf: 'premise', kind: 'missing-check', fault: 'no anomaly records exist without player crafting', resolution: 'open' },
    ] })),
  ...[777, 11, 23, 2746, 3328, 3522].map((worldSeed): TrialRecord => ({ id: `survey-r2b-${worldSeed}`, date: '2026-11-13', worldSeed, by: 'world survey round 2b, with two ablations',
    summary: 'Full-holder measurement finds 2/6 social spans already present. Combined visitor changes: schools 5/6 → 2/6; home ecology alone 4/6; telling alone 2/6. Both reverted; no physical divergence claimed.',
    faults: [
      { caf: 'premise', kind: 'telos-unreachable', fault: 'rival camps live at the same settlement, not on differing ground', resolution: 'open',
        note: [23, 3328].includes(worldSeed) ? 'All holders span two sites at baseline, but physical ground properties remain absent. The previous first-holder measurement missed this social span.' : 'No school spans sites at baseline; the tested changes did not preserve all previously passing worlds.' },
    ] })),
  ...[777, 11, 23, 2746, 3328, 3522].map((worldSeed): TrialRecord => ({ id: `survey-ms2-${worldSeed}`, date: '2026-11-13', worldSeed, by: 'world survey micro-slice 2 (derived ground)',
    summary: 'Ground hardness/porosity/saturation derived from relief, crust and moisture with no random draw. C2 40/40 fast worlds (widest land spread >= 0.74); slow readiness ticks and schools unchanged (5/6). C6 0/6: spanning schools live on near-identical ground.',
    faults: [
      { caf: 'premise', kind: 'missing-check', fault: 'ground has no hardness, porosity or saturation', resolution: 'checked', note: 'world-canvas.ts substrateOf/withSubstrate, attached in settleTerrain and geology.ts terrainAt; read by world-survey.ts C2' },
      { caf: 'premise', kind: 'telos-unreachable', fault: 'settlements are founded on neighbouring wet cells of one basin', resolution: 'open',
        note: 'placeLineages ranks the wettest cells first, so the three founding producers sit on adjacent submerged cells (seed 23: two sites share one cell; seed 3328 widest difference 0.07). Only seed 11 has distinct ground, but its school does not span sites.' },
    ] })),
  ...[777, 11, 23, 2746, 3328, 3522].map((worldSeed): TrialRecord => ({ id: `survey-ms2b-${worldSeed}`, date: '2026-11-13', worldSeed, by: 'world survey micro-slice 2b (settlement founding)',
    summary: 'Settlements after the cradle take the unclaimed cell within two hops of their lineage with the most contrasting ground (dry first, no draw). Ticks and schools identical to baseline; C6 0/6 -> 2/6 (seed 23 0.31, seed 3328 0.71).',
    faults: [
      { caf: 'premise', kind: 'telos-unreachable', fault: 'settlements are founded on neighbouring wet cells of one basin', resolution: 'checked', note: 'world-canvas.ts foundSiteCells, read by world-survey.ts siteGround' },
    ] })),
];

export interface RecurringFault { caf: TrialFault['caf']; fault: string; worlds: number; trials: string[]; unresolved: boolean }
/** Faults grouped by wording, most widely seen first. `worlds` counts distinct world seeds. */
export function recurringFaults(log: readonly TrialRecord[] = TRIAL_LOG): RecurringFault[] {
  const by = new Map<string, { caf: TrialFault['caf']; fault: string; seeds: Set<number>; trials: string[]; unresolved: boolean }>();
  for (const t of log) for (const f of t.faults) {
    const key = `${f.caf}|${f.fault}`;
    const hit = by.get(key) ?? { caf: f.caf, fault: f.fault, seeds: new Set<number>(), trials: [], unresolved: false };
    hit.seeds.add(t.worldSeed); hit.trials.push(t.id);
    hit.unresolved = hit.unresolved || f.resolution === 'open' || f.resolution === 'needs-decision';
    by.set(key, hit);
  }
  return [...by.values()].map(x => ({ caf: x.caf, fault: x.fault, worlds: x.seeds.size, trials: x.trials, unresolved: x.unresolved }))
    .sort((a, b) => b.worlds - a.worlds || a.fault.localeCompare(b.fault));
}
