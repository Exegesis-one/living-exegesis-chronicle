import { describe, expect, it } from 'vitest';
import { woodblockPair } from '../lib/person-woodblock';
import { lookAt, looksOf } from '../lib/native-appearance';
import { portraitState } from '../lib/native-portrait-state';
import type { BodyPlan } from '../lib/native-bodyplan';
import type { NativeCivilization, NativePerson } from '../lib/native-civilization';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { migrateWorld } from '../lib/world-migrate';
import { bodyPlanOf } from '../lib/native-bodyplan';
import type { Phenotype } from '../lib/organism-phenotype';

const p: NativePerson={id:'p',name:'P',siteId:'s',ancestorId:'a',nameParents:[],originEpisodeId:'o',known:{},stories:[],games:[],bornAt:0};
const plan:BodyPlan={nodeId:'a',trunk:2,head:true,limbs:3,joints:2,arms:4,fingers:5,eyes:5,mouth:'jaw',grafts:[],ornaments:2,stores:1,buds:1,size:.5,mobility:.5,sensing:.5,manipulation:.5,cohesion:.5,ingestion:.5,darkSight:false,hue:100,sat:.3,inherited:1,why:[]};
const appearance=lookAt(p,{pigment:.4,coat:0,curl:.3,tone:.7,stature:.3,girth:.4,reach:.6},2000);
const phenotype:Phenotype={id:'a',niche:'ingestor',s:{support:'soft',form:'walking',branching:'single',surface:'smooth',organ:'jaws',display:'none',head:'single',spread:'none',store:'none',fruit:'none',scent:'none',hue:'a',cycle:'long-lived',symmetry:'bilateral',skeleton:'none',anchor:'none',defence:'none',rearing:'scatter',society:'solitary',diet:'none',activity:'any'},length:1,eyes:5,limbs:3,window:0,novel:[],palette:['green']};
describe('emergent planar person blocks',()=>{
  it('retains anterior sensory graft origins in both body and face without adding organs',()=>{
    const grafts=[{id:'real-eye-graft',host:'eye' as const,index:0,w:.6,arose:'gene-1',originGen:2},{id:'real-limb-graft',host:'limb' as const,index:1,w:.4,arose:'gene-2',originGen:3}];
    const pair=woodblockPair({...plan,phenotype,grafts},appearance,{aged:0});
    expect(pair.face?.blocks.filter(b=>b.feature==='sensory-graft').map(b=>b.source)).toEqual(['real-eye-graft']);
    expect(pair.body.blocks.filter(b=>b.feature==='sensory-graft').map(b=>b.source)).toEqual(['real-eye-graft']);
    expect(woodblockPair({...plan,phenotype,grafts:[]},appearance,{aged:0}).face?.blocks.filter(b=>b.feature==='sensory-graft')).toHaveLength(0);
  });
  it('preserves every evolved eye and expresses inherited low-light sensing',()=>{
    const ordinary=woodblockPair({...plan,phenotype,darkSight:false},appearance,{aged:0}),dark=woodblockPair({...plan,phenotype,darkSight:true},appearance,{aged:0});
    expect(dark.face?.blocks.filter(b=>b.feature==='eye')).toHaveLength(5);
    expect(dark.face?.blocks.filter(b=>b.feature==='eye')).not.toEqual(ordinary.face?.blocks.filter(b=>b.feature==='eye'));
  });
  it('takes cranial support and integument from the phenotype without a fur helmet on smooth skin',()=>{
    const smooth=woodblockPair({...plan,phenotype},{...appearance,coat:1,length:1},{aged:0});
    const furred=woodblockPair({...plan,phenotype:{...phenotype,s:{...phenotype.s,surface:'furred',support:'fibrous'}}},{...appearance,coat:1,length:1},{aged:0});
    expect(smooth.face?.blocks.some(b=>b.feature==='hair'||b.feature==='inherited-surface')).toBe(false);
    expect(furred.face?.blocks.find(b=>b.feature==='inherited-surface')?.source).toBe('a');
    expect(furred.face?.blocks.find(b=>b.feature==='face')?.cuts).not.toEqual(smooth.face?.blocks.find(b=>b.feature==='face')?.cuts);
    expect(furred.face?.blocks.some(b=>b.feature==='hair')).toBe(false);
  });
  it('carries the actual ancestral hue rather than replacing every world with grey flesh',()=>{
    const plate=woodblockPair({...plan,hue:215,sat:.45},appearance,{aged:0}).body;
    expect(plate.hue).toBe(215);expect(plate.saturation).toBe(.45);
  });
  it('distinguishes retained shell covering from hair and teeth from a generic mouth',()=>{
    const form={headWidth:1,headHeight:1,trunkWidth:1,limbReach:1,jaw:1,cover:'shell',sourceIds:['origin']};
    const b=woodblockPair({...plan,mouth:'teeth',form},{...appearance,coat:.9},{aged:0}).body.blocks;
    expect(b.some(x=>x.feature==='shell-covering')).toBe(true);
    expect(b.some(x=>x.feature==='hair')).toBe(false);
    expect(b.some(x=>x.feature==='teeth')).toBe(true);
  });
  it('does not force a multi-limbed spine into the two-legged standing composition',()=>{
    const horizontal=woodblockPair(plan,appearance,{aged:0});
    const upright=woodblockPair({...plan,limbs:2},appearance,{aged:0});
    expect(horizontal.body.blocks.find(b=>b.feature==='body')?.cuts).not.toEqual(upright.body.blocks.find(b=>b.feature==='body')?.cuts);
    expect(horizontal.body.blocks.find(b=>b.feature==='face')?.x).toBe(80);
    expect(upright.body.blocks.find(b=>b.feature==='face')?.x).toBe(45);
  });
  it('keeps exactly the recorded eyes, arms, limbs and fingers, not a stock humanoid',()=>{
    const b=woodblockPair(plan,appearance,{aged:0}).body.blocks;
    expect(b.filter(x=>x.feature==='eye')).toHaveLength(5);
    expect(b.filter(x=>x.feature==='arm')).toHaveLength(4);
    expect(b.filter(x=>x.feature==='limb')).toHaveLength(3);
    expect(b.filter(x=>x.feature==='fingers').map(x=>x.cuts.length)).toEqual([5,5,5,5]);
  });
  it('uses inherited covering and no hair on a smooth uncoated person',()=>{
    expect(woodblockPair(plan,appearance,{aged:0}).body.blocks.some(x=>x.feature==='hair')).toBe(false);
    expect(woodblockPair(plan,{...appearance,coat:.8},{aged:0}).body.blocks.some(x=>x.feature==='hair')).toBe(true);
  });
  it('changes facial contours with inherited build, never the person’s name',()=>{
    const pair=woodblockPair(plan,appearance,{aged:0});
    expect(woodblockPair(plan,lookAt({...p,name:'Renamed'},appearance,2000),{aged:0})).toEqual(pair);
    expect(woodblockPair(plan,{...appearance,girth:.9,stature:.8},{aged:0}).face?.blocks).not.toEqual(pair.face?.blocks);
  });
  it('reads real parent edges without population-average cosmetic variation',()=>{
    const mother={...p,id:'mother'},child={...p,id:'child',parentIds:['mother']};
    const w={descent:{seed:19,radiation:{nodes:[]}},people:[mother,child],sites:[],ticks:2000,records:[]} as unknown as NativeCivilization;
    const climate={w:1,temp:[.5],sites:[{id:'s',tx:0,ty:0}]};
    const inherited=looksOf(w,climate).get(child.id);
    if(!inherited)throw new Error('Missing inherited look');
    const a=woodblockPair(plan,lookAt(child,inherited,2000),{aged:0});
    w.people.push({...p,id:'unrelated'});
    expect(woodblockPair(plan,lookAt(child,looksOf(w,climate).get(child.id),2000),{aged:0})).toEqual(a);
    child.parentIds=['unrelated'];
    expect(looksOf(w,climate).get(child.id)).not.toEqual(inherited);
  });
  it('reuses the exact same facial blocks in body and detailed portrait',()=>{
    const pair=woodblockPair(plan,appearance,{aged:.7});
    const face=pair.face?.blocks.filter(b=>b.feature!=='shoulders');
    expect(pair.body.blocks.filter(b=>b.scale===.55).map(({x,y,scale,...b})=>b)).toEqual(face?.map(({x,y,scale,...b})=>b));
  });
  it('prints clothing only after recorded adoption',()=>{
    const dressed={...p,groom:{wear:{what:'woven mantle',at:100}}};
    expect(woodblockPair(plan,lookAt(dressed,appearance,99),{aged:0}).body.blocks.some(b=>b.feature==='clothing')).toBe(false);
    expect(woodblockPair(plan,lookAt(dressed,appearance,100),{aged:0}).body.blocks.find(b=>b.feature==='clothing')?.source).toBe('woven mantle');
  });
  it('prints only actually held used tools and no tattoo from aggregate scars',()=>{
    const tool={id:'t',siteId:'s',maker:'p',holder:'p',tick:100,need:'hunt' as const,material:'stone',traits:{hold:.1,edge:.8,reach:.7,bind:.1},uses:4,worn:.2};
    const w={descent:{seed:19},ticks:2000,people:[p],lifeEvents:[],works:{artifacts:[tool],places:[],seq:1,best:{}}} as unknown as NativeCivilization;
    const held=portraitState(w,p);
    expect(woodblockPair(plan,appearance,{aged:held.aged,...(held.tool?{tool:held.tool}:{})}).body.blocks.find(b=>b.feature==='held-tool')?.source).toBe('t');
    tool.holder='another';
    const unheld=portraitState(w,{...p,scars:.8});
    const b=woodblockPair(plan,appearance,{aged:unheld.aged,...(unheld.tool?{tool:unheld.tool}:{})}).body.blocks;
    expect(b.some(x=>x.feature==='held-tool'||x.feature==='tattoo'||x.feature==='scar')).toBe(false);
  });
  it('adds age incisions without altering inherited features or the saved record',()=>{
    const before=JSON.stringify(plan),young=woodblockPair(plan,appearance,{aged:0}),old=woodblockPair(plan,appearance,{aged:1});
    expect(young.face?.blocks.some(b=>b.feature==='age')).toBe(false);
    expect(old.face?.blocks.find(b=>b.feature==='age')?.cuts.length).toBe(6);
    expect(JSON.stringify(plan)).toBe(before);
    expect(woodblockPair({...plan,head:false},appearance,{aged:0}).face).toBeNull();
  });
});

