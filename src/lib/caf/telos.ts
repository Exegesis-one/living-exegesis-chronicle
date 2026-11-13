// End-state points: rich, specific things a people might come to do, posited BEFORE their history is
// built and then checked against it. A point is a hypothesis, never a guarantee: a trial may find it
// unreachable in a given world, and then the point is revised (or dropped), not the IAS.
//
// A point lists the `needs` it rests on, from a small vocabulary the trial sheet knows how to check.
// When a new point needs something the vocabulary lacks, add the need here and its check in
// trial.ts's `checkNeed` in the same change. The three points below are starters, not canon.
import type { CafId } from './registry';

export type Need = 'regular-cycle' | 'egg-laying' | 'ordinal-count' | 'shared-building' | 'lasting-marks' | 'open-fire' | 'seen-signal' | 'heard-signal' | 'lasting-route' | 'paired-kin' | 'clone-line' | 'varied-ground';
export interface TelosPoint { id: string; statement: string; needs: readonly Need[]; cafs: readonly CafId[] }

export const TELOS_POINTS: readonly TelosPoint[] = [
  { id: 'hatching-order', statement: 'Each year the settlement reads the order in which a clutch hatches to choose which public building to raise.',
    needs: ['regular-cycle', 'egg-laying', 'ordinal-count', 'shared-building'], cafs: ['rites', 'count', 'architecture', 'precedent', 'genes'] },
  { id: 'marked-way', statement: 'Two settlements keep a marked way between them, and whoever renews its marks may judge quarrels along it.',
    needs: ['lasting-route', 'lasting-marks'], cafs: ['routes', 'marks', 'precedent'] },
  { id: 'cycle-fire', statement: 'At the turn of each cycle every hearth is put out and relit from one fire, and the order of relighting is sung.',
    needs: ['regular-cycle', 'open-fire', 'heard-signal', 'ordinal-count'], cafs: ['rites', 'rhythm', 'count', 'foodways'] },
];
export const telosOf = (id: string): TelosPoint | undefined => TELOS_POINTS.find(p => p.id === id);
