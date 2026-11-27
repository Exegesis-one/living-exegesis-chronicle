import { describe, expect, it } from 'vitest';
import { BARE_GROUND, growOpening } from '@/lib/opening-growth';
import { FULL_REVEAL } from '@/lib/territory-motion';

describe('settled ground and observable emergence', () => {
  it('keeps terrain at its final shape even before records arrive', () => {
    expect(growOpening(BARE_GROUND, { ...BARE_GROUND, land: 0 }, 0.12).land).toBe(1);
  });
  it('does not flash a fully loaded world straight to full growth', () => {
    const next = growOpening(BARE_GROUND, FULL_REVEAL, 60);
    expect(next.water).toBe(0.05);
    expect(next.plants).toBe(0); expect(next.animals).toBe(0); expect(next.settle).toBe(0);
  });
  it('shows vegetation and animals before buildings, then finishes without changing history', () => {
    let current = { ...BARE_GROUND };
    for (let i = 0; i < 100; i++) current = growOpening(current, FULL_REVEAL, 0.12);
    expect(current.plants).toBeGreaterThan(0.9);
    expect(current.animals).toBeGreaterThan(0);
    expect(current.settle).toBeLessThan(1);
    for (let i = 0; i < 150; i++) current = growOpening(current, FULL_REVEAL, 0.12);
    expect(current).toEqual(FULL_REVEAL);
    expect(growOpening(current, BARE_GROUND, 0.12)).toEqual(FULL_REVEAL);
  });
});