describe('real cross-world ancestry remains visible',()=>{
  const load=(seed:number)=>{const w=migrateWorld<NativeCivilization>(JSON.parse(gunzipSync(readFileSync(`public/worlds/seed-${seed}.world`)).toString()));if(!w)throw new Error('Invalid saved world');const id=w.descent.radiation.sapientId;if(!id)throw new Error('Missing sapient ancestor');const plan=bodyPlanOf(w,id);if(!plan)throw new Error('Missing anatomical plan');return {w,plan};};
  it('preserves seed 35 and 26’s genuinely different cell origins, mouths and coverings',()=>{
    const a=load(35),b=load(26);
    expect(a.w.descent.origin.ancestor?.genes).toHaveLength(700);
    expect(b.w.descent.origin.ancestor?.genes).toHaveLength(30);
    expect(a.plan.phenotype?.s).not.toEqual(b.plan.phenotype?.s);
    expect(a.plan.form?.cover).toBe(a.plan.phenotype?.s.surface);expect(b.plan.form?.cover).toBe(b.plan.phenotype?.s.surface);
    expect(a.plan.form?.headWidth).not.toBe(b.plan.form?.headWidth);
    expect(a.plan.form?.sourceIds.every(id=>a.w.descent.radiation.nodes.some(n=>n.id===id))).toBe(true);
    expect(woodblockPair(a.plan,appearance,{aged:0}).face?.blocks).not.toEqual(woodblockPair(b.plan,appearance,{aged:0}).face?.blocks);
  });
});