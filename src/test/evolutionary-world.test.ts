import { describe, expect, it } from 'vitest';
import { emptyAmnesiac, type AmnesiacState } from '@/lib/amnesiac';
import { buildEvolutionaryWorld } from '@/lib/evolutionary-world';
import { globCascade } from '@/lib/glob-cascade';
import { planetaryAffordanceOf } from '@/lib/planetary-affordance';
import { synthesize } from '@/lib/abiogenesis';
import { beginSteps } from '@/lib/amnesiac';
import { rng } from '@/lib/library';
import { growResidentDescent, descentTopics } from '@/lib/resident-descent';
import { encodeBook, decodeBook } from '@/lib/book-save';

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
  it('diverges across physical substrates and reports actual stalled transitions', () => {
    const signatures = new Set<string>();
    for (const seed of [11, 23, 42, 777, 2026]) {
      const w = buildEvolutionaryWorld({ ...state, worldSeed: seed });
      signatures.add(JSON.stringify(w.origin.ancestor?.boundary));
      expect(w.body !== undefined || w.faults.length > 0).toBe(true);
      console.log('EXECUTED SEED', seed, 'sapient', w.radiation.sapientId, 'faults', w.faults);
    }
    expect(signatures.size).toBeGreaterThan(1);
  });
  it('accumulates actual resident receipts and retains ancestry through saving', () => {
    const steps = beginSteps(rng(11), 32, true, 11); let s: AmnesiacState = state;
    for (;;) { const n = steps.next(); if (n.done) { s = n.value; break; } }
    expect(s.characters.some(c => c.descent)).toBe(true);
    for (let tick = 36; tick <= 160; tick += 4) if (s.world) s = growResidentDescent({ ...s, world: { ...s.world, ticks: tick } });
    const resident = s.characters.find(c => (c.descent?.receipts.length ?? 0) > 0);
    expect(resident).toBeDefined();
    if (!resident) throw new Error('No actual learner');
    for (const receipt of resident.descent?.receipts ?? []) expect(s.characters.some(c => c.id === receipt.fromId)).toBe(true);
    expect(descentTopics(s, resident).length).toBeGreaterThan(0);
    const sameTick = growResidentDescent(s);
    expect(sameTick.characters.find(c => c.id === resident.id)?.descent?.receipts).toEqual(resident.descent?.receipts);
    expect(decodeBook(encodeBook(s)).characters.find(c => c.id === resident.id)?.descent).toEqual(resident.descent);
    console.log('ACTUAL NPC', resident.id, JSON.stringify(descentTopics(s, resident).slice(0, 2)));
  }, 60000);
});