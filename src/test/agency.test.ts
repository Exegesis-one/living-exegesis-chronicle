import { describe, it, expect } from 'vitest';
import { assertiveness } from '@/lib/agency';
import type { CivicProfile } from '@/lib/civic-learning';

const base = { exchanges: 100, heard: 0, wins: 0, reward: 0, lies: 0, exposed: 0 } as unknown as CivicProfile;
describe('assertiveness', () => {
  it('rises with argued wins', () => {
    expect(assertiveness({ ...base, wins: 80 })).toBeGreaterThan(assertiveness({ ...base, wins: 10 }));
  });
  it('falls when lies are exposed', () => {
    expect(assertiveness({ ...base, wins: 50, exposed: 20 })).toBeLessThan(assertiveness({ ...base, wins: 50 }));
  });
});
