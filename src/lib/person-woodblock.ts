import type { Appearance } from './native-appearance';
import type { BodyPlan } from './native-bodyplan';
import type { Artifact } from './native-works';

/** Graphic conventions, not new biology: a relief printer simplifies the existing
 * anatomy into planar cuts. There is no camera, mesh, random face or invented artist.
 * Every proportion uses the same personal inherited loci as the body's appearance. */
export type PrintInk = 'flesh' | 'coat' | 'garment' | 'tool' | 'mark' | 'ink' | 'paper';
export interface Cut { d: string; ink: PrintInk; opacity: number; line: number; fill: boolean }
export interface Block { feature: string; source: string; x: number; y: number; scale: number; cuts: Cut[] }
export interface WoodblockPlate { width: number; height: number; blocks: Block[]; pigment: number; tone: number; hue: number; saturation: number; paint?: string; wear?: string }
export interface PrintLife { aged: number; tool?: Artifact; organ?: string; care?: string; display?: number; investment?: number }
const ellipse = (x: number, y: number, rx: number, ry: number) => `M${x-rx},${y}a${rx},${ry} 0 1,0 ${rx*2},0a${rx},${ry} 0 1,0 ${-rx*2},0`;
const cut = (d: string, ink: PrintInk = 'ink', fill = false, line = .8, opacity = 1): Cut => ({ d, ink, fill, line, opacity });
const block = (feature: string, source: string, cuts: Cut[], x = 0, y = 0, scale = 1): Block => ({ feature, source, cuts, x, y, scale });

