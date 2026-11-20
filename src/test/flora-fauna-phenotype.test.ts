import { beforeAll, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { migrateWorld } from '../lib/world-migrate';
import type { NativeCivilization } from '../lib/native-civilization';
import { phenotypes, rootPhenotypeOf, growPhenotype, genesOf } from '../lib/organism-phenotype';
import { organismExpression, expressOrganism, organismPigment } from '../lib/organism-expression';
import { organismDrawing } from '../lib/organism-drawing';
import { bodyParts } from '../lib/body-parts';
import { Mesh } from '../lib/territory-models';
import { meshOrganism } from '../lib/territory-organism';
import { herdsOf, type HerdIn } from '../lib/territory-herd';
import { territoryOf, type CoarseIn } from '../lib/native-territory';
import { sceneryOf } from '../lib/territory-scenery';

function load(seed:number):NativeCivilization {const w=migrateWorld<NativeCivilization>(JSON.parse(gunzipSync(readFileSync(`public/worlds/seed-${seed}.world`)).toString()));if(!w)throw Error('Missing saved world');return w;}
describe('whole-tree phenotype illustration',()=>{
  let world:NativeCivilization;
  beforeAll(()=>{world=load(13);phenotypes(world);},60000);
  it('reads flora and fauna from the very same complete phenotype tree, including extinct ancestors',()=>{
    const ps=phenotypes(world);expect(ps.size).toBe(world.descent.radiation.nodes.length);
    for(const niche of ['harvester','ingestor','recycler','microbe']) {
      const living=world.descent.radiation.nodes.find(n=>n.niche===niche&&n.extinctAt===undefined), extinct=world.descent.radiation.nodes.find(n=>n.niche===niche&&n.extinctAt!==undefined);
      if(!living)throw Error(`Missing ${niche}`);
      for(const n of [living,...(extinct?[extinct]:[])]) {const e=organismExpression(world,n.id);expect(e?.phenotype).toBe(ps.get(n.id));expect(e?.id).toBe(n.id);expect(e?.elements.length).toBeGreaterThan(0);}
    }
  });
  it('starts the radiation at the world’s retained LECA, never a generic replacement root',()=>{
    const first=world.descent.radiation.nodes.find(n=>n.parents.includes(world.descent.origin.ancestor?.id??''));if(!first)throw Error('Missing first descendant');
    const root=rootPhenotypeOf(world);expect(root.id).toBe(world.descent.origin.ancestor?.id);expect(root.length).toBe(.00002);
    const original=phenotypes(world).get(first.id),raw=growPhenotype(world,first,genesOf(first),root);expect(original?.s).toEqual(raw.s);expect(original?.novel).toEqual(raw.novel);
  });
  it('keeps primary ancestry after a saved tree is reordered',()=>{
    const reversed={descent:{...world.descent,radiation:{...world.descent.radiation,nodes:[...world.descent.radiation.nodes].reverse()}}};
    expect(phenotypes(reversed).get('life:19692')).toEqual(phenotypes(world).get('life:19692'));
  },60000);
  it('draws creeping plant and walking animal geometry from their actual states without mutating history',()=>{
    const before=JSON.stringify(world.descent),plant=organismExpression(world,'life:19692'),animal=organismExpression(world,'life:20767');if(!plant||!animal)throw Error('Missing saved lineages');
    expect(plant.phenotype.s.form).toBe('creeping');expect(animal.phenotype.s.form).toBe('walking');expect(plant.height).toBeLessThan(animal.height);
    expect(animal.elements.filter(e=>e.kind==='limb').length).toBe(animal.phenotype.limbs);
    expect(animal.elements.filter(e=>e.kind==='eye').length).toBe(animal.phenotype.eyes);
    expect(JSON.stringify(world.descent)).toBe(before);
  });
  it('keeps 2D plates and 3D terrain on one body, pigment and provenance',()=>{
    const e=organismExpression(world,'life:20767');if(!e)throw Error('Missing creature');const d=organismDrawing(e),m=new Mesh();m.at(0,0,0,0,e.id);meshOrganism(m,e,1);
    expect(d.length).toBe(e.phenotype.length);expect(d.pigment).toEqual(organismPigment(e.phenotype));expect(d.cuts.map(c=>c.origin)).toEqual(e.elements.map(c=>c.origin));expect(m.pos.length).toBeGreaterThan(0);expect(m.pos.every(Number.isFinite)).toBe(true);
  });
  it('does not turn an aquatic phenotype into four supporting legs or fruit an eater',()=>{
    const node=world.descent.radiation.nodes.find(n=>n.id==='life:20767'),e=organismExpression(world,'life:20767');if(!node||!e)throw Error('Missing creature');
    // Controlled renderer input, not a fabricated change to the saved world.
    const p={...e.phenotype,s:{...e.phenotype.s,form:'swimming'},limbs:0},drawing=expressOrganism(node,bodyParts(node,new Map(world.descent.radiation.nodes.map(n=>[n.id,n]))),p);
    expect(drawing.elements.filter(e=>e.kind==='limb').length).toBe(0);expect(drawing.elements.some(e=>e.kind==='fin')).toBe(true);expect(drawing.elements.some(e=>e.kind.startsWith('fruit:'))).toBe(false);
  });
  it('retains lineage IDs and puts aquatic/terrestrial herd instances only on their matching ground',()=>{
    const make=(id:string,at:[number,number]):HerdIn=>({id,at,role:'herb',n:3,cohesion:.6,size:.5,sensing:.5,col:[100,120,80]});
    const animals=herdsOf({seed:13,ticks:0,years:0,food:()=>1,water:()=>1,elev:()=>0,land:(x)=>x>=0,habitable:(h,x)=>h.id==='swimmer'?x<0:x>=0,people:[]},[make('swimmer',[-30,0]),make('walker',[30,0])]);
    expect(animals.filter(b=>b.lineageId==='swimmer').length).toBeGreaterThan(0);expect(animals.filter(b=>b.lineageId==='walker').length).toBeGreaterThan(0);for(const b of animals)expect(b.gx<0).toBe(b.lineageId==='swimmer');
  });
  it('preserves different world roots and living floral/faunal phenotypes in existing snapshots',()=>{
    const a=load(35),b=load(26),draw=(w:NativeCivilization,niche:string)=>{const n=w.descent.radiation.nodes.find(n=>n.niche===niche&&n.extinctAt===undefined);if(!n)throw Error('Missing lineage');return organismExpression(w,n.id);};
    expect(a.descent.origin.ancestor?.genes?.length).toBe(700);expect(b.descent.origin.ancestor?.genes?.length).toBe(30);
    for(const niche of ['harvester','ingestor'])expect(draw(a,niche)?.phenotype).not.toEqual(draw(b,niche)?.phenotype);
  },60000);
  it('instantiates real saved flora and wild lineages together in the populated territory, never stock reeds or dogs',()=>{
    const map=JSON.parse(readFileSync('public/worlds/map-13.json','utf8')) as CoarseIn&{sites:{id:string;tx:number;ty:number}[]};
    const t=territoryOf(map,13,59,78,{n:256,span:10});
    const ground=(x:number,z:number)=>Math.max(t.seaLevel,t.height[Math.max(0,Math.min(t.n-1,Math.round(z)))*t.n+Math.max(0,Math.min(t.n-1,Math.round(x)))]??t.seaLevel)*34;
    const anchors=map.sites.map(s=>({gx:(s.tx+.5-t.x0)*t.S,gz:(s.ty+.5-t.y0)*t.S,siteId:s.id}));
    const props=sceneryOf(world,map.w,t,anchors,ground,t.seaLevel*34),plants=props.filter(q=>q.organism?.phenotype.niche==='harvester'),beasts=props.filter(q=>q.kind==='beast');
    expect(plants.length).toBeGreaterThan(0);expect(beasts.length).toBeGreaterThan(0);expect(props.some(q=>q.kind==='reed')).toBe(false);
    for(const q of [...plants,...beasts]) {expect(q.organism).toBeDefined();expect(q.organism?.phenotype).toBe(phenotypes(world).get(q.organism?.id??''));expect(world.descent.radiation.nodes.some(n=>n.id===q.organism?.id&&n.extinctAt===undefined)).toBe(true);}
    for(const q of beasts)expect(q.organism?.id).not.toBe(world.descent.radiation.sapientId);
  },60000);
});