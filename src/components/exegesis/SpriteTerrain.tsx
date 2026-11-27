import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Focus, Minus, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { territoryOf, type Territory } from '@/lib/native-territory';
import { sceneryOf } from '@/lib/territory-scenery';
import { nativeConcepts } from '@/lib/native-civilization';
import { rockExpression } from '@/lib/landscape-material';
import { ISO, isometricTiles, isoPoint, passageBetween, spriteStep, type IsoTile } from '@/lib/isometric-scene';
import { plotsAround } from '@/lib/tended-fields';
import { hasAccess } from '@/lib/native-ecology';
import { WEAR, tripsOf, wearGrid } from '@/lib/worn-paths';
import { organismSprites, personSprites, type Sprite } from '@/lib/isometric-sprites';
import { buildingPlan, paintIsometricBuilding } from '@/lib/isometric-architecture';
import { paintIsometricProp } from '@/lib/isometric-props';
import { FULL_REVEAL } from '@/lib/territory-motion';
import { COL, drawPlaces } from './IsoTerrain';
import { SETTLEMENT_ZOOM } from '@/lib/settlement-opening';
import { sceneReferent } from './scene-inquiry';
import type { TerritoryViewProps } from './TerritoryView';

type Box = { x: number; y: number; w: number; h: number };
type Layer = Box & { depth: number; paint: (ctx: CanvasRenderingContext2D) => void; id?: string; kind?: 'thing' | 'place' };
type Walker = { id: string; person: boolean; gx: number; gz: number; height: number; phase: number; frames: Sprite[] };
type Scene = { t: Territory; tiles: IsoTile[]; grid: Map<string,IsoTile>; layers: Layer[]; walkers: Walker[]; image: HTMLCanvasElement; box: Box; ground: (x: number,z: number) => number; point: (x: number,z: number) => [number,number] };
const overlaps = (a: Box,b: Box) => a.x < b.x+b.w && a.x+a.w > b.x && a.y < b.y+b.h && a.y+a.h > b.y;
const rgb = (c: readonly number[],k=1) => `rgb(${c.map(v=>Math.max(0,Math.min(255,Math.round(v*k)))).join(' ')})`;
const polygon = (pts: readonly (readonly number[])[]) => { const p=new Path2D(); pts.forEach((q,i)=>{if(i)p.lineTo(q[0]??0,q[1]??0);else p.moveTo(q[0]??0,q[1]??0);});p.closePath();return p; };
const diamond = (x:number,y:number,pad=0) => polygon([[x,y-ISO.height/2-pad],[x+ISO.width/2+pad,y],[x,y+ISO.height/2+pad],[x-ISO.width/2-pad,y]]);
const phaseOf = (id:string) => {let h=2166136261;for(const c of id)h=Math.imul(h^c.charCodeAt(0),16777619);return (h>>>0)/4294967296*Math.PI*2;};

/** Static ground and plants are rasterized once. Only small cached walkers,
 * current marks and the few intersecting foreground cuts redraw at 12 Hz. */
