import { describe, expect, it } from 'vitest';
import { emptyAmnesiac } from '@/lib/amnesiac';
import { buildEvolutionaryWorld } from '@/lib/evolutionary-world';
import { globCascade } from '@/lib/glob-cascade';
import { planetaryAffordanceOf } from '@/lib/planetary-affordance';
import { synthesize } from '@/lib/abiogenesis';

describe('executed bottom-up descent', () => {
  const state = { ...emptyAmnesiac(), worldSeed: 11 };
  it('conserves abstract reaction matter and accounts for every unit of energy', () => {
    const q = synthesize(globCascade(11, planetaryAffordanceOf(state)));
    const { storedEnergy, ...matter } = q.final;
    expect(Object.values(matter).reduce((a, b) => a + b, 0)).toBeCloseTo(q.suppliedMatter, 9);
    expect(storedEnergy + q.spentEnergy + q.dissipatedEnergy).toBeCloseTo(q.suppliedEnergy, 9);
    expect(Object.values(q.final).every(x => x >= 0 && Number.isFinite(x))).toBe(true);
  });
  it('runs the same seed identically without mutating the input', () => {
    const before = JSON.stringify(state);
    expect(buildEvolutionaryWorld(state)).toEqual(buildEvolutionaryWorld(state));
    expect(JSON.stringify(state)).toBe(before);
  });
  it('requires real common ancestry and retains both trophic potentials', () => {
    const w = buildEvolutionaryWorld(state), a = w.origin.ancestor;
    expect(a).toBeDefined();
    expect(a?.metabolism.harvest).toBeGreaterThan(0);
    expect(a?.metabolism.ingestion).toBeGreaterThan(0);
    const ids = new Set([...globCascade(11, w.pav).rounds.flat().map(g => g.id), ...w.records.map(n => n.id)]);
    for (const n of w.records) for (const parent of n.parents) expect(ids.has(parent), `${n.id} missing ${parent}`).toBe(true);
    expect(w.radiation.nodes.some(n => n.niche === 'harvester')).toBe(true);
    expect(w.radiation.nodes.some(n => n.niche === 'ingestor')).toBe(true);
    expect(w.radiation.nodes.filter(n => n.niche === 'virus').length).toBeGreaterThan(1);
    console.log('EXECUTED WORLD', JSON.stringify({ seed: w.seed, ancestor: a?.id, clades: w.radiation.nodes.length, sapient: w.radiation.sapientId, faults: w.faults, tools: w.tools.length, usages: w.episodes.length }));
  });
  it('only derives a body from a selected animal-like descendant', () => {
    const w = buildEvolutionaryWorld(state);
    expect(w.body).toBeDefined();
    expect(w.radiation.nodes.find(n => n.id === w.body?.ancestorId)?.niche).toBe('ingestor');
    expect(w.episodes.length).toBe(96);
    expect(w.games.some(g => g.repetitions > 1 && g.currentCost < g.firstCost)).toBe(true);
    expect(w.records.find(n => n.id === 'mind:self-report')?.parents).toContain('mind:public-posit');
  });
  it('does not fabricate life when the reaction budget is empty', () => {
    const q = synthesize(globCascade(11, planetaryAffordanceOf(state)), 0);
    expect(q.protocell).toBeUndefined();
    expect(q.records).toEqual([]);
  });
});