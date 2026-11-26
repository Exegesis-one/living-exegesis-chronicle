import { describe, expect, it } from 'vitest';
import { drain, riverMask, runoffSources } from '@/lib/native-erosion';
import { carveRivers, territoryOf, type CoarseIn } from '@/lib/native-territory';
import { rockExpression } from '@/lib/landscape-material';
import type { PlanetaryAffordanceVector } from '@/lib/planetary-affordance';

const basin=()=>{
  const n=12,N=n*n,h=new Float32Array(N),sea=new Uint8Array(N),rain=new Float32Array(N).fill(.8),hard=new Float32Array(N).fill(.7);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=y*n+x;h[i]=.2+(n-y)*.04+Math.abs(x-6)*.03;if(y===n-1){sea[i]=1;h[i]=.1;}}
  return {n,N,h,sea,rain,hard};
};
describe('physical landscape catchments',()=>{
  it('conserves supplied runoff through the whole drainage graph',()=>{
    const g=basin(),sources=runoffSources(g.rain,g.hard),d=drain(g.h,g.sea,g.n,sources);
    let outlets=0;for(let i=0;i<g.N;i++)if(d.to[i]===-1)outlets+=d.acc[i]??0;
    expect(outlets).toBeCloseTo(sources.reduce((a,b)=>a+b,0),4);
  });
  it('has no rain-fed rivers when the landscape receives no runoff',()=>{
    const g=basin(),d=drain(g.h,g.sea,g.n,runoffSources(new Float32Array(g.N),g.hard));
    expect(riverMask(d,g.sea,3).some(x=>x>0)).toBe(false);
  });
  it('every river continues downstream to a river, sea or domain outlet',()=>{
    const g=basin(),d=drain(g.h,g.sea,g.n,runoffSources(g.rain,g.hard)),river=riverMask(d,g.sea,3);
    expect(river.reduce((a,b)=>a+b,0)).toBeGreaterThan(5);
    for(let i=0;i<g.N;i++)if(river[i]){const next=d.to[i]??-1;if(next>=0)expect(Boolean(river[next]||g.sea[next])).toBe(true);}
  });
  it('confluence water surfaces do not step uphill downstream',()=>{
    const g=basin(),d=drain(g.h,g.sea,g.n),river=riverMask(d,g.sea,3),water=new Float32Array(g.N).fill(NaN);
    carveRivers(g.h,river,g.sea,d,water,g.n,.1);
    let checked=0;for(let i=0;i<g.N;i++){const j=d.to[i]??-1,a=water[i],b=water[j];if(river[i]&&j>=0&&a!==undefined&&b!==undefined&&Number.isFinite(a)&&Number.isFinite(b)){expect(a+1e-6).toBeGreaterThanOrEqual(b);checked++;}}
    expect(checked).toBeGreaterThan(5);
  });
  it('overlapping territory crops share exactly the same ground and water',()=>{
    const g=basin();const c:CoarseIn={w:g.n,h:g.n,seaLevel:.1,height:g.h,sea:g.sea,rain:g.rain,temp:new Float32Array(g.N).fill(.5),cover:new Uint8Array(g.N),river:new Uint8Array(g.N),cliff:new Uint8Array(g.N),strata:new Uint8Array(g.N),layers:['bedrock'],covers:['rock']};
    const a=territoryOf(c,19,5,8,{n:64,span:4,steps:0}),b=territoryOf(c,19,6,8,{n:64,span:4,steps:0});
    let wet=0;for(let y=0;y<64;y++)for(let x=16;x<64;x++){
      const i=y*64+x,j=y*64+x-16;expect(a.height[i]).toBe(b.height[j]);expect(a.water[i]).toBe(b.water[j]);if(Number.isFinite(a.water[i]))wet++;
    }expect(wet).toBeGreaterThan(0);
  });
});

const pav={mineralPrecipitation:'silica-heavy',dissipationRate:'glass-static'} as PlanetaryAffordanceVector;
describe('IAS-grounded material specificity',()=>{
  it('exposes silica crystals but rounds the same substrate under wet weathering',()=>{
    expect(rockExpression(pav,'bedrock',0).form).toBe('crystalline');
    expect(rockExpression({...pav,dissipationRate:'rapid-weathering'},'bedrock',1).form).toBe('rounded');
  });
  it('keeps depositional laminae distinct from volcanic columns',()=>{
    expect(rockExpression(pav,'clay',0).form).toBe('laminated');
    expect(rockExpression(pav,'ash',0).form).toBe('columnar');
  });
});