function faceBlocks(plan: BodyPlan, a: Appearance, life: PrintLife): Block[] {
  if (!plan.head) return [];
  const ph=plan.phenotype, form=ph?.s.form, surface=ph?.s.surface, hard=ph?.s.support==='mineralised';
  const stretch=form==='burrowing'?1.4:form==='swimming'?1.25:form==='flying'?.8:1;
  const w = (26 + 17*a.girth)*stretch*(plan.form?.headWidth??1), h = (35 + 14*a.stature)*(plan.form?.headHeight??1), jaw = w*(.4+.3*a.girth+.18*(plan.form?.jaw??1)), bridge = (6+8*a.reach)*(plan.form?.jaw??1);
  const oval = `M100,${70-h}C${100+w},${67-h} ${104+w},68 ${100+w*.82},86Q${100+jaw},${70+h} 100,${73+h}Q${100-jaw},${70+h} ${100-w*.82},86C${96-w},68 ${100-w},${67-h} 100,${70-h}Z`;
  // Mineral support keeps angular plates; soft envelopes retain a continuous cut.
  const contour=hard?`M${100-w*.6},${70-h}L${100+w*.6},${70-h}L${100+w},${70-h*.25}L${100+w*.75},${70+h*.7}L100,${70+h}L${100-w*.75},${70+h*.7}L${100-w},${70-h*.25}Z`:ph?.s.support==='fibrous'?`M100,${70-h}Q${100+w*.7},${70-h} ${100+w},70L${100+w*.6},${70+h*.65}Q100,${70+h*1.05} ${100-w*.6},${70+h*.65}L${100-w},70Q${100-w*.7},${70-h} 100,${70-h}Z`:oval;
  const out = [block('face', plan.nodeId, [cut(contour,'flesh',true,1.35)])];
  // Separate eye blocks, not a stock pair: all recorded eyes are retained.
  for (let i=0; i<plan.eyes; i++) {
    const cols = Math.min(3,plan.eyes), row=Math.floor(i/cols), inRow=Math.min(cols,plan.eyes-row*cols);
    const spacing=ph?.s.head==='tight'?.7:ph?.s.head==='loose'?1.35:1;
    const x=100+(i%cols-(inRow-1)/2)*(w*1.22*spacing/Math.max(1,inRow-1)), y=64+row*11;
    const ew=(6+3*a.reach)/Math.max(1,cols/2), eh=2.4+2.1*(1-a.girth), slant=(a.curl-.5)*4;
    if(ph) {
      // Apertures are planar sensory patches; no universal human eyelid or brow.
      const sensoryScale=.7+.6*plan.sensing,er=ew*sensoryScale,depth=eh*(plan.darkSight?2.1:surface==='smooth'?1.8:1.2);
      const aperture=hard?`M${x-er},${y}l${er},${-depth}l${er},${depth}l${-er},${depth}Z`:ellipse(x,y,er,depth);
      out.push(block('eye',`${plan.nodeId}/eye:${i}`,[cut(aperture,'paper',true,.85),cut(ellipse(x,y,er*(plan.darkSight?.7:.22+.2*a.tone),depth*.65),'ink',true,.3)]));
      continue;
    }
    out.push(block('eye',`${plan.nodeId}/eye:${i}`,[
      cut(`M${x-ew},${y+slant}Q${x},${y-eh*2} ${x+ew},${y-slant}Q${x},${y+eh*1.6} ${x-ew},${y+slant}Z`,'paper',true,.9),
      cut(ellipse(x,y,1.2+1.1*a.tone,eh*.7),'ink',true,.2),
      cut(`M${x-ew-1},${y-4}Q${x},${y-7-a.girth*3} ${x+ew},${y-4}`,'ink',false,1.15)
    ]));
  }
  // Bridge and cheek incisions interpret cranial contour; they add no new organ.
  if(ph) {
    // Structural folds/plate seams interpret the evolved support, not a human nose.
    const cuts:Cut[]=hard?[cut(`M${100-w*.6},${70-h}L${100-w*.22},77L${100-w*.6},${70+h*.65}M${100+w*.6},${70-h}L${100+w*.22},77L${100+w*.6},${70+h*.65}`,'coat',false,.85,.7)]:[cut(`M${100-w*.72},${70-h*.35}Q${100-w*(ph.s.support==='fibrous'?.35:.9)},80 ${100-w*.42},${70+h*.65}M${100+w*.72},${70-h*.35}Q${100+w*(ph.s.support==='fibrous'?.35:.9)},80 ${100+w*.42},${70+h*.65}`,'flesh',false,.7,.6)];
    out.push(block('facial-contour',ph.id,cuts));
    // Only actually retained anterior grafts get sensory protrusions; no ears or
    // antennae are assumed. Full-body and detail reuse these identical cuts.
    for(const g of plan.grafts.filter(g=>g.host==='eye'||g.host==='head'||g.host==='mouth')) {
      const side=g.index%2?1:-1,x=100+side*w*.8,y=g.host==='mouth'?98:g.host==='eye'?64:70-h*.6,size=3+8*Math.min(1,g.w);
      out.push(block('sensory-graft',g.id,[cut(`M${x},${y}Q${x+side*size*1.5},${y-size} ${x+side*size},${y-size*2}Q${x+side*size*.4},${y-size} ${x},${y+3}Z`,'flesh',true,.7)]));
    }
  } else out.push(block('facial-contour',plan.nodeId,[
    cut(`M${100-bridge*.35},74q${-2-a.girth*3},10 0,15m${bridge*.7},-15q${2+a.girth*3},10 0,15`, 'ink',false,.65,.75),
    cut(`M${100-w*.72},86q4,7 ${w*.26},8M${100+w*.72},86q-4,7 ${-w*.26},8`,'ink',false,.55,.6)
  ]));
  if(plan.mouth!=='none') {
    const mw=8+8*a.girth, my=98+4*a.stature;
    let d=`M${100-mw},${my}Q100,${my+4-5*a.reach} ${100+mw},${my}M${102-mw},${my+3}Q100,${my+6} ${98+mw},${my+3}`;
    if(plan.mouth==='beak') d=`M${100-mw},${my-5}L100,${my+12+8*a.reach}L${100+mw},${my-5}Q100,${my-9} ${100-mw},${my-5}Z`;
    if(plan.mouth==='proboscis') d=`M96,${my-4}Q${112+bridge},${my+7} 101,${my+24}Q${106+bridge},${my+7} 104,${my-4}`;
    if(plan.mouth==='mandible') d=`M${100-mw},${my-3}Q${90-mw},${my+15} 99,${my+10}M${100+mw},${my-3}Q${110+mw},${my+15} 101,${my+10}`;
    if(plan.mouth==='filter') d=Array.from({length:7},(_,i)=>`M${100-mw+i*mw/3},${my-2}v7`).join('');
    out.push(block('mouth',`${plan.nodeId}/mouth`,[cut(d,plan.mouth==='beak'?'tool':'ink',plan.mouth==='beak',.95)]));
    if(plan.mouth==='teeth') out.push(block('teeth',`${plan.nodeId}/mouth`,[cut(`M${100-mw*.65},${my}v5l3,-1v-4M${100+mw*.65},${my}v5l-3,-1v-4`,'paper',true,.6)]));
  }
  if(plan.form?.cover==='shell'||surface==='crusted') {
    const cuts:Cut[]=[cut(`M${100-w*.88},${70-h*.48}Q100,${70-h*.2} ${100+w*.88},${70-h*.48}M${100-w*.9},88Q100,98 ${100+w*.9},88`,'coat',false,1,.7)];
    for(let i=0;i<5;i++)cuts.push(cut(`M${100+(i-2)*w*.3},${70-h*.65}q${(i-2)*3},18 0,25`,'coat',false,.7,.6));
    out.push(block('shell-covering',plan.nodeId,cuts));
  }
  if(ph&&(surface==='scaled'||surface==='ridged'||surface==='furred')) {
    const cuts:Cut[]=[];
    // Distributed integument follows cranial proportions, never a helmet/fringe.
    for(let j=0;j<11;j++)for(let i=0;i<9;i++) {
      const nx=(i-4)/5,ny=(j-5)/6;if(nx*nx+ny*ny>.72)continue;
      const x=100+nx*w,y=70+ny*h;
      // Keep visual apertures and feeding organs unobscured.
      if(Math.abs(y-64)<7||y>94&&Math.abs(nx)<.5)continue;
      const size=2+3*a.length;
      const d=surface==='scaled'?`M${x-3},${y}q3,5 6,0`:surface==='ridged'?`M${x},${y}q${nx*3},4 ${nx*2},7`:`M${x},${y}q${(a.curl-.5)*size*2},${size} ${nx*size},${size*1.5}`;
      cuts.push(cut(d,'coat',false,.65,.55));
    }
    out.push(block('inherited-surface',ph.id,cuts));
  }
  const cover=(ph?surface==='furred':plan.form?.cover!=='shell')?a.coat*a.length:0;
  if(!ph&&cover>.08) {
    const fringe=6+cover*13, hair=`M${100-w},68Q${89-w},${65-h-fringe} 100,${67-h-fringe}Q${111+w},${65-h-fringe} ${100+w},68L${100+w*.8},${48+cover*28}Q100,${37+cover*18} ${100-w*.8},${48+cover*28}Z`;
    const cuts=[cut(hair,'coat',true,1.15,.8-life.aged*.28)];
    for(let i=0;i<14;i++) { const x=100-w*.85+i*w*1.7/13, y=67-h-fringe+Math.abs(i-6.5)*1.6; cuts.push(cut(`M${x},${y}q${(a.curl-.5)*12},${fringe*.5} ${(a.curl-.5)*7},${fringe+8}`,'paper',false,.65,.55+life.aged*.35)); }
    out.push(block('hair',plan.nodeId,cuts));
    // Short, curved gouges on inherited covering; smooth skin receives none.
    if(a.coat>.42) { const cuts: Cut[]=[]; for(const sd of [-1,1]) for(let j=0;j<8;j++) { const x=100+sd*(w*.72-j%2*3),y=71+j*3; cuts.push(cut(`M${x},${y}q${sd*2},3 ${sd*(2+3*a.curl)},4`,'coat',false,.65,.65)); } out.push(block('covering',plan.nodeId,cuts)); }
  }
  if(life.aged>.08) {
    const cuts: Cut[]=[];
    for(let i=0;i<Math.ceil(life.aged*4);i++) cuts.push(cut(`M${100-w*.5},${46+i*3}Q100,${43+i*3} ${100+w*.5},${46+i*3}`,'ink',false,.45,.35+life.aged*.35));
    for(const sd of [-1,1]) cuts.push(cut(`M${100+sd*w*.55},89q${sd*3},7 ${sd*2},13M${100+sd*w*.6},96l${sd*4},4`,'ink',false,.55,.7));
    out.push(block('age','senescence',cuts));
  }
  if(a.paint) out.push(block('paint',a.paint,[cut(`M${100-w*.8},83Q100,89 ${100+w*.8},83L${100+w*.75},87Q100,94 ${100-w*.75},87Z`,'mark',true,0,.32)]));
  return out;
}

