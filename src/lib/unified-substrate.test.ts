import { describe, expect, it } from 'vitest';
import { areaOf, groundPolygons, divergenceOf, evaluateTransition, substrateAt, voronoi } from './unified-substrate';

describe('unified substrate', () => {
  it('tiles cover the common plane without per-cell gaps', () => {
    const cells = [{x:0,y:0,r:1},{x:10,y:0,r:1},{x:0,y:10,r:1},{x:10,y:10,r:1}];
    expect(groundPolygons(cells).reduce((sum,p)=>sum+areaOf(p),0)).toBeCloseTo(12.4 * 12.4, 6);
  });
  it('interior corners sum to 360 degrees', () => {
    const cells = voronoi([{x:-1,y:-1},{x:1,y:-1},{x:0,y:1}],[{x:-3,y:-3},{x:3,y:-3},{x:3,y:3},{x:-3,y:3}]);
    let sum = 0, count = 0;
    for (const poly of cells) for (let i=0;i<poly.length;i++) {
      const p=poly[i], a=poly[(i+poly.length-1)%poly.length], b=poly[(i+1)%poly.length];
      if (!p || !a || !b || Math.abs(p.x)>1e-6 || Math.abs(p.y+.25)>1e-6) continue;
      const ux=a.x-p.x, uy=a.y-p.y, vx=b.x-p.x, vy=b.y-p.y;
      sum+=Math.acos((ux*vx+uy*vy)/(Math.hypot(ux,uy)*Math.hypot(vx,vy))); count++;
    }
    expect(count).toBe(3); expect(sum).toBeCloseTo(2*Math.PI,8);
  });
  it('starts mostly as open mineral pores', () => { const s = substrateAt(7, undefined, 0).tiles; expect(s.filter(t => t.state === 0).length).toBeGreaterThan(s.length * 0.8); });
  it('reaches LUCA and LECA by the end', () => { const s = substrateAt(7, undefined, 1).tiles; expect(s.some(t => t.state >= 2)).toBe(true); expect(s.filter(t => t.state >= 2).every(t => t.nested.length > 0)).toBe(true); });
  it('is deterministic', () => { expect(substrateAt(11, undefined, 0.5)).toEqual(substrateAt(11, undefined, 0.5)); });
  it('silica worlds pack at 120 degrees, living default at the golden angle', () => {
    expect(divergenceOf({ mineralPrecipitation: 'silica-heavy' } as never).regime).toBe('crystal');
    expect(divergenceOf(undefined).alpha).toBeCloseTo(2.39996323); });
  it('a pore seals only under enough flux', () => { expect(evaluateTransition(1, 4, 0.9, 0, 0)).toBe(1); expect(evaluateTransition(1, 4, 0.1, 0, 0)).toBe(0); });
});
