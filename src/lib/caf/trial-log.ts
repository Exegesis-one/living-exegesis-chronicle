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
