import { describe, expect, it } from 'vitest';
import { frameDuration, nextFrame } from '@/lib/genesis-playback';
import type { GenesisFrame } from '@/lib/genesis-history';
const frames: GenesisFrame[] = Array.from({ length: 5 }, (_, i) => ({ id: `ecology:${i}`, epoch: 'Ecological radiation', label: `Generation ${i}`, detail: '', sourceIds: [], compositions: [], focus: 0 }));
describe('change-led ink playback', () => {
  it('skips unchanged local scenes but never skips a changed cradle or the last record', () => {
    expect(nextFrame(frames, 0, ['bare', 'bare', 'bare', 'bloom', 'bloom'])).toEqual({ next: 3, skipped: [1, 2] });
    expect(nextFrame(frames, 3, ['bare', 'bare', 'bare', 'bloom', 'bloom'])).toEqual({ next: 4, skipped: [] });
  });
  it('holds curated ecological changes for 450 milliseconds at the default fourfold speed', () => {
    const f = frames[0]; if (!f) throw new Error('missing frame');
    expect(frameDuration(f, frames, 0) / 4).toBe(450);
  });
});