export function SpriteTerrain({ map, world, seed: hint, tx, ty, stands, folk, personId, onPerson, onInquire, onBack, compact, reveal }: TerritoryViewProps) {
  const cv = useRef<HTMLCanvasElement>(null), scene=useRef<Scene | null>(null);
  const [terrain,setTerrain]=useState<Territory | null>(null), [ready,setReady]=useState(false), [error,setError]=useState(false);
  const [zoom,setZoom]=useState(SETTLEMENT_ZOOM), [size,setSize]=useState({w:0,h:0});
  const pan=useRef({x:0,y:0}), pointers=useRef(new Map<number,{x:number;y:number}>()), moved=useRef(0), pinch=useRef(0);
  const targets=useRef<(Box & {id:string; person:boolean})[]>([]), camera=useRef({zoom:1,x:0,y:0});
  const selected=useRef(personId); selected.current=personId;
  const seed=world?.descent.seed??hint??0;
  const layersShown=reveal??FULL_REVEAL;
  // Quantize the opening's drawing changes, not its historical clock.
  const stage=Object.values(layersShown).map(v=>Math.round(v*12)).join(':');
  const frame=useMemo(()=>({cx:tx,cy:ty,span:8}),[tx,ty]);
  useEffect(()=>{
    let live=true;setTerrain(null);setReady(false);setError(false);pan.current={x:0,y:0};
    const done=(t:Territory)=>{if(live)setTerrain(t);};
    const coarse={...map};
    let worker:Worker|undefined;
    const fallback=()=>{try{done(territoryOf(coarse,seed,frame.cx,frame.cy,{span:frame.span,n:96}));}catch{if(live)setError(true);}};
    try {worker=new Worker(new URL('../../lib/territory-worker.ts',import.meta.url),{type:'module'});worker.onmessage=(e:MessageEvent<{t:Territory}>)=>{done(e.data.t);worker?.terminate();};worker.onerror=()=>{worker?.terminate();fallback();};worker.postMessage({id:1,coarse,seed,cx:frame.cx,cy:frame.cy,span:frame.span,n:96});}
    catch{fallback();}
    return()=>{live=false;worker?.terminate();};
  },[map,seed,frame]);
  useEffect(()=>{const el=cv.current;if(!el)return;const ro=new ResizeObserver(()=>setSize({w:el.clientWidth,h:el.clientHeight}));ro.observe(el);return()=>ro.disconnect();},[]);

  useEffect(()=>{
    if(!terrain)return;
    const css=getComputedStyle(document.documentElement),token=(name:string)=>css.getPropertyValue(name).trim();
    const ink=token('--ink'),paper=token('--paper'),water=token('--toca-water'),deep=token('--indigo');
    const buildingPalette={ink,paper,wall:token('--toca-wall'),wallShade:token('--toca-wall-shade'),wood:token('--toca-wood'),woodDark:token('--toca-wood-dark'),mustard:token('--toca-mustard'),teal:token('--toca-teal'),vermilion:token('--vermilion')};
    const propPalette={ink,paper,wood:buildingPalette.wood,woodDark:buildingPalette.woodDark,stone:buildingPalette.wallShade,water,fire:token('--toca-fire'),mustard:buildingPalette.mustard};
    const tiles=isometricTiles(terrain),grid=new Map(tiles.map(q=>[`${q.i}:${q.j}`,q]));
    const ground=(x:number,z:number)=> (grid.get(`${Math.max(0,Math.min(47,Math.floor(x/ISO.stride)))}:${Math.max(0,Math.min(47,Math.floor(z/ISO.stride)))}`)?.z??0)*layersShown.land;
    const point=(x:number,z:number)=>isoPoint(x/ISO.stride,z/ISO.stride,ground(x,z));
    const layers:Layer[]=[],walkers:Walker[]=[];
    // Worn ground from real homes and the shared buildings their people use.
    const cellOf=(sh:{tx:number;ty:number}):[number,number]=>[Math.floor((sh.tx+.5-terrain.x0)*terrain.S/ISO.stride),Math.floor((sh.ty+.5-terrain.y0)*terrain.S/ISO.stride)];
    const side=terrain.n/ISO.stride,worn=world?wearGrid(side,(i,j)=>grid.get(`${i}:${j}`)?.z??0,(i,j)=>Number.isFinite(grid.get(`${i}:${j}`)?.water),
      tripsOf(world,stands.map(st=>st.shelter)).map(t=>({a:cellOf(t.from),b:cellOf(t.to),users:t.users})),ISO.terrace):new Map();
    const fields=new Map((world?plotsAround(stands.filter(st=>!['workshop','hall'].includes(st.shelter.kind)).map(st=>{const rs=world.people.filter(p=>p.diedAt===undefined&&p.home===st.shelter.id),site=rs[0]?.siteId??'';
      return {cell:cellOf(st.shelter),residents:rs.length,tends:!!site&&hasAccess(world,site,'tending' as never),channels:!!site&&hasAccess(world,site,'channel' as never)};}),side,(i,j)=>grid.get(`${i}:${j}`)?.z??0,
      (i,j)=>!grid.has(`${i}:${j}`)||Number.isFinite(grid.get(`${i}:${j}`)?.water),(i,j)=>(worn.get(`${i}:${j}`)?.wear??0)>=WEAR.trail,ISO.terrace):[]).map(p=>[`${p.i}:${p.j}`,p]));
    for(const q of tiles){
      const z=q.z*layersShown.land,[x,y]=isoPoint(q.i+.5,q.j+.5,z),hw=ISO.width/2,hh=ISO.height/2;
      const ownColor=COL[q.cover]??COL['rock']??[120,120,120];
      // Blend nearby dry cover rather than restarting the light on each diamond.
      const neighbours=[q,...[[1,0],[-1,0],[0,1],[0,-1]].flatMap(([di,dj])=>{const n=grid.get(`${q.i+(di??0)}:${q.j+(dj??0)}`);return n&&!Number.isFinite(n.water)&&Math.abs(n.z-q.z)<=ISO.plateau?[n]:[];})];
      const color=ownColor.map((v,c)=>v*.65+neighbours.reduce((s,n)=>s+(COL[n.cover]?.[c]??v),0)/neighbours.length*.35);
      const mineral=world?rockExpression(world.descent.pav,q.layer,q.river?.8:.2):null,rock=mineral?.color??color;
      const nextX=(grid.get(`${q.i+1}:${q.j}`)?.z??Math.min(-18,q.z))*layersShown.land,nextY=(grid.get(`${q.i}:${q.j+1}`)?.z??Math.min(-18,q.z))*layersShown.land;
      const dropX=Math.max(0,z-nextX),dropY=Math.max(0,z-nextY),hasWater=Number.isFinite(q.water)&&layersShown.water>0;
      const liquid=hasWater?Math.max(z,q.water*layersShown.land):z;
      const paint=(ctx:CanvasRenderingContext2D)=>{
        ctx.lineJoin='round';ctx.lineWidth=.65;ctx.strokeStyle=ink;
        for(const [side,drop,k] of [[1,dropX,.7],[-1,dropY,.48]] as const){if(drop<.2)continue;
          const face=polygon([[x,y+hh],[x+side*hw,y],[x+side*hw,y+drop],[x,y+hh+drop]]);
          const wash=ctx.createLinearGradient(x,y,x,y+drop+hh);wash.addColorStop(0,rgb(rock,k*1.1));wash.addColorStop(1,rgb(rock,k*.8));ctx.fillStyle=wash;ctx.fill(face);
          // Broad continuous strata, not a tiny outlined brick wall per tile.
          const at=(u:number,v:number):[number,number]=>[x+side*hw*u,y+hh-hh*u+v];
          ctx.save();ctx.clip(face);
          for(let h=Math.floor(z/24)*24;h>z-drop;h-=24){const v=z-h;
            ctx.fillStyle=rgb(rock,k*(1+Math.sin(h*.035)*.055));ctx.fill(polygon([at(0,v),at(1,v),at(1,v+24),at(0,v+24)]));
            ctx.strokeStyle=`color-mix(in srgb, ${ink} 12%, transparent)`;ctx.lineWidth=.45;ctx.beginPath();ctx.moveTo(...at(0,v));ctx.lineTo(...at(1,v));ctx.stroke();}
          if(phaseOf(`fracture:${q.gx}:${q.gz}`)<.55){ctx.strokeStyle=rgb(rock,k*.85);ctx.lineWidth=.6;ctx.beginPath();ctx.moveTo(...at(.55,5));ctx.lineTo(...at(.48,Math.min(drop,28)));ctx.stroke();}
          ctx.restore();ctx.strokeStyle=`color-mix(in srgb, ${ink} 28%, ${rgb(rock,k)})`;ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(x,y+hh);ctx.lineTo(x+side*hw,y);ctx.stroke();
          // Where a worn path actually crosses this edge, the face carries the
          // crossing its people would make: a ramp, cut steps or a ladder.
          const nb=grid.get(side===1?`${q.i+1}:${q.j}`:`${q.i}:${q.j+1}`),here=worn.get(`${q.i}:${q.j}`),there=nb&&worn.get(`${nb.i}:${nb.j}`);
          if(nb&&layersShown.settle>0&&(here?.wear??0)>=WEAR.trail&&(there?.wear??0)>=WEAR.trail&&!Number.isFinite(nb.water)){
            const kind=passageBetween(q,nb),road=(here?.wear??0)>=WEAR.road,tread=road?rgb(rock,1.15):token('--toca-wood');ctx.globalAlpha=layersShown.settle;
            if(kind==='ramp'){const r=polygon([at(.28,0),at(.72,0),at(.72,drop),at(.28,drop)]);ctx.fillStyle=tread;ctx.fill(r);ctx.strokeStyle=ink;ctx.lineWidth=.6;ctx.stroke(r);}
            else if(kind==='steps'){const n=Math.max(2,Math.round(drop/6));for(let r=0;r<n;r++){const v0=r*drop/n,v1=(r+1)*drop/n,t0=polygon([at(.26,v0),at(.74,v0),at(.74,v0+(v1-v0)*.45),at(.26,v0+(v1-v0)*.45)]),r0=polygon([at(.26,v0+(v1-v0)*.45),at(.74,v0+(v1-v0)*.45),at(.74,v1),at(.26,v1)]);
              ctx.fillStyle=tread;ctx.fill(t0);ctx.fillStyle=rgb(rock,k*.7);ctx.fill(r0);ctx.strokeStyle=ink;ctx.lineWidth=.45;ctx.stroke(t0);}}
            else{ctx.strokeStyle=token('--toca-wood-dark');ctx.lineWidth=1.2;const [a0,a1]=[at(.42,-2),at(.42,drop)],[b0,b1]=[at(.58,-2),at(.58,drop)];ctx.beginPath();ctx.moveTo(...a0);ctx.lineTo(...a1);ctx.moveTo(...b0);ctx.lineTo(...b1);
              for(let v=3;v<drop;v+=5){const [l0,l1]=at(.42,v),[r0,r1]=at(.58,v);ctx.moveTo(l0,l1);ctx.lineTo(r0,r1);}ctx.stroke();}
            ctx.globalAlpha=1;}
          // Overhanging lip of the top cover, jagged where turf spills over.
          if(q.cover!=='rock'&&q.cover!=='sand'&&!Number.isFinite(q.water)){ctx.fillStyle=rgb(color,1.05);ctx.beginPath();ctx.moveTo(x,y+hh);
            for(let t=0;t<=4;t++){const u=t/4,d=1.5+Math.sin((q.i+q.j+u)*.7)*.5;const [px,py]=at(u,d);ctx.lineTo(px,py);}
            ctx.lineTo(x+side*hw,y);ctx.closePath();ctx.fill();}
        }
        // Subpixel overlap closes raster seams between equal-height neighbours.
        const top=diamond(x,y,.35),wash=ctx.createLinearGradient(-ISO.width*24,-ISO.height*24,ISO.width*24,ISO.height*24);
        wash.addColorStop(0,rgb(color,1.08));wash.addColorStop(1,rgb(color,.96));ctx.fillStyle=wash;ctx.fill(top);
        const path=worn.get(`${q.i}:${q.j}`);
        if(path&&path.wear>=WEAR.trail&&!hasWater&&layersShown.settle>0){ctx.save();ctx.clip(top);const road=path.wear>=WEAR.road;
          ctx.globalAlpha=road?.85:.55;ctx.fillStyle=road?rgb(rock,1.05):token('--toca-wood');ctx.fill(diamond(x,y));ctx.globalAlpha=1;
          if(road){ctx.strokeStyle=ink;ctx.lineWidth=.5;for(const [u,v] of [[-6,-1],[2,-3],[-1,3],[7,1]] as const){ctx.beginPath();ctx.ellipse(x+u,y+v,3.2,1.6,0,0,7);ctx.stroke();}}
          if(path.step){ctx.strokeStyle=ink;ctx.lineWidth=.9;for(let k=-1;k<=1;k++){ctx.beginPath();ctx.moveTo(x-8+k*3,y+k*2-2);ctx.lineTo(x+8+k*3,y+k*2+2);ctx.stroke();}}
          ctx.restore();}
        const plot=fields.get(`${q.i}:${q.j}`);
        if(plot&&layersShown.settle>0){ctx.save();ctx.clip(top);ctx.globalAlpha=.7;ctx.fillStyle=token('--toca-mustard');ctx.fill(top);ctx.globalAlpha=1;ctx.strokeStyle=rgb(color,.6);ctx.lineWidth=.8;
          for(let r=-3;r<=3;r++){ctx.beginPath();ctx.moveTo(x-hw+r*4,y+r*2);ctx.lineTo(x+r*4,y-hh+r*2+hh);ctx.stroke();}
          if(plot.terrace){ctx.strokeStyle=ink;ctx.lineWidth=1.1;ctx.stroke(top);}
          if(plot.ditch){ctx.strokeStyle=water;ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(x-hw,y);ctx.lineTo(x,y+hh);ctx.stroke();}ctx.restore();}
        // Dense hashed ground texture: two-tone patches, grass tufts and the odd
        // flower on soft cover, pebbles and cracks on stone. Fixed per tile.
        ctx.save();ctx.clip(top);
        if(!hasWater&&!plot&&(path?.wear??0)<WEAR.trail){const soft=q.cover!=='rock'&&q.cover!=='sand',R=(k:number)=>phaseOf(`${seed}:${q.gx}:${q.gz}:${k}`)/6.283;
          for(let b=0;b<1;b++){ctx.fillStyle=rgb(color,R(b+40)>.5?1.06:.95);ctx.globalAlpha=.2;ctx.beginPath();ctx.ellipse(x+(R(b)-.5)*hw*1.4,y+(R(b+9)-.5)*hh*1.2,3+R(b+3)*5,1.5+R(b+5)*2,0,0,7);ctx.fill();}ctx.globalAlpha=1;
          if(soft){for(let b=0;b<3;b++){const px=x+(R(b+20)-.5)*hw*1.6,py=y+(R(b+30)-.5)*hh*1.6,hgt=2+R(b+50)*2.5;ctx.strokeStyle=rgb(color,b%3?.8:1.15);ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(px-1.4,py-hgt*.7);ctx.lineTo(px,py);ctx.lineTo(px+.2,py-hgt);ctx.moveTo(px,py);ctx.lineTo(px+1.5,py-hgt*.6);ctx.stroke();}
          }
          else{ctx.strokeStyle=rgb(rock,.6);ctx.lineWidth=.6;for(let b=0;b<4;b++){const px=x+(R(b+20)-.5)*hw*1.4,py=y+(R(b+30)-.5)*hh*1.2;ctx.beginPath();ctx.moveTo(px-3,py);ctx.lineTo(px,py-1);ctx.lineTo(px+2,py+1);ctx.stroke();ctx.fillStyle=rgb(rock,1.2);ctx.beginPath();ctx.ellipse(px+3,py+1,1.4,.8,0,0,7);ctx.fill();}}}
        ctx.restore();
        if(hasWater){const wy=y-(liquid-z),p=diamond(x,wy);ctx.globalAlpha=layersShown.water;const blue=ctx.createLinearGradient(x,wy-hh,x,wy+hh);blue.addColorStop(0,water);blue.addColorStop(1,`color-mix(in srgb, ${water} 82%, ${deep})`);ctx.fillStyle=blue;ctx.fill(p);
          ctx.save();ctx.clip(p);ctx.lineCap='round';
          for(let r=0;r<(q.river?5:3);r++){const R=phaseOf(`${seed}:water:${q.gx}:${q.gz}:${r}`)/6.283,px=x+(R-.5)*hw*1.35,py=wy+(phaseOf(`wave:${q.gx}:${q.gz}:${r}`)/6.283-.5)*hh*1.2,len=3+R*7;
            ctx.strokeStyle=`color-mix(in srgb, ${r%2?deep:paper} ${q.river?48:30}%, transparent)`;ctx.lineWidth=r%2?.55:.85;ctx.beginPath();ctx.moveTo(px-len/2,py);ctx.quadraticCurveTo(px,py-1.5,px+len/2,py);ctx.stroke();}
          ctx.restore();
          ctx.strokeStyle=`color-mix(in srgb, ${paper} 75%, ${water})`;ctx.lineWidth=1.1;
          for(const [di,dj,side] of [[1,0,1],[0,1,-1]] as const){if(Number.isFinite(grid.get(`${q.i+di}:${q.j+dj}`)?.water))continue;ctx.beginPath();ctx.moveTo(x,wy+hh);ctx.lineTo(x+side*hw,wy);ctx.stroke();}ctx.globalAlpha=1;}
      };
      layers.push({x:x-hw-1,y:y-hh-Math.max(0,liquid-z)-1,w:ISO.width+2,h:ISO.height+Math.max(dropX,dropY,liquid-z)+2,depth:q.i+q.j,paint});
    }
    const tile=(a:{tx:number;ty:number})=>({gx:(a.tx+.5-terrain.x0)*terrain.S,gz:(a.ty+.5-terrain.y0)*terrain.S});
    const anchors=world?[...stands.map(s=>({...tile(s.shelter),siteId:world.people.find(p=>p.home===s.shelter.id)?.siteId})),...folk.map(f=>({...tile(f),siteId:world.people.find(p=>p.id===f.id)?.siteId}))]:[];
    const physical=(x:number,z:number)=>(ground(x,z)/ISO.relief+terrain.seaLevel)*34;
    const props=world?sceneryOf(world,map.w,terrain,anchors,physical,terrain.seaLevel*34):[];
    const ids=world?[...nativeConcepts(world).keys()].sort((a,b)=>b.length-a.length):[];
    for(const q of props){
      const [x,y]=point(q.gx,q.gz),depth=(q.gx+q.gz)/ISO.stride-1;
      if(q.organism){const frames=organismSprites(q.organism,ink,paper),aspect=frames[0]?.aspect??1,height=Math.min((q.kind==='beast'?28:36+Math.min(24,Math.log2(1+q.organism.height)*8))*q.s,(q.kind==='beast'?48:40+q.s*12)/Math.max(.1,aspect));
        if(q.kind==='beast'){if(layersShown.animals>0)walkers.push({id:sceneReferent(q.seed,ids),person:false,gx:q.gx,gz:q.gz,height:height*layersShown.animals,phase:phaseOf(q.seed),frames});continue;}
        const sprite=frames[0];if(!sprite||layersShown.plants<=0)continue;const h=height*layersShown.plants,w=h*sprite.aspect;
        layers.push({x:x-w/2,y:y-h,w,h,depth,id:sceneReferent(q.seed,ids),kind:'thing',paint:ctx=>{ctx.globalAlpha=.18;ctx.fillStyle=ink;ctx.beginPath();ctx.ellipse(x,y,w*.35,3,0,0,7);ctx.fill();ctx.globalAlpha=1;ctx.drawImage(sprite.image,x-w/2,y-h,w,h);}});
      }else if(q.kind==='rock'){
        const h=16*q.s,w=22*q.s,c=q.rock?.color??q.col;
        layers.push({x:x-w/2,y:y-h,w,h,depth,id:q.seed,kind:'thing',paint:ctx=>{ctx.fillStyle=rgb(c,.7);ctx.strokeStyle=ink;ctx.lineWidth=.9;const p=polygon([[x-w/2,y-2],[x-w*.42,y-h*.8],[x+w*.08,y-h],[x+w*.45,y-h*.64],[x+w/2,y],[x,y+2]]);ctx.fill(p);ctx.stroke(p);ctx.fillStyle=rgb(c,1.18);ctx.fill(polygon([[x-w*.42,y-h*.8],[x+w*.08,y-h],[x+w*.45,y-h*.64],[x,y-h*.52]]));if(q.rock?.form==='laminated')for(let b=3;b<h;b+=4){ctx.beginPath();ctx.moveTo(x-w*.36,y-b);ctx.lineTo(x+w*.4,y-b-2);ctx.stroke();}}});
      }else if(layersShown.settle>0){
        // Every retained work record has its own printed object, not a generic crate.
        const h=28*q.s,w=28*q.s;
        layers.push({x:x-w/2,y:y-h,w,h,depth,id:sceneReferent(q.seed,ids),kind:'thing',paint:ctx=>paintIsometricProp(ctx,q.kind,x,y,q.s*layersShown.settle,{...propPalette,stone:rgb(q.col,.95)})});
      }
    }
    if(layersShown.settle>0)for(const stand of stands){const {gx,gz}=tile(stand.shelter);if(gx<0||gz<0||gx>=terrain.n||gz>=terrain.n)continue;const [x,y]=point(gx,gz),u=layersShown.settle*1.18,plan=buildingPlan(stand.shelter,stand.features);
      const bw=(plan.awning?96:78)*plan.width*u,bh=(plan.wallHeight+plan.roofHeight+(plan.chimney?30:14))*u;
      layers.push({x:x-bw/2,y:y-bh,w:bw,h:bh+12*u,depth:(gx+gz)/ISO.stride-1,id:stand.shelter.id,kind:'place',paint:ctx=>{
        if(!stand.features.includes('wall')){drawPlaces(ctx,[stand],[],undefined,()=>[x,y],2*u,()=>0);return;}
        paintIsometricBuilding(ctx,x,y,u,stand.shelter,stand.features,buildingPalette);
      }});
    }
    const counts=new Map<string,number>();
    if(layersShown.settle>0)for(const f of folk){if(!f.plate)continue;const at=tile(f);if(at.gx<0||at.gz<0||at.gx>=terrain.n||at.gz>=terrain.n)continue;const key=`${f.tx}:${f.ty}`,count=counts.get(key)??0;counts.set(key,count+1);
      const gx=at.gx+(count%4-1.5)*2,gz=at.gz+2+Math.floor(count/4)*2;
      const frames=personSprites(f.plate),aspect=frames[0]?.aspect??1;
      walkers.push({id:f.id,person:true,gx,gz,height:Math.min(38+12*(f.app?.grown??1),64/Math.max(.1,aspect))*layersShown.settle,phase:phaseOf(f.id),frames});
    }
    layers.sort((a,b)=>a.depth-b.depth);
    const left=Math.floor(Math.min(...layers.map(q=>q.x)))-4,top=Math.floor(Math.min(...layers.map(q=>q.y)))-80,right=Math.ceil(Math.max(...layers.map(q=>q.x+q.w)))+4,bottom=Math.ceil(Math.max(...layers.map(q=>q.y+q.h)))+8;
    const image=document.createElement('canvas');image.width=right-left;image.height=bottom-top;const ctx=image.getContext('2d');if(!ctx)return;ctx.translate(-left,-top);for(const layer of layers)layer.paint(ctx);
    scene.current={t:terrain,tiles,grid,layers,walkers,image,box:{x:left,y:top,w:image.width,h:image.height},ground,point};
  },[terrain,world,stands,folk,stage]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(()=>{
    const canvas=cv.current;if(!canvas||!size.w||!size.h)return;const ctx=canvas.getContext('2d');if(!ctx)return;
    const dpr=Math.min(window.devicePixelRatio||1,1.5);canvas.width=Math.round(size.w*dpr);canvas.height=Math.round(size.h*dpr);
    const reduce=window.matchMedia('(prefers-reduced-motion: reduce)'),css=getComputedStyle(document.documentElement),ink=css.getPropertyValue('--ink').trim(),paper=css.getPropertyValue('--paper').trim(),water=css.getPropertyValue('--toca-water').trim();
    let raf=0,last=-Infinity;
    const draw=(now:number)=>{
      raf=requestAnimationFrame(draw);if(document.hidden||now-last<1000/ISO.fps)return;last=now;
      const s=scene.current;if(!s)return;const time=reduce.matches?0:now/1000;
      const focus=s.point((tx+.5-s.t.x0)*s.t.S,(ty+.5-s.t.y0)*s.t.S),scale=zoom;
      const ox=size.w/2-focus[0]*scale+pan.current.x,oy=size.h*.68-focus[1]*scale+pan.current.y;camera.current={zoom:scale,x:ox,y:oy};
      ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,size.w,size.h);ctx.save();ctx.translate(ox,oy);ctx.scale(scale,scale);ctx.drawImage(s.image,s.box.x,s.box.y);
      // Surface-only current strokes. Direction comes from neighbouring liquid
      // levels in the real drainage, never an invented river path.
      ctx.strokeStyle=`color-mix(in srgb, ${paper} 65%, ${water})`;ctx.lineWidth=.8;
      if(layersShown.water>0)for(const q of s.tiles){if(!Number.isFinite(q.water)||(q.i*7+q.j*3)%4!==0)continue;
        const [x,y]=isoPoint(q.i+.5,q.j+.5,Math.max(q.z,q.water)*layersShown.land),dx=s.grid.get(`${q.i+1}:${q.j}`)?.water??q.water,dy=s.grid.get(`${q.i}:${q.j+1}`)?.water??q.water;
        const phase=(time*.35+phaseOf(`${q.i}:${q.j}`))%1,dir=dx<dy?1:-1;ctx.save();ctx.clip(diamond(x,y));ctx.beginPath();ctx.moveTo(x-8+phase*14,y-2);ctx.lineTo(x-2+phase*14,y-2+dir*2);ctx.stroke();ctx.restore();}
      targets.current=[];
      const moving=s.walkers.map(w=>{
        const height=s.ground(w.gx,w.gz),start=s.grid.get(`${Math.floor(w.gx/ISO.stride)}:${Math.floor(w.gz/ISO.stride)}`),swimming=!w.person&&Number.isFinite(start?.water),allowed=(x:number,z:number)=>{const q=s.grid.get(`${Math.floor(x/ISO.stride)}:${Math.floor(z/ISO.stride)}`);if(!q||Number.isFinite(q.water)!==swimming||!start)return false;const way=passageBetween(start,q);return way==='level'||way==='ramp'||(w.person&&way==='steps');};
        const [gx,gz]=spriteStep(w.gx,w.gz,time,w.phase,allowed),[x,y]=s.point(gx,gz),sprite=w.frames[Math.floor(time*4+w.phase)%w.frames.length]??w.frames[0];
        return {...w,gx,gz,x,y,depth:(gx+gz)/ISO.stride-1,sprite};
      }).sort((a,b)=>a.depth-b.depth);
      for(const w of moving){if(!w.sprite)continue;const width=w.height*w.sprite.aspect,box={x:w.x-width/2,y:w.y-w.height,w:width,h:w.height};
        if(!overlaps(box,{x:-ox/scale,y:-oy/scale,w:size.w/scale,h:size.h/scale}))continue;
        ctx.globalAlpha=.22;ctx.fillStyle=ink;ctx.beginPath();ctx.ellipse(w.x,w.y,width*.3,3,0,0,7);ctx.fill();ctx.globalAlpha=1;
        if(w.id===selected.current){ctx.strokeStyle=paper;ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(w.x,w.y,width*.5,5,0,0,7);ctx.stroke();}
        ctx.drawImage(w.sprite.image,box.x,box.y,box.w,box.h);
        for(const layer of s.layers)if(layer.depth>w.depth&&overlaps(layer,box))layer.paint(ctx);
        targets.current.push({...box,id:w.id,person:w.person});
      }
      for(const layer of s.layers)if(layer.id)targets.current.push({...layer,id:layer.id,person:false});ctx.restore();
      if(!ready)setReady(true);
    };raf=requestAnimationFrame(draw);return()=>cancelAnimationFrame(raf);
  },[ready,size,zoom,tx,ty,reveal,stage]);
  const changeZoom=(factor:number)=>setZoom(z=>Math.min(2.2,Math.max(.35,z*factor)));
  const distance=()=>{const [a,b]=[...pointers.current.values()];return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0;};
  return <div className="w-full">
    <div className={`territory-surface relative w-full overflow-hidden touch-none bg-background ${reveal?'iso-opening-surface':'h-[34rem] border border-ink cursor-grab'}`} data-scene-ready={ready?'1':undefined} data-camera-mode="fixed-isometric" data-camera-zoom={zoom} data-focus-x={tx} data-focus-y={ty} data-growth={stage} data-selected-person={personId} data-sprite-count={scene.current?.walkers.length} data-static-count={scene.current?.layers.length}
      onPointerDown={e=>{if(reveal)return;e.currentTarget.setPointerCapture(e.pointerId);pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});moved.current=0;pinch.current=distance();}}
      onPointerMove={e=>{const last=pointers.current.get(e.pointerId);if(!last)return;pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.current.size>1){const d=distance();if(pinch.current>0)changeZoom(d/pinch.current);pinch.current=d;moved.current=99;return;}const dx=e.clientX-last.x,dy=e.clientY-last.y;pan.current.x+=dx;pan.current.y+=dy;moved.current+=Math.abs(dx)+Math.abs(dy);}}
      onPointerUp={e=>{const count=pointers.current.size;pointers.current.delete(e.pointerId);pinch.current=0;if(count!==1||moved.current>6||reveal)return;const r=e.currentTarget.getBoundingClientRect(),c=camera.current,x=(e.clientX-r.left-c.x)/c.zoom,y=(e.clientY-r.top-c.y)/c.zoom;
        const hits=targets.current.filter(q=>x>=q.x&&x<=q.x+q.w&&y>=q.y&&y<=q.y+q.h),hit=hits.find(q=>q.person)??hits.at(-1);if(hit){if(hit.person)onPerson?.(hit.id);else onInquire?.(hit.id);}}}
      onPointerCancel={e=>{pointers.current.delete(e.pointerId);pinch.current=0;}}
      onDoubleClick={e=>{if(reveal)return;e.preventDefault();const r=e.currentTarget.getBoundingClientRect();pan.current.x+=r.width/2-(e.clientX-r.left);pan.current.y+=r.height/2-(e.clientY-r.top);changeZoom(1.25);}}
      data-wheel-zoom onWheel={e=>{if(!reveal)changeZoom(e.deltaY<0?1.1:1/1.1);}}>
      <canvas ref={cv} aria-label="Illustrated isometric territory" className="absolute inset-0 h-full w-full" />
      {!ready&&<span role="status" className="absolute bottom-4 left-4 text-sm text-foreground">{error?'This ground could not be drawn.':'Shaping this ground…'}</span>}
    </div>
    {!reveal&&<div className="mt-2 flex items-center gap-2">
      <Button variant="ghost" size="icon" title="Whole world" aria-label="Whole world" onClick={onBack}><ArrowLeft size={17}/></Button>
      <Button variant="ghost" size="icon" title="Zoom out" aria-label="Zoom out" onClick={()=>changeZoom(1/1.2)}><Minus size={17}/></Button>
      <Button variant="ghost" size="icon" title="Zoom in" aria-label="Zoom in" onClick={()=>changeZoom(1.2)}><Plus size={17}/></Button>
      <Button variant="ghost" size="icon" title="Settlement" aria-label="Settlement" onClick={()=>{pan.current={x:0,y:0};setZoom(SETTLEMENT_ZOOM);}}><Focus size={17}/></Button>
      {!compact&&<span className="text-sm text-muted-foreground">{map.sites.find(q=>q.tx===tx&&q.ty===ty)?.name??''}</span>}
    </div>}
  </div>;
}