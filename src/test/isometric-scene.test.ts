import { describe, expect, it } from 'vitest';
import { ISO, isometricTiles, isoGround, isoPoint, reliefHeight, spriteStep, settleTerraces, passageBetween, type IsoTile } from '@/lib/isometric-scene';
import type { Territory } from '@/lib/native-territory';
const fixture = (): Territory => ({ n: 4, span: 2, S: 2, x0: 0, y0: 0, seaLevel: .25, height: new Float32Array([.3,.3,.6,.6,.3,.3,.6,.6,.4,.4,.45,.45,.4,.4,.45,.45]), water: new Float32Array(16).fill(NaN), sea: new Uint8Array(16), river: new Uint8Array(16), cliff: new Uint8Array(16), cover: new Uint8Array(16), covers: ['forest'] });
describe('fixed isometric drawing', () => {
  it('retains hills, mountains and valleys rather than flattening a crop', () => {
    const t = fixture(), tiles = isometricTiles(t);
    expect(isoGround(tiles, 4, 0, 0)).toBe(36);
    expect(isoGround(tiles, 4, 2, 0)).toBe(252);
    expect(isoGround(tiles, 4, 0, 2)).toBe(108);
  });
  it('uses a fixed 3/4 top-down projection with visible vertical relief', () => {
    expect(isoPoint(2, 1, 0)).toEqual([48, 22]);
    expect(isoPoint(2, 1, 108)).toEqual([48, -32]);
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
});
const tileAt = (z: number, rise: number): IsoTile => ({ i: 0, j: 0, gx: 0, gz: 0, z, rise, water: NaN, cover: 'grass', layer: 'bedrock', river: false });
describe('crossings between terraces', () => {
  it('a gentle hill that quantized into one step is a ramp', () => expect(passageBetween(tileAt(36, 40), tileAt(54, 55))).toBe('ramp'));
  it('a broad contour on a gentle hill is still a ramp', () => expect(passageBetween(tileAt(54, 80), tileAt(108, 90))).toBe('ramp'));
  it('a short real drop gets steps', () => expect(passageBetween(tileAt(36, 36), tileAt(90, 95))).toBe('steps'));
  it('a tall cliff is climbed', () => expect(passageBetween(tileAt(0, 0), tileAt(180, 180))).toBe('climb'));
  it('nearby tiles settle onto one large terrace', () => {
    const h = new Float32Array(36).fill(.4); h[0] = .42; h[14] = .43;
    const t = { n: 6, span: 3, S: 2, x0: 0, y0: 0, seaLevel: .25, height: h, water: new Float32Array(36).fill(NaN), sea: new Uint8Array(36), river: new Uint8Array(36), cliff: new Uint8Array(36), cover: new Uint8Array(36), covers: ['grass'] } as Territory;
    expect(new Set(isometricTiles(t).map(q => q.z)).size).toBe(1);
  });
});
const patch = (rise: (i: number, j: number) => number): IsoTile[] => Array.from({ length: 144 }, (_, k) => {
  const i = k % 12, j = Math.floor(k / 12), h = rise(i, j);
  return { ...tileAt(Math.floor(h / ISO.terrace) * ISO.terrace, h), i, j, gx: i * 2, gz: j * 2 };
});
describe('cohesive terrain contours', () => {
  it('joins shallow undulations across former square block boundaries', () => {
    const tiles = patch((i,j) => 108 + Math.sin(i*.6)*12 + Math.cos(j*.6)*8);
    settleTerraces(tiles);
    expect([...new Set(tiles.map(q => q.z))]).toEqual([108]);
  });
  it('a continuous hill uses broad contours instead of dozens of little risers', () => {
    const tiles = patch(i => 54 + i*8);
    settleTerraces(tiles);
    expect([...new Set(tiles.map(q => q.z))].sort((a,b)=>a-b)).toEqual([54,108,162]);
    expect(tiles.every(q => Math.abs(q.z-q.rise)<=ISO.plateau)).toBe(true);
  });
  it('retains the supplied wet channel and its exact bank edges', () => {
    const tiles = patch(i => i<6?100:200);
    for(const q of tiles)if(q.i===6){q.water=180;q.river=true;q.z=150;}
    const before = tiles.filter(q => q.i>=5&&q.i<=7).map(q => ({...q}));
    settleTerraces(tiles);
    expect(tiles.filter(q=>q.i>=5&&q.i<=7)).toEqual(before);
    expect(tiles.filter(q=>Number.isFinite(q.water))).toHaveLength(12);
  });
  it('preserves major escarpments rather than averaging mountain and valley together', () => {
    const tiles = patch(i => i<6?108:324);
    settleTerraces(tiles);
    expect(tiles.filter(q=>q.i===5).every(q=>q.z===108)).toBe(true);
    expect(tiles.filter(q=>q.i===6).every(q=>q.z===324)).toBe(true);
  });
  it('uses original relief, independent of traversal order, without changing its evidence', () => {
    const a=patch((i,j)=>70+i*7+Math.sin(j)*5),b=a.map(q=>({...q})).reverse();
    const original=a.map(q=>q.rise);
    settleTerraces(a);settleTerraces(b);
    expect(a.map(q=>q.z)).toEqual(b.reverse().map(q=>q.z));
    expect(a.map(q=>q.rise)).toEqual(original);
  });
});
