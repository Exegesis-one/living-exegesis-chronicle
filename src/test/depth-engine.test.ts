import { describe, it, expect } from 'vitest';
import { appendPressure, composeDepths, crossCorrelation, profileSignal, zeroVector, THRESHOLDS, type SignalHistory } from '../lib/depth-engine';
import { createScarcityPanicSystem, tickSystem, type AtomicSystem } from '../lib/atomic';
import { stepGrid, type Cell } from '../lib/atomic-grid';
import { recursiveReading } from '../lib/recursive-reading';
import { createCommunityText } from '../lib/community-text';
import { deriveFoundingCustoms } from '../lib/superstition';

describe('atomic transitions', () => {
  it('preserves the previous system, records one sample per tick and survives a quiet tick', () => {
    const s = createScarcityPanicSystem(); const copy = JSON.stringify([...s.signals]);
    const a = tickSystem(s); expect(JSON.stringify([...s.signals])).toBe(copy);
    for (const signal of a.signals.values()) expect(signal.previousValues).toHaveLength(1);
    const quiet: AtomicSystem = { ...a, agents: new Map(), couplings: [], pendingEffects: [] };
    expect(tickSystem(quiet).signals.get('actual_scarcity')?.previousValues).toHaveLength(2);
  });
  it('delays effects for the specified number of ticks', () => {
    const base: AtomicSystem = { signals: new Map([['a', { id: 'a', value: 0, previousValues: [], label: 'A', type: 'pressure' }]]), agents: new Map(), couplings: [], tick: 0, pendingEffects: [{ signalId: 'a', delta: 0.5, applyAtTick: 2 }] };
    const one = tickSystem(base), two = tickSystem(one), three = tickSystem(two);
    expect(two.signals.get('a')?.value).toBe(0); expect(three.signals.get('a')?.value).toBe(0.5);
    expect(three.pendingEffects).toEqual([]);
  });
  it('agent order cannot alter simultaneous observations', () => {
    const base = createScarcityPanicSystem();
    expect([...tickSystem(base).signals]).toEqual([...tickSystem({ ...base, agents: new Map([...base.agents].reverse()) }).signals]);
  });
});
describe('pressure history geometry', () => {
  it('a quiet hall does not become a cathedral merely by counting display steps', () => {
    const cell: Cell = { kind: 'HALL', teeth: 8, torque: 0, angle: 0, residue: 0, stress: 0, locked: false };
    expect(stepGrid({ size: 1, cells: [cell], step: 1000 }).cells[0]?.kind).toBe('HALL');
    expect(stepGrid({ size: 1, cells: [{ ...cell, cathedralEligible: true }], step: 0 }).cells[0]?.kind).toBe('CATHEDRAL');
  });
  it('a quiet atomic community retains two reading layers even at tick 10000', () => {
    const citation = { text: 'The water returns.', cite: 'x', note: '' };
    const text = createCommunityText('quiet'); const address = text.passages.find(p => p.sourceAddress)?.sourceAddress; if (!address) throw new Error('missing address');
    const atomic = deriveFoundingCustoms({ seed: 7, terrain: 'marsh', resource: 'reed', trade: 'tanner', siteId: 'site', founderId: 'first', scruple: 1, heritage: 'Ecclesiastes', citation })[0]; if (!atomic) throw new Error('missing custom');
    const g = { id: 'quiet', name: 'Quiet', siteId: 'site', foundedTick: 0, text, residents: [], visits: 0, customs: [{ text: atomic.practice, citation, atomic }] };
    expect(recursiveReading(g, address, 10000).depth).toBe(2);
  });
  it('uses the five concrete channel thresholds', () => { expect(THRESHOLDS).toEqual({ material_stress: 0.4, kinetic_drag: 0.35, social_strain: 0.45, schema_pressure: 0.3, boundary_friction: 0.4 }); });
  it('ten sustained scarcity generations deepen more than one failed harvest', () => {
    const sustained = profileSignal(Array(10).fill(0.8), 0.4), spike = profileSignal([0, 0, 0.8, 0, 0, 0, 0, 0, 0, 0], 0.4);
    expect(sustained.depth).toBeGreaterThan(spike.depth); expect(sustained.type).toBe('sustained'); expect(spike.type).toBe('spike');
  });
  it('quiet generations add no depth even after a thousand generations', () => { expect(profileSignal(Array(1000).fill(0.2), 0.4).depth).toBe(0); });
  it('distinguishes periodic pressure from rising feedback, not high correlation alone', () => {
    expect(profileSignal([0.1, 0.9, 0.1, 0.9, 0.1, 0.9], 0.4).type).toBe('oscillating');
    expect(profileSignal([0.1, 0.2, 0.4, 0.6, 0.85, 0.95], 0.4).type).toBe('cascading');
    expect(profileSignal([0.95, 0.85, 0.6, 0.4, 0.2, 0.1], 0.4).type).not.toBe('cascading');
  });
  it('requires correlation above 0.6 for compound pressure; constant signals do not fabricate correlation', () => {
    expect(crossCorrelation([0.1, 0.5, 0.8, 0.9], [0.2, 0.6, 0.9, 1])).toBeGreaterThan(0.6);
    expect(crossCorrelation([0.8, 0.8, 0.8], [0.8, 0.8, 0.8])).toBe(0);
    let history: SignalHistory | undefined;
    for (let i = 1; i <= 8; i++) history = appendPressure(history, { tick: i * 240, duration: 240, values: { ...zeroVector(), material_stress: i / 8, social_strain: i / 8 }, eventIds: [] });
    const combined = composeDepths(history); expect(combined.correlated).toContainEqual(['material_stress', 'social_strain']);
    expect(combined.firstCauseDepth).toBeGreaterThan(combined.profiles.material_stress.depth);
  });
  it('retains lifetime integral with a bounded 64-generation geometry window and applies each sample once', () => {
    let history: SignalHistory | undefined;
    for (let i = 1; i <= 100; i++) history = appendPressure(history, { tick: i * 240, duration: 240, values: { ...zeroVector(), material_stress: 1 }, eventIds: [] });
    expect(history?.samples).toHaveLength(64); expect(history?.integrals.material_stress).toBe(100);
    if (!history) throw new Error('missing history');
    expect(appendPressure(history, { tick: 24000, duration: 240, values: zeroVector(), eventIds: [] })).toBe(history);
  });
});