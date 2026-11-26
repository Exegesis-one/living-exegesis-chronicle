import { describe, expect, it } from 'vitest';
import { ISO, isometricTiles, isoGround, isoPoint, reliefHeight, spriteStep } from '@/lib/isometric-scene';
import type { Territory } from '@/lib/native-territory';
const fixture = (): Territory => ({ n: 4, span: 2, S: 2, x0: 0, y0: 0, seaLevel: .25, height: new Float32Array([.3,.3,.6,.6,.3,.3,.6,.6,.4,.4,.45,.45,.4,.4,.45,.45]), water: new Float32Array(16).fill(NaN), sea: new Uint8Array(16), river: new Uint8Array(16), cliff: new Uint8Array(16), cover: new Uint8Array(16), covers: ['forest'] });
describe('fixed isometric drawing', () => {
  it('retains hills, mountains and valleys rather than flattening a crop', () => {
    const t = fixture(), tiles = isometricTiles(t);
    expect(isoGround(tiles, 4, 0, 0)).toBe(36);
    expect(isoGround(tiles, 4, 2, 0)).toBe(252);
    expect(isoGround(tiles, 4, 0, 2)).toBe(108);
  });
  it('uses a fixed diamond projection with visible vertical relief', () => {
    expect(isoPoint(2, 0, 0)).toEqual([30, 15]);
    expect(isoPoint(2, 0, 108)).toEqual([30, -93]);
    expect(ISO.stride).toBe(2);
  });
  it('keeps a real narrow water channel and does not invent liquid on dry ground', () => {
    const t = fixture(); t.water[1] = .32; t.river[1] = 1;
    const tiles = isometricTiles(t), channel = tiles.find(q => q.i === 0 && q.j === 0);
    expect(channel?.river).toBe(true); expect(channel?.water).toBeCloseTo(50.4, 4);
    expect(tiles.filter(q => Number.isFinite(q.water))).toHaveLength(1);
  });
  it('terraces never raise ground, and the same elevation matches across crops', () => {
    for (const h of [.1,.25,.31,.6,.9]) expect(reliefHeight(h,.25)).toBeLessThanOrEqual((h-.25)*ISO.relief);
    expect(reliefHeight(.4,.25)).toBe(108);
  });
  it('rejects visual walks across water or cliffs and keeps the saved anchor', () => {
    expect(spriteStep(12, 18, 5, 2, () => false)).toEqual([12, 18]);
    const [x,z] = spriteStep(12,18,5,2,() => true);
    expect(Math.abs(x-12)).toBeLessThanOrEqual(1.6); expect(Math.abs(z-18)).toBeLessThanOrEqual(1.1);
    expect([x,z]).not.toEqual([12,18]);
  });
});import { passageBetween, type IsoTile } from '@/lib/isometric-scene';
const tileAt = (z: number, rise: number): IsoTile => ({ i: 0, j: 0, gx: 0, gz: 0, z, rise, water: NaN, cover: 'grass', layer: 'bedrock', river: false });
describe('crossings between terraces', () => {
  it('a gentle hill that quantized into one step is a ramp', () => expect(passageBetween(tileAt(36, 40), tileAt(54, 55))).toBe('ramp'));
  it('a short real drop gets steps', () => expect(passageBetween(tileAt(36, 36), tileAt(90, 95))).toBe('steps'));
  it('a tall cliff is climbed', () => expect(passageBetween(tileAt(0, 0), tileAt(180, 180))).toBe('climb'));
  it('nearby tiles settle onto one large terrace', () => {
    const h = new Float32Array(36).fill(.4); h[0] = .42; h[14] = .43;
    const t = { n: 6, span: 3, S: 2, x0: 0, y0: 0, seaLevel: .25, height: h, water: new Float32Array(36).fill(NaN), sea: new Uint8Array(36), river: new Uint8Array(36), cliff: new Uint8Array(36), cover: new Uint8Array(36), covers: ['grass'] } as Territory;
    expect(new Set(isometricTiles(t).map(q => q.z)).size).toBe(1);
  });
});
