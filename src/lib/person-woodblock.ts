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
  const w = (26 + 17*a.girth)*(plan.form?.headWidth??1), h = (35 + 14*a.stature)*(plan.form?.headHeight??1), jaw = w*(.4+.3*a.girth+.18*(plan.form?.jaw??1)), bridge = (6+8*a.reach)*(plan.form?.jaw??1);
  const contour = `M100,${70-h}C${100+w},${67-h} ${104+w},68 ${100+w*.82},86Q${100+jaw},${70+h} 100,${73+h}Q${100-jaw},${70+h} ${100-w*.82},86C${96-w},68 ${100-w},${67-h} 100,${70-h}Z`;
  const out = [block('face', plan.nodeId, [cut(contour,'flesh',true,1.35)])];
  // Separate eye blocks, not a stock pair: all recorded eyes are retained.
  for (let i=0; i<plan.eyes; i++) {
    const cols = Math.min(3,plan.eyes), row=Math.floor(i/cols), inRow=Math.min(cols,plan.eyes-row*cols);
    const x=100+(i%cols-(inRow-1)/2)*(w*1.22/Math.max(1,inRow-1)), y=64+row*11;
    const ew=(6+3*a.reach)/Math.max(1,cols/2), eh=2.4+2.1*(1-a.girth), slant=(a.curl-.5)*4;
    out.push(block('eye',`${plan.nodeId}/eye:${i}`,[
      cut(`M${x-ew},${y+slant}Q${x},${y-eh*2} ${x+ew},${y-slant}Q${x},${y+eh*1.6} ${x-ew},${y+slant}Z`,'paper',true,.9),
      cut(ellipse(x,y,1.2+1.1*a.tone,eh*.7),'ink',true,.2),
      cut(`M${x-ew-1},${y-4}Q${x},${y-7-a.girth*3} ${x+ew},${y-4}`,'ink',false,1.15)
    ]));
  }
  // Bridge and cheek incisions interpret cranial contour; they add no new organ.
  out.push(block('facial-contour',plan.nodeId,[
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
  if(plan.form?.cover==='shell') {
    const cuts:Cut[]=[cut(`M${100-w*.88},${70-h*.48}Q100,${70-h*.2} ${100+w*.88},${70-h*.48}M${100-w*.9},88Q100,98 ${100+w*.9},88`,'coat',false,1,.7)];
    for(let i=0;i<5;i++)cuts.push(cut(`M${100+(i-2)*w*.3},${70-h*.65}q${(i-2)*3},18 0,25`,'coat',false,.7,.6));
    out.push(block('shell-covering',plan.nodeId,cuts));
  }
  const cover=plan.form?.cover==='shell'?0:a.coat*a.length;
  if(cover>.08) {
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

/** Both compositions reuse the same carved facial elements, not a cropped 3D plate. */
export function woodblockPair(plan: BodyPlan, a: Appearance, life: PrintLife) {
  const face=faceBlocks(plan,a,life), blocks: Block[]=[], bw=(22+19*a.girth)*(.85+.15*a.hale)*(plan.form?.trunkWidth??1), grown=a.grown, hip=169+32*a.stature, shoulder=91, leg=65*(.7+.5*a.reach)*grown*(plan.form?.limbReach??1), upright=plan.limbs<=2;
  const torso=upright?`M${100-bw},${shoulder}Q100,${80-6*a.hale} ${100+bw},${shoulder}L${100+bw*.85},${hip}Q100,${hip+9} ${100-bw*.85},${hip}Z`:
    `M40,${160-bw*.45}Q${75-bw*.15},${120-bw*.45} 140,${126-bw*.4}Q${150+bw*.2},142 146,162Q105,${175+bw*.35} 51,${183+bw*.25}Q31,178 40,${160-bw*.45}Z`;
  for(let i=0;i<plan.limbs;i++) {
    const t=plan.limbs===1?0:i/(plan.limbs-1)*2-1, x=upright?100+t*bw*.65:48+i/Math.max(1,plan.limbs-1)*90, root=upright?hip:185-i/Math.max(1,plan.limbs-1)*26, end=upright?100+t*(bw+14*a.reach):x-12+(i%2)*18, bottom=upright?hip+leg:root+leg*.75;
    const d=`M${x-5},${root-3}Q${x-4},${root+leg*.4} ${end-4},${bottom}l-6,4q9,4 17,0L${end+5},${bottom-2}Q${x+8},${root+leg*.4} ${x+5},${root-3}Z`;
    const cuts=[cut(d,'flesh',true,1)];
    for(let j=1;j<plan.joints;j++)cuts.push(cut(`M${x-3+(end-x)*j/plan.joints},${root+(bottom-root)*j/plan.joints}q4,2 8,0`,'ink',false,.6,.6));
    blocks.push(block('limb',`${plan.nodeId}/limb:${i}`,cuts));
  }
  blocks.push(block('body',plan.nodeId,[cut(torso,'flesh',true,1.3)]));
  if(plan.head) blocks.push(block('neck',plan.nodeId,[cut(upright?`M90,64L89,94Q100,100 111,94L110,64Z`:'M126,108L122,132Q137,143 146,133L144,108Z','flesh',true,.9)]));
  for(let i=1;i<plan.trunk;i++) blocks.push(block('trunk-section',`${plan.nodeId}/trunk:${i}`,[cut(upright?`M${100-bw*.87},${shoulder+(hip-shoulder)*i/plan.trunk}Q100,${shoulder+(hip-shoulder)*i/plan.trunk+5} ${100+bw*.87},${shoulder+(hip-shoulder)*i/plan.trunk}`:`M${42+i/plan.trunk*94},${140-bw*.4-i*4}q-6,20 9,${32+bw*.4}`,'ink',false,.6,.65)]));
  for(let i=0;i<plan.arms;i++) {
    const sd=i%2?-1:1, tier=Math.floor(i/2), sy=upright?shoulder+7+tier*14:133+tier*9, hx=upright?100+sd*(bw+20+12*a.reach):163+sd*14, hy=upright?145+tier*16:173+tier*12, sx=upright?100+sd*(bw-3):137+sd*7;
    blocks.push(block('arm',`${plan.nodeId}/arm:${i}`,[cut(`M${sx},${sy}Q${hx+sd*4},${sy+16} ${hx},${hy}q${-sd*5},5 ${-sd*9},1Q${hx-sd*3},${sy+22} ${sx-6},${sy+5}Z`,'flesh',true,.95)]));
    const fingers: Cut[]=[];for(let j=0;j<plan.fingers;j++) fingers.push(cut(`M${hx-sd*3},${hy}q${sd*(j-1)*1.6},5 ${sd*(j-1)*2},${7+Math.sin(j/Math.max(1,plan.fingers-1)*Math.PI)*3}`,'ink',false,.65));
    blocks.push(block('fingers',`${plan.nodeId}/arm:${i}`,fingers));
  }
  if(plan.form?.cover==='shell') {const cuts:Cut[]=[];for(let i=0;i<plan.trunk+2;i++)cuts.push(cut(`M${100-bw*.8},${100+i*18}Q100,${110+i*18} ${100+bw*.8},${100+i*18}`,'coat',false,1,.8));blocks.push(block('body-shell',plan.nodeId,cuts));}
  else if(a.coat>.42) { const cuts: Cut[]=[];for(let i=0;i<10;i++)cuts.push(cut(`M${100-bw*.6+(i%4)*bw*.4},${105+Math.floor(i/4)*21}q${3*a.curl},5 0,8`,'coat',false,.7,.6));blocks.push(block('body-covering',plan.nodeId,cuts)); }
  if(a.wear) {
    const skirt=a.wear==='fibre skirt', mantle=a.wear==='woven mantle', top=skirt?155:92, hem=skirt?211:mantle?220:192;
    const d=upright?`M${100-bw},${top}Q100,${top+8} ${100+bw},${top}L${100+bw+9},${hem}Q100,${hem-5} ${100-bw-9},${hem}Z`:`M40,${158-bw*.4}Q90,${120-bw*.4} 142,${129-bw*.4}L153,${mantle?200:178}Q95,${mantle?217:194} 39,${mantle?208:187}Z`;
    const cuts=[cut(d,'garment',true,1.15,.76),cut(`M${100-bw},${top}Q100,${top+13} ${100+bw},${top}`,'ink',false,1)];
    for(let i=0;i<5;i++) { const x=100+(i-2)*bw*.32;cuts.push(cut(`M${x},${top+15}q${(i-2)*2},${(hem-top)*.4} ${(i-2)*3},${hem-top-20}`,'ink',false,.65,.65)); }
    if(a.wear.includes('fibre')||a.wear.includes('woven'))for(let i=0;i<8;i++)cuts.push(cut(`M${100-bw+3},${top+20+i*(hem-top-25)/8}l${bw*1.8},4`,'paper',false,.6,.4));
    blocks.push(block('clothing',a.wear,cuts));
  }
  if(life.care&&(life.investment??0)>.1) blocks.push(block('care',life.care,[cut(`M${100-bw*.75},172Q100,${180+10*(life.investment??0)} ${100+bw*.75},172`,'ink',false,.7,.6)]));
  if(life.organ&&(life.display??0)>.1) { const z=10*(life.display??0),x=upright?100:135,y=upright?35:94;blocks.push(block('display',life.organ,[cut(life.organ==='display crest'?`M${x-10},${y}Q${x},${y-15-z} ${x+10},${y}`:`M${x-bw*.4},${y+22}Q${x},${y+26+z} ${x+bw*.4},${y+22}`,'flesh',false,1)])); }
  for(const g of plan.grafts) {
    const sd=g.index%2?-1:1, head=g.host==='head'||g.host==='eye'||g.host==='mouth', x=head?(upright?100:135)+sd*16:100+sd*(g.host==='limb'?bw*.5:bw), y=head?(upright?48:105):g.host==='limb'?218:g.host==='arm'?115:150, z=3+8*Math.min(1,g.w);
    blocks.push(block('graft',g.id,[cut(`M${x},${y}q${sd*z*2},${-z} ${sd*z},${-z*2}q${-sd*z},${z*.2} ${-sd*z},${z*2}Z`,'flesh',true,.7)]));
  }
  for(let i=0;i<plan.ornaments;i++) {const x=100+(i-(plan.ornaments-1)/2)*7;blocks.push(block('ornament',`${plan.nodeId}/ornament:${i}`,[cut(`M${x-3},84q3,-9 6,0`,'flesh',false,.85)]));}
  for(let i=0;i<plan.stores;i++) {const x=100+(i-(plan.stores-1)/2)*8;blocks.push(block('store',`${plan.nodeId}/store:${i}`,[cut(`M${x-4},167q-2,9 4,10q6,-1 4,-10`,'flesh',false,.65,.6)]));}
  for(let i=0;i<plan.buds;i++) {const x=100+(i-(plan.buds-1)/2)*9;blocks.push(block('bud',`${plan.nodeId}/bud:${i}`,[cut(`M${x-3},179q-3,8 3,9q6,-1 3,-9`,'flesh',true,.65)]));}
  if(life.tool&&plan.arms>0) {
    const t=life.tool,x=upright?100+bw+20+12*a.reach:177,y=upright?145:173,len=12+30*t.traits.reach;
    let d=`M${x-2},${y+8}l0,${-len}q3,-3 5,0l0,${len}Z`;
    if(t.traits.hold>t.traits.edge&&t.traits.hold>t.traits.reach)d=`M${x-9},${y-6}q-6,24 4,24h12q10,0 4,-24Z`;
    else if(t.traits.edge>.3)d+=`M${x},${y-len+4}l${9+14*t.traits.edge},-6l-4,16L${x},${y-len+8}Z`;
    blocks.push(block('held-tool',t.id,[cut(d,'tool',true,.9),cut(`M${x-3},${y}l9,2`,'ink',false,1.7)]));
  }
  blocks.push(...face.map(b=>({...b,x:upright?45:80,y:upright?5:65,scale:.55})));
  const common={pigment:a.pigment,tone:a.tone,hue:plan.hue,saturation:plan.sat,...(a.paint?{paint:a.paint}:{}),...(a.wear?{wear:a.wear}:{})};
  const body: WoodblockPlate={width:200,height:Math.max(300,hip+leg+16),blocks,...common};
  const bust: WoodblockPlate|null=plan.head?{width:200,height:200,blocks:[block('shoulders',plan.nodeId,[cut(`M30,195Q32,153 76,144L84,${105+15*a.stature}H116L124,144Q168,153 170,195Z`,a.wear?'garment':'flesh',true,1.2,.52),...(a.wear?[cut('M76,144Q100,167 124,144M58,162Q74,169 77,193M142,162Q126,169 123,193','ink',false,.85,.7)]:[])]),...face],...common}:null;
  return {body,face:bust};
}