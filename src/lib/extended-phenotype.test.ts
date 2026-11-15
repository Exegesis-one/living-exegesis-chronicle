import { describe, it, expect } from 'vitest';
import { settlementTiles, bodyFoam } from './extended-phenotype';
describe('extended phenotype', () => {
  const a = [{ x: 2, y: 0, h: 0.6 }, { x: -1.5, y: 1.5, h: 0.5 }];
  it('every dwelling grows at least one shelter tile and paths run to the centre', () => {
    const t = settlementTiles('s', a, undefined);
    expect(new Set(t.filter(x => x.role === 'shelter').map(x => x.anchor))).toEqual(new Set([0, 1]));
    expect(t.some(x => x.role === 'path')).toBe(true);
  });
  it('a person foam has a head and garment cells', () => {
    const parts = new Set(bodyFoam('p', true).map(c => c.part));
    expect(parts.has('head') && parts.has('garment')).toBe(true);
  });
});
