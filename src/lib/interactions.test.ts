import { describe, it, expect } from 'vitest';
import { INTERACT, classify, record, relations, type Ledger } from './interactions';

describe('interactions', () => {
  it('is off by default', () => { expect(INTERACT.on).toBe(false); });
  it('reads the relationship from the signs, not from a label', () => {
    expect(classify(1, 1)).toBe('mutualism');
    expect(classify(1, -1)).toBe('exploitation');
    expect(classify(0, 1)).toBe('service');
    expect(classify(1, 0)).toBe('commensalism');
    expect(classify(-1, -1)).toBe('competition');
    expect(classify(-1, 1)).toBe('reverse-exploitation');
    expect(classify(0, 0)).toBe('none');
  });
  it('nets channels per pair and keeps the breakdown', () => {
    const led: Ledger = {};
    record(led, 'g', 'p', 'grazing', 1, -1); record(led, 'g', 'p', 'pollination', 0, 0.2);
    const [r] = relations(led);
    expect(r!.relation).toBe('mixed'); expect(r!.channels['pollination']!.relation).toBe('service'); expect(r!.channels['grazing']!.relation).toBe('exploitation');
  });
  it('a pollinator that is never rewarded is a service, and a rewarded one a mutualism', () => {
    const a: Ledger = {}; record(a, 'x', 'p', 'pollination', 0, 0.5); expect(relations(a)[0]!.relation).toBe('service');
    const b: Ledger = {}; record(b, 'x', 'p', 'pollination', 0.3, 0.5); expect(relations(b)[0]!.relation).toBe('mutualism');
  });
  it('nets channels in one currency: pollination plus a smaller nectar payment is a mutualism, an overpayment an exploitation', () => {
    const a: Ledger = {}; record(a, 'x', 'p', 'pollination', 0, 1); record(a, 'x', 'p', 'nectar', 0.4, -0.4); expect(relations(a)[0]!.relation).toBe('mutualism');
    const b: Ledger = {}; record(b, 'x', 'p', 'pollination', 0, 1); record(b, 'x', 'p', 'nectar', 1.5, -1.5); expect(relations(b)[0]!.relation).toBe('exploitation');
  });
  it('scales each channel by its own largest effect, so a small channel is not drowned', () => {
    const led: Ledger = {}; record(led, 'x', 'p', 'grazing', 1000, -1000); record(led, 'y', 'q', 'pollination', 0, 0.01);
    expect(relations(led).find(r => r.subject === 'q')!.relation).toBe('service');
  });
  it('treats an effect far below the largest in its channel as zero', () => {
    const led: Ledger = {}; record(led, 'x', 'p', 'grazing', 1, -1); record(led, 'x', 'q', 'grazing', 0.001, -0.001);
    expect(relations(led).find(r => r.subject === 'q')!.relation).toBe('none');
  });
});
