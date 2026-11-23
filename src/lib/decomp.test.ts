import { describe, it, expect } from 'vitest';
import { DECOMP, FUNG } from './native-flora';
describe('decomposers', () => { it('are off by default and a recycler share of what is broken down stays below all of it', () => { expect(DECOMP.on).toBe(false); expect(FUNG.on).toBe(false); expect(DECOMP.YIELD).toBeGreaterThan(0); expect(DECOMP.YIELD).toBeLessThan(1); }); });
