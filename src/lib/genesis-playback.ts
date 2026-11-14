import type { GenesisFrame } from './genesis-history';
export function playbackDecision(index: number, count: number, paused: boolean, ready: boolean, blocked: boolean, completed: ReadonlySet<string> = new Set(), frameIds?: readonly string[]) {
  if (paused || count === 0) return 'wait';
  if (index < count - 1) return 'advance';
  return ready && !blocked && (!frameIds || frameIds.every(id => completed.has(id))) ? 'enter' : 'wait';
}
export function baseDuration(f: GenesisFrame) {
  if (f.gap) return 2000;
  if (f.epoch === 'Physical descent') return 600;
  if (f.epoch === 'Ecological radiation' || f.epoch === 'Signals and distinctions') return 300;
  if (f.epoch === 'Living accounts') return 160;
  return 350;
}
const RECENT = 6, MAX_SKIP = 4;
/**
 * How much is happening at frame i, 0..3: a gap or a new epoch is a lot, a label never seen before is a fair amount,
 * and a label that has just appeared again (the same process repeating) is little. Measured from the frames themselves.
 */
export function frameActivity(frames: readonly GenesisFrame[], i: number): number {
  const f = frames[i]; if (!f) return 0;
  if (f.gap) return 3;
  const prev = frames[i - 1]; if (!prev || prev.epoch !== f.epoch) return 2;
  if (!frames.slice(0, i).some(g => g.label === f.label)) return 1.2;
  return frames.slice(Math.max(0, i - RECENT), i).some(g => g.label === f.label) ? 0.1 : 0.5;
}
/** Playing time of frame i: slow where much happens, quick where the same thing repeats. */
export function frameDuration(f: GenesisFrame, frames?: readonly GenesisFrame[], i?: number) {
  if (f.epoch === 'History of interpretation') return 3200;
  // Recorded physical/ecological beats have time to wick into paper at the default 4x.
  // Repeated labels still pass quickly; no changes are added to the simulation by pacing.
  if (frames && i !== undefined && (f.epoch === 'Physical descent' || f.epoch === 'Ecological radiation')) {
    return frameActivity(frames, i) <= 0.1 ? 320 : f.epoch === 'Physical descent' ? 800 : 1800;
  }
  if (!frames || i === undefined) return baseDuration(f);
  return baseDuration(f) * Math.min(2.2, Math.max(0.3, 0.25 + frameActivity(frames, i) * 0.8));
}
/** The next frame to show after index: frames where almost nothing happens are skipped (never more than MAX_SKIP in a row, never the last). */
export function nextFrame(frames: readonly GenesisFrame[], index: number, localSignatures?: readonly (string | undefined)[]): { next: number; skipped: number[] } {
  const skipped: number[] = []; let next = index + 1;
  const quiet = (i: number) => localSignatures?.[i] !== undefined && localSignatures[index] !== undefined
    ? frames[i]?.epoch === frames[index]?.epoch && localSignatures[i] === localSignatures[index]
    : frameActivity(frames, i) <= 0.1;
  while (next < frames.length - 1 && skipped.length < MAX_SKIP && quiet(next)) { skipped.push(next); next++; }
  return { next: Math.min(next, frames.length - 1), skipped };
}
