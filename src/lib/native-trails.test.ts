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
