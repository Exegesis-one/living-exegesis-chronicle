import { describe, it, expect } from 'vitest';
import { GROUND, resolveDrop } from './cottage-ground';
import { composeDoll, LIVES } from './paper-doll';

describe('cottage ground', () => {
  it('refuses the lit hearth', () => {
    expect(resolveDrop(GROUND.inside, 120, 260)).toEqual({ refused: expect.stringContaining('hearth') });
  });
  it('refuses the ditch water in the yard', () => {
    expect('refused' in resolveDrop(GROUND.yard, 500, 180)).toBe(true);
  });
  it('snaps to the bench as a seat', () => {
    const r = resolveDrop(GROUND.inside, 420, 265);
    expect('spot' in r && r.spot.pose).toBe('sit');
  });
});

describe('paper doll', () => {
  it('mud-ground labour yields tall boots and silt on the hem', () => {
    const kinds = composeDoll(LIVES['elder']!).layers.map(l => l.kind);
    expect(kinds).toContain('tall-boots');
    expect(kinds).toContain('silt-hem');
  });
  it('the Scholar arrives in road shoes', () => {
    expect(composeDoll(LIVES['scholar']!).layers.find(l => l.slot === 'feet')?.kind).toBe('shoes');
  });
});
