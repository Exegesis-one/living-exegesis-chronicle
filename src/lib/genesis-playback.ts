import type { GenesisFrame } from './genesis-history';
export function playbackDecision(index: number, count: number, paused: boolean, ready: boolean, blocked: boolean, completed: ReadonlySet<string> = new Set(), frameIds?: readonly string[]) {
  if (paused || count === 0) return 'wait';
  if (index < count - 1) return 'advance';
  return ready && !blocked && (!frameIds || frameIds.every(id => completed.has(id))) ? 'enter' : 'wait';
}
export function frameDuration(f: GenesisFrame) {
  if (f.gap) return 2000;
  if (f.epoch === 'Physical descent') return 600;
  if (f.epoch === 'Ecological radiation' || f.epoch === 'Signals and distinctions') return 300;
  if (f.epoch === 'Living accounts') return 160;
  return 350;
}