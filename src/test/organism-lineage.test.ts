import { describe, expect, it } from 'vitest';
import { globCascade } from '@/lib/glob-cascade';
import { biology, envOf } from '@/lib/organism-lineage';
import { planetaryAffordanceOf } from '@/lib/planetary-affordance';
import type { AmnesiacState } from '@/lib/amnesiac';

const cascadeOf = (s: number) => globCascade(s, planetaryAffordanceOf({ worldSeed: s } as AmnesiacState));
const SEEDS = Array.from({ length: 20 }, (_, i) => i + 1);

describe('organisms and the origin of exchange', () => {
  it('is deterministic', () => { for (const s of SEEDS.slice(0, 4)) expect(biology(s, cascadeOf(s))).toEqual(biology(s, cascadeOf(s))); });
  it('the environment is six features read from the bio seed, each within 0..1, with a positive damage rate', () => {
    for (const s of SEEDS) { const e = envOf(cascadeOf(s)); expect(e.optimum.length).toBe(6); for (const o of e.optimum) { expect(o).toBeGreaterThanOrEqual(0); expect(o).toBeLessThanOrEqual(1); } expect(e.baseDamage).toBeGreaterThan(0); }
  });
  it('the clonal control never exchanges and never gains the competence trait', () => {
    for (const s of SEEDS.slice(0, 5)) { const b = biology(s, cascadeOf(s)); for (const t of b.control) { expect(t.fusions).toBe(0); expect(t.competence).toBe(0); } }
  });
  it('with no stress there is no damage, no exchange, and nothing to gain from it', () => {
    for (const s of SEEDS.slice(0, 8)) { const b = biology(s, cascadeOf(s), 0); expect(b.origin).toBeUndefined(); expect(b.trace.every(t => t.load === 0)).toBe(true); }
  });
  it('exchange arises from stress: where it occurs, a stressed world has already taken damage', () => {
    for (const s of SEEDS) { const b = biology(s, cascadeOf(s)); expect(b.origin).toBeDefined(); expect(b.origin!.at.damageRate).toBeGreaterThan(0); expect(b.trace.find(t => t.gen === b.origin!.first)!.fusions).toBeGreaterThan(0); }
  });
  it('the more the stress, the more often exchange takes hold (dose-response), and clones without it do worse', () => {
    const held = (scale: number) => SEEDS.filter(s => biology(s, cascadeOf(s), scale).origin?.established !== undefined).length;
    const a = held(0.05), b = held(0.25), c = held(1);
    expect(a).toBeLessThan(b); expect(b).toBeLessThan(c);
    const wins = SEEDS.filter(s => { const x = biology(s, cascadeOf(s)); return x.advantage.withSex > x.advantage.clonal; }).length;
    expect(wins).toBeGreaterThanOrEqual(18);
  });
  it('genomes stay in bounds and the mean values are real numbers', () => {
    for (const s of SEEDS.slice(0, 4)) for (const t of biology(s, cascadeOf(s)).trace) { for (const x of [t.fitness, t.load, t.competence, t.damageRate]) expect(Number.isFinite(x)).toBe(true); expect(t.fitness).toBeGreaterThan(0); expect(t.fitness).toBeLessThanOrEqual(1); expect(t.competence).toBeLessThanOrEqual(1); }
  });
});
