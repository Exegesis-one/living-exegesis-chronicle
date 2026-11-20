import {describe,expect,it} from 'vitest';
import {terrainFocus,focusedDistance} from '../lib/terrain-focus';
describe('double click terrain focus',()=>{
  it('centres the clicked visible ground rather than the old camera centre',()=>{expect(terrainFocus(10,60,30,(x,z)=>[x*10,z*10,20],()=>true)).toMatchObject({gx:6,gz:3});});
  it('does not select hidden ground or empty sky',()=>{expect(terrainFocus(10,500,500,(x,z)=>[x*10,z*10,20],()=>true)).toBeUndefined();expect(terrainFocus(10,60,30,(x,z)=>[x*10,z*10,20],()=>false)).toBeUndefined();});
  it('moves closer on every double click without crossing the close limit',()=>{expect(focusedDistance(100)).toBeCloseTo(55);expect(focusedDistance(20)).toBe(12);});
});