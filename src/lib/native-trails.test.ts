import { describe, it, expect } from 'vitest';
import { TRAILS, legKey, deterrence } from './native-trails';
describe('trails', () => {
  it('is off by default', () => { expect(TRAILS.on).toBe(false); });
  it('names a leg the same from either end', () => { expect(legKey('site:1', 'site:0')).toBe(legKey('site:0', 'site:1')); });
  it('a leg told to be harmful deters more, and an unknown leg not at all', () => {
    const p: any = { legs: { [legKey('a', 'b')]: { seen: 0, told: 1, n: 1, kind: 'cliff' } } };
    expect(deterrence(p, 'a', 'c')).toBe(1); expect(deterrence(p, 'a', 'b')).toBeLessThan(0.3);
  });
});
import { ACCLAIM, driveOf } from './native-acclaim';
describe('acclaim', () => {
  it('is off by default', () => { expect(ACCLAIM.on).toBe(false); });
  it('reads the drive from the desires custom has held back, and from nothing else', () => {
    expect(driveOf({} as any)).toBe(0); expect(driveOf({ pent: { mate: 0.4, goods: 0.2 } } as any)).toBeCloseTo(0.6); expect(driveOf({ pent: { revenge: 0.9 } } as any)).toBe(0);
  });
});
