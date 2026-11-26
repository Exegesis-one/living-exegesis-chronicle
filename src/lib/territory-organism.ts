import type { Mesh } from './territory-models';
import { organismPigment, type OrganismExpression, type OrganismInk, type Point3 } from './organism-expression';

/** The identical expressed modules used by the flat plate, meshed without a
 * species preset. Growth is existing stand/herd expression, not a new genome. */
export function meshOrganism(m: Mesh, e: OrganismExpression, scale: number, lean?: [number, number], fruit = true) {
  const p = organismPigment(e.phenotype), mul = (k: number): Point3 => p.map(x => x*k) as Point3;
  const colors: Record<OrganismInk,Point3> = { body:p,support:mul(.7),organ:mul(1.08),display:mul(.92),eye:mul(.2) };
  const q = (v:Point3):Point3 => [(v[0]+v[1]*(lean?.[0]??0)*.08)*scale,v[1]*scale,(v[2]+v[1]*(lean?.[1]??0)*.08)*scale];
  // Several ancestral grafts can express exactly coincident surfaces. Their
  // records remain distinct; drawing the same solid hundreds of times adds
  // neither anatomy nor detail and can exhaust a phone's memory.
  const surfaces=new Set<string>(),R=4,C=2; // leaf grid: graded colour keeps it smooth at terrain scale
  e.elements.forEach((el,i)=> {
    if(!fruit&&el.kind.startsWith('fruit:'))return;
    const key=JSON.stringify(el.type==='ellipsoid'?[el.type,el.ink,el.kind,el.at,el.radius]:[el.type,el.ink,el.kind,el.a,el.b,el.r0,el.r1]);
    if(surfaces.has(key))return;surfaces.add(key);
    if(el.type==='ellipsoid') {
      if(el.kind==='leaf' && ['sheets','lobes'].includes(e.phenotype.s.organ)) {
        // A retained leaf's surface: tapered lamina, curled margins and midrib,
        // not a new leaf count or a stock canopy. 12x6 gives more contour detail
        // with fewer triangles than the old tiny ellipsoid.
        const leaf=(row:number,col:number):Point3=>{
          const t=row/R,u=col/C*2-1,outline=Math.sin(Math.PI*t);
          const lobes=e.phenotype.s.organ==='lobes'?1+.12*Math.sin(t*Math.PI*6):1;
          return q([el.at[0]+u*el.radius[0]*outline*lobes,el.at[1]+el.radius[1]*(1-u*u)+Math.abs(u)*Math.sin(t*Math.PI)*.08,el.at[2]+(t*2-1)*el.radius[2]]);
        };
        const tint=(row:number,col:number):Point3=>{const u=Math.abs(col/C*2-1),t=row/R;return mul(.84+.28*t-.1*u+.035*Math.cos(t*24+u*9));};
        m.centre(...q(el.at));
        for(let row=0;row<R;row++)for(let col=0;col<C;col++){
          const a=leaf(row,col),b=leaf(row,col+1),c=leaf(row+1,col+1),d=leaf(row+1,col);
          m.triV(a,b,c,tint(row,col),tint(row,col+1),tint(row+1,col+1));m.triV(a,c,d,tint(row,col),tint(row+1,col+1),tint(row+1,col));
          m.triV(c,b,a,tint(row+1,col+1),tint(row,col+1),tint(row,col));m.triV(d,c,a,tint(row+1,col),tint(row+1,col+1),tint(row,col));
        }
        m.limb(leaf(0,1),leaf(R,1),.012*scale,.004*scale,colors.support,5);
      } else {const at=q(el.at);m.blob(at[0],at[1],at[2],el.radius[0]*scale,el.radius[1]*scale,el.radius[2]*scale,colors[el.ink],e.phenotype.s.support==='mineralised'?.03:.06,el.kind==='eye'?5:6,2,i);}
    } else {
      // Flexible stalks/threads bend continuously; mineral support stays straight.
      const bend=el.kind==='graft'?0:e.phenotype.s.support==='soft'?.1:e.phenotype.s.support==='fibrous'?.045:0;
      if(!bend){m.limb(q(el.a),q(el.b),el.r0*scale,el.r1*scale,colors[el.ink],5);return;}
      const mid:Point3=[(el.a[0]+el.b[0])/2+bend*Math.sin(i*2.4),(el.a[1]+el.b[1])/2,(el.a[2]+el.b[2])/2+bend*Math.cos(i*2.4)];
      m.limb(q(el.a),q(mid),el.r0*scale,(el.r0+el.r1)*.5*scale,colors[el.ink],5);
      m.limb(q(mid),q(el.b),(el.r0+el.r1)*.5*scale,el.r1*scale,colors[el.ink],5);
    }
  });
}