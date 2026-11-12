import type { GenesisFrame } from './genesis-history';
export function playbackDecision(index: number, count: number, paused: boolean, ready: boolean, blocked: boolean, completed: ReadonlySet<string> = new Set(), frameIds?: readonly string[]) {
  if (paused || count === 0) return 'wait';
  if (index < count - 1) return 'advance';
  return ready && !blocked && (!frameIds || frameIds.every(id => completed.has(id))) ? 'enter' : 'wait';
}
export function frameDuration(f: GenesisFrame) {
  if (f.gap) return 4500;
  if (f.epoch === 'Physical descent') return 1400;
  if (f.epoch === 'Ecological radiation' || f.epoch === 'Signals and distinctions') return 700;
  if (f.epoch === 'Living accounts') return 450;
  return 850;
}