/** A continuous spine cut, not a humanoid/quadruped template. Orientation,
 * envelope stiffness, taper and segment swelling interpret the evolved states.
 * This is a printer's layout convention, not additional physical anatomy. */
export function woodblockPair(plan: BodyPlan, a: Appearance, life: PrintLife) {
  const face=faceBlocks(plan,a,life), blocks:Block[]=[], ph=plan.phenotype;
  const form=ph?.s.form, surface=ph?.s.surface ?? plan.form?.cover;
  const upright=form?form==='walking'||form==='upright':plan.limbs<=2;
  const bw=(18+17*a.girth)*(plan.form?.trunkWidth??1)*(.85+.15*a.hale);
  const span=95+Math.min(45,Math.log2(1+(ph?.length??.2))*24)+18*a.stature;
  const lean=form==='burrowing'?-.3:form==='flying'?.35:form==='swimming'?-.12:.18;
  const point=(t:number):[number,number]=>upright?[100+Math.sin(t*Math.PI)*8*(1-a.hale),205-span*t]:[35+130*t,166-span*lean*t+Math.sin(t*Math.PI)*12*(1-a.hale)];
  const normal:[number,number]=upright?[1,0]:[lean,-1];
  const at=(t:number,side:number,dist:number):[number,number]=>{const q=point(t);return [q[0]+normal[0]*side*dist,q[1]+normal[1]*side*dist];};
  const section=(t:number)=>bw*(.58+.42*Math.sin(Math.PI*(.12+.75*t)))*(1+(ph?.s.support==='mineralised'?.1:.025)*Math.cos(t*Math.PI*2*plan.trunk));
  // Faceted like the world's blocky figures: few straight planes snapped to a
  // coarse carving grid, while ink cuts keep the woodblock hand.
  const snap=(p:[number,number]):[number,number]=>[Math.round(p[0]/3)*3,Math.round(p[1]/3)*3];
  const edge=(side:number)=>Array.from({length:7},(_,i)=>{const t=i/6;return snap(at(t,side,section(t)));});
  const outline=[...edge(1),...edge(-1).reverse()];
  const torso=outline.map((p,i)=>`${i?'L':'M'}${p[0]},${p[1]}`).join('')+'Z';
  const leg=42*(.7+.6*a.reach)*a.grown*(plan.form?.limbReach??1);
  for(let i=0;i<plan.limbs;i++) {
    const side=i%2?1:-1, t=upright?.03:.12+.68*Math.floor(i/2)/Math.max(1,Math.ceil(plan.limbs/2)-1), root=at(t,side,section(t)*.7);
    const x=root[0],y=root[1],endX=x+side*(14+leg*.35),endY=upright?y+leg:y+leg*.65+side*5;
    const cuts=[cut(`M${x-5},${y}L${x+side*leg*.3-5},${y+leg*.45}L${endX-5},${endY}L${endX+5},${endY+4}L${x+side*leg*.3+5},${y+leg*.45}L${x+5},${y}Z`,'flesh',true,1)];
    for(let j=1;j<plan.joints;j++)cuts.push(cut(`M${x+(endX-x)*j/plan.joints-3},${y+(endY-y)*j/plan.joints}q4,2 7,0`,'ink',false,.6,.6));
    blocks.push(block('limb',`${plan.nodeId}/limb:${i}`,cuts));
  }
  blocks.push(block('body',plan.nodeId,[cut(torso,'flesh',true,1.3)]));
  for(let i=1;i<plan.trunk;i++) {const t=i/plan.trunk,q=at(t,-1,section(t)),r=at(t,1,section(t));blocks.push(block('trunk-section',`${plan.nodeId}/trunk:${i}`,[cut(`M${q[0]},${q[1]}Q${point(t)[0]+4},${point(t)[1]+4} ${r[0]},${r[1]}`,'ink',false,.65,.55)]));}
  let hand:[number,number]|undefined;
  for(let i=0;i<plan.arms;i++) {
    const side=i%2?-1:1,t=.86-.12*Math.floor(i/2),root=at(t,side,section(t)*.75),x=root[0]+side*(22+15*a.reach),y=root[1]+27;
    if(i===0)hand=[x,y];
    blocks.push(block('arm',`${plan.nodeId}/arm:${i}`,[cut(`M${root[0]},${root[1]}L${x+side*5},${root[1]+9}L${x},${y}L${x-side*8},${y+3}L${x-side*6},${root[1]+15}L${root[0]-5},${root[1]+5}Z`,'flesh',true,.95)]));
    const fingers:Cut[]=[];for(let j=0;j<plan.fingers;j++)fingers.push(cut(`M${x-side*3},${y}q${side*(j-1)*1.6},5 ${side*(j-1)*2},${7+Math.sin(j/Math.max(1,plan.fingers-1)*Math.PI)*3}`,'ink',false,.65));
    blocks.push(block('fingers',`${plan.nodeId}/arm:${i}`,fingers));
  }
  const coat:Cut[]=[];
  if(surface==='shell'||surface==='crusted'||surface==='scaled'||surface==='ridged'||surface==='furred') {
    for(let j=0;j<14;j++)for(let i=0;i<5;i++) {const t=.08+j*.06,q=at(t,(i-2)/2,section(t)*.75);
      const d=surface==='furred'?`M${q[0]},${q[1]}q${3*a.curl},4 0,7`:surface==='scaled'?`M${q[0]-4},${q[1]}q4,6 8,0`:surface==='ridged'?`M${q[0]},${q[1]}l${normal[0]*5},${normal[1]*5}`:`M${q[0]-4},${q[1]-3}l8,0l2,5l-7,3Z`;
      coat.push(cut(d,'coat',false,.65,.55));
    }
    blocks.push(block(surface==='shell'||surface==='crusted'?'body-shell':'body-covering',plan.nodeId,coat));
  } else if(!ph&&a.coat>.42) blocks.push(block('body-covering',plan.nodeId,[cut('M85,120q3,8 0,12M110,150q3,8 0,12','coat',false,.7,.6)]));
  if(a.wear) {
    // A recorded garment drapes across this spine rather than assuming shoulders.
    const from=a.wear==='fibre skirt'?.1:0,to=a.wear==='fibre skirt'?.5:.88;
    const left=Array.from({length:9},(_,i)=>at(from+(to-from)*i/8,-1,section(from+(to-from)*i/8)+6));
    const right=Array.from({length:9},(_,i)=>at(from+(to-from)*i/8,1,section(from+(to-from)*i/8)+6)).reverse();
    const d=[...left,...right].map((q,i)=>`${i?'L':'M'}${q[0]},${q[1]}`).join('')+'Z',cuts=[cut(d,'garment',true,1.15,.76)];
    for(let i=0;i<5;i++){const q=at(from,-1+i*.5,section(from)*.9),r=at(to,-1+i*.5,section(to)*.9);cuts.push(cut(`M${q[0]},${q[1]}Q${(q[0]+r[0])/2+3},${(q[1]+r[1])/2} ${r[0]},${r[1]}`,'ink',false,.65,.65));}
    blocks.push(block('clothing',a.wear,cuts));
  }
  for(const g of plan.grafts) {const q=at(g.host==='head'||g.host==='eye'||g.host==='mouth'?.95:.2+(g.index%5)*.12,g.index%2?1:-1,bw*.85),z=3+8*Math.min(1,g.w);blocks.push(block('graft',g.id,[cut(`M${q[0]},${q[1]}q${z*2},${-z} ${z},${-z*2}q${-z},${z*.2} ${-z},${z*2}Z`,'flesh',true,.7)]));}
  for(const [feature,count,t] of [['ornament',plan.ornaments,.95],['store',plan.stores,.35],['bud',plan.buds,.2]] as const)for(let i=0;i<count;i++){const q=at(t,(i-(count-1)/2)/Math.max(1,count/2),bw*.7);blocks.push(block(feature,`${plan.nodeId}/${feature}:${i}`,[cut(ellipse(q[0],q[1],3,5),'flesh',false,.75)]));}
  const front=point(1),fx=ph?front[0]-55:upright?45:80,fy=ph?front[1]-43:upright?5:65;
  if(plan.head)blocks.push(block('neck',plan.nodeId,[cut(`M${front[0]-7},${front[1]}L${fx+48},${fy+44}L${fx+62},${fy+44}L${front[0]+7},${front[1]}Z`,'flesh',true,.9)]));
  if(life.tool&&hand){const t=life.tool,x=hand[0],y=hand[1],len=12+30*t.traits.reach;let d=`M${x-2},${y+8}l0,${-len}q3,-3 5,0l0,${len}Z`;if(t.traits.hold>t.traits.edge&&t.traits.hold>t.traits.reach)d=`M${x-9},${y-6}q-6,24 4,24h12q10,0 4,-24Z`;else if(t.traits.edge>.3)d+=`M${x},${y-len+4}l${9+14*t.traits.edge},-6l-4,16L${x},${y-len+8}Z`;blocks.push(block('held-tool',t.id,[cut(d,'tool',true,.9)]));}
  blocks.push(...face.map(b=>({...b,x:fx,y:fy,scale:.55})));
  // Existing reproductive structures remain separate from the evolved display.
  if(life.organ&&(life.display??0)>.1&&plan.ornaments>0)blocks.push(block('display',life.organ,[cut(`M${front[0]-8},${front[1]}q8,${-8-12*(life.display??0)} 16,0`,'flesh',false,1)]));
  if(life.care&&(life.investment??0)>.1&&plan.stores>0){const q=point(.4);blocks.push(block('care',life.care,[cut(`M${q[0]-bw*.6},${q[1]}q${bw*.6},${8*(life.investment??0)} ${bw*1.2},0`,'ink',false,.7,.6)]));}
  const display=ph?.s.display;
  if(display&&display!=='none') {const cuts:Cut[]=[];for(let i=0;i<Math.max(1,plan.ornaments);i++){const x=100+(i-(Math.max(1,plan.ornaments)-1)/2)*9,y=28;cuts.push(cut(display==='knobs'||display==='clusters'?ellipse(x,y,4,5):`M${x-3},${y+5}Q${x},${y-12} ${x+3},${y+5}`,'coat',true,.7));}const b=block('inherited-display',plan.nodeId,cuts);face.push(b);blocks.push({...b,x:fx,y:fy,scale:.55});}
  const common={pigment:a.pigment,tone:a.tone,hue:plan.hue,saturation:plan.sat,...(a.paint?{paint:a.paint}:{}),...(a.wear?{wear:a.wear}:{})};
  const body:WoodblockPlate={width:220,height:300,blocks,...common};
  // Anterior detail uses the same cuts, not an invented humanoid bust.
  const base=ph?`M45,195Q38,${160-bw} 65,145L135,145Q162,${160-bw} 155,195Z`:`M30,195Q32,153 76,144L84,${105+15*a.stature}H116L124,144Q168,153 170,195Z`;
  const bust:WoodblockPlate|null=plan.head?{width:200,height:200,blocks:[...(!ph?[block('shoulders',plan.nodeId,[cut(base,a.wear?'garment':'flesh',true,1.2,.52)])]:[]),...face],...common}:null;
  return {body,face:bust};
}
