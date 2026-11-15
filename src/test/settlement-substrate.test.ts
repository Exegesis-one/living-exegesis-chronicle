import { describe, expect, it } from 'vitest';
import { settlementTiles } from '@/lib/extended-phenotype';
import { areaOf } from '@/lib/unified-substrate';

describe('settlements inherit their founding polygon',()=>{
  const boundary=[{x:-3,y:-2},{x:2,y:-3},{x:4,y:1},{x:0,y:3},{x:-4,y:1}];
  it('subdivision conserves the exact parent face area',()=>{
    const tiles=settlementTiles('2256171197:home',[{x:1,y:0,h:.7}],undefined,4,70,boundary);
    expect(tiles.reduce((sum,t)=>sum+areaOf(t.poly),0)).toBeCloseTo(areaOf(boundary),8);
  });
  it('every subcell stays inside each edge of the founding polygon',()=>{
    const tiles=settlementTiles('23:home',[{x:1,y:0,h:.7}],undefined,4,70,boundary);
    for(const tile of tiles) for(const p of tile.poly) boundary.forEach((a,i)=>{
      const b=boundary[(i+1)%boundary.length]; if(!b) return;
      expect((b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x)).toBeGreaterThanOrEqual(-1e-8);
    });
  });
});