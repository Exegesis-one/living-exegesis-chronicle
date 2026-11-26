import { describe, expect, it } from 'vitest';
import { plotsAround } from '../lib/tended-fields';
const flat = () => 0, dry = () => false, free = () => false;
describe('fields come only from practised tending', () => {
  it('no tending, no plots', () => { expect(plotsAround([{ cell: [5, 5], residents: 4, tends: false, channels: false }], 12, flat, dry, free, 9)).toHaveLength(0); });
  it('one plot per resident', () => { expect(plotsAround([{ cell: [5, 5], residents: 3, tends: true, channels: false }], 12, flat, dry, free, 9)).toHaveLength(3); });
  it('a plot on a terrace-height slope is terraced', () => {
    const p = plotsAround([{ cell: [5, 5], residents: 1, tends: true, channels: false }], 12, i => i * 9, dry, free, 9);
    expect(p[0]?.terrace).toBe(true);
  });
  it('never plants on water', () => {
    const p = plotsAround([{ cell: [5, 5], residents: 8, tends: true, channels: false }], 12, flat, i => i === 4, free, 9);
    expect(p.some(q => q.i === 4)).toBe(false); expect(p.find(q => q.i === 3 || q.i === 5)?.ditch).toBe(true);
  });
});
