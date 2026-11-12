import { describe, expect, it } from 'vitest';
import { containment, divide, energyOf, expand, globCascade, push, substrateOf, type Glob, type PAV } from '@/lib/glob-cascade';
import { planetaryAffordanceOf } from '@/lib/planetary-affordance';
import { rng } from '@/lib/library';
import type { AmnesiacState } from '@/lib/amnesiac';

const pavOf = (seed: number): PAV => planetaryAffordanceOf({ worldSeed: seed } as AmnesiacState);
const glob = (r: () => number, id = 'x'): Glob => ({ id, round: 0, mass: 0.5 + r() * 2, vx: r() * 2 - 1, vy: r() * 2 - 1, spin: r() * 2 - 1, heat: 0.5 + r() * 2, held: 0, heatSeries: [] });
const px = (...g: Glob[]) => g.reduce((a, x) => a + x.mass * x.vx, 0), py = (...g: Glob[]) => g.reduce((a, x) => a + x.mass * x.vy, 0);
const L = (...g: Glob[]) => g.reduce((a, x) => a + x.spin, 0), E = (...g: Glob[]) => g.reduce((a, x) => a + energyOf(x), 0);
const close = (a: number, b: number) => expect(Math.abs(a - b)).toBeLessThan(1e-9 * (1 + Math.abs(a) + Math.abs(b)));

describe('glob physics keeps its books', () => {
  const S = (seed: number) => substrateOf(pavOf(seed));
  it('a division conserves mass, momentum, spin and energy, and is uneven', () => {
    for (let i = 1; i <= 200; i++) {
      const r = rng(i), g = glob(r), [a, b] = divide(g, ['a', 'b'], 1, S(i), r, 0.3 + 0.7 * r());
      close(a.mass + b.mass, g.mass); close(px(a, b), px(g)); close(py(a, b), py(g)); close(L(a, b), L(g)); close(E(a, b), E(g));
      expect(a.heat).toBeGreaterThanOrEqual(0); expect(b.heat).toBeGreaterThanOrEqual(0); expect(a.mass).toBeLessThanOrEqual(b.mass);
    }
  });
  it('a push conserves momentum, spin and energy, and heats rather than cools', () => {
    for (let i = 1; i <= 200; i++) {
      const r = rng(i * 7), a = glob(r, 'a'), b = glob(r, 'b'), [A, B] = push(a, b, S(i));
      close(px(A, B), px(a, b)); close(py(A, B), py(a, b)); close(L(A, B), L(a, b)); close(E(A, B), E(a, b));
      expect(A.heat + B.heat).toBeGreaterThanOrEqual(a.heat + b.heat - 1e-12);
    }
  });
  it('an expansion conserves momentum, spin and energy and gains mass from the medium', () => {
    for (let i = 1; i <= 100; i++) { const r = rng(i * 3), g = glob(r), e = expand(g, S(i)); close(px(e), px(g)); close(L(e), L(g)); close(energyOf(e), energyOf(g)); expect(e.mass).toBeGreaterThan(g.mass); }
  });
});

describe('the cascade', () => {
  const SEEDS = Array.from({ length: 60 }, (_, i) => i + 1);
  it('is deterministic', () => { for (const s of SEEDS.slice(0, 10)) expect(globCascade(s, pavOf(s), 'cycle-fire').steps).toEqual(globCascade(s, pavOf(s), 'cycle-fire').steps); });
  it('doubles every round from one glob', () => { const c = globCascade(5, pavOf(5)); expect(c.rounds.map(r => r.length)).toEqual([1, 2, 4, 8, 16, 32, 64, 128, 256]); });
  it('every glob but the first descends from a glob of the round before', () => {
    const c = globCascade(9, pavOf(9));
    for (let r = 1; r < c.rounds.length; r++) for (const g of c.rounds[r]!) expect(c.rounds[r - 1]!.some(p => p.id === g.parent)).toBe(true);
  });
  it('total energy plus what was lost, less what the driver fed in, stays what the first glob had', () => {
    for (const s of SEEDS) { const c = globCascade(s, pavOf(s)), fin = c.rounds[c.rounds.length - 1]!; close(fin.reduce((a, g) => a + energyOf(g), 0) + c.tally.lost - c.tally.injected, c.initialEnergy); }
  });
  it('the IAS fixes the constants and the posit never touches them', () => {
    for (const s of SEEDS.slice(0, 20)) { const a = globCascade(s, pavOf(s)), b = globCascade(s, pavOf(s), 'cycle-fire'); expect({ ...a.substrate, inject: 0 }).toEqual({ ...b.substrate, inject: 0 }); }
  });
  it('a telos point guesses features; failures revise only the posited start and are kept with the guess they failed', () => {
    let revised = 0;
    for (const s of SEEDS) {
      const c = globCascade(s, pavOf(s), 'cycle-fire');
      expect(c.guesses.map(g => g.need)).toEqual(['regular-cycle', 'open-fire', 'heard-signal', 'ordinal-count']);
      expect(c.guesses.find(g => g.need === 'heard-signal')!.why).toMatch(/no substrate feature is mapped/);
      for (const rj of c.rejected) expect(rj.failed.length).toBeGreaterThan(0);
      if (c.settled) expect(c.guesses.every(g => g.met)).toBe(true);
      revised += c.rejected.length;
    }
    expect(revised).toBeGreaterThan(0);
  });
  it('the biological seed is the most contained glob of the last round', () => {
    for (const s of SEEDS.slice(0, 20)) { const c = globCascade(s, pavOf(s)), fin = c.rounds[c.rounds.length - 1]!; expect(containment(c.bioSeed)).toBe(Math.max(...fin.map(containment))); }
  });
});
