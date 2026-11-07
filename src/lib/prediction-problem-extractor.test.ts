import { describe, expect, it } from 'vitest';
import { worldEvents, type WorldEvent } from './events';
import { extractPredictionProblems, failureClusters } from './prediction-problem-extractor';

const top = (seed: string) => extractPredictionProblems(worldEvents(seed, 60))[0]?.cluster.kind;

describe('prediction problems come from recorded failures, not biome', () => {
  it('alpha (3 wrecks) asks about boats first', () => expect(top('alpha')).toBe('wreck'));
  it('beta (2 blights, no floods) asks about the harvest first', () => expect(top('beta')).toBe('blight'));
  it('a settlement with no recorded flood never gets a flood problem', () => {
    expect(extractPredictionProblems(worldEvents('beta', 60)).some(p => p.cluster.kind === 'flood')).toBe(false);
  });
  it('fever deaths are recorded but pruned: no warning signs, no folk class', () => {
    const evts = worldEvents('gamma', 60);
    expect(failureClusters(evts).some(c => c.kind === 'fever')).toBe(true);
    expect(extractPredictionProblems(evts).some(p => p.cluster.kind === 'fever')).toBe(false);
  });
  it('secret spirit sales become a social problem', () => {
    const sale = (id: string): WorldEvent => ({ id, year: 1, kind: 'crime', text: 'Ana sold Bo spirit in secret', motifs: [], citation: { text: '', cite: '', note: '' } });
    const p = extractPredictionProblems([sale('x1'), sale('x2'), sale('x3')]);
    expect(p[0]?.cluster.kind).toBe('illicit_trade');
    expect(p[0]?.domain).toBe('social');
    expect(p[0]?.cluster.eventIds).toEqual(['x1', 'x2', 'x3']);
  });
  it('is deterministic for the same history', () => {
    expect(extractPredictionProblems(worldEvents('delta', 60))).toEqual(extractPredictionProblems(worldEvents('delta', 60)));
  });
});
