import type { Mesh } from './territory-models';
import { organismPigment, type OrganismExpression, type OrganismInk, type Point3 } from './organism-expression';

/** The identical expressed modules used by the flat plate, meshed without a
 * species preset. Growth is existing stand/herd expression, not a new genome. */
export function meshOrganism(m: Mesh, e: OrganismExpression, scale: number, lean?: [number, number], fruit = true) {
  const p = organismPigment(e.phenotype), mul = (k: number): Point3 => p.map(x => x*k) as Point3;
  const colors: Record<OrganismInk,Point3> = { body:p,support:mul(.7),organ:mul(1.08),display:mul(.92),eye:mul(.2) };
  const q = (v:Point3):Point3 => [(v[0]+v[1]*(lean?.[0]??0)*.08)*scale,v[1]*scale,(v[2]+v[1]*(lean?.[1]??0)*.08)*scale];
  e.elements.forEach((el,i)=> {
    if(!fruit&&el.kind.startsWith('fruit:'))return;
    if(el.type==='ellipsoid') { const at=q(el.at);m.blob(at[0],at[1],at[2],el.radius[0]*scale,el.radius[1]*scale,el.radius[2]*scale,colors[el.ink],e.phenotype.s.support==='mineralised'?.03:.06,el.kind==='eye'?5:6,2,i); }
    else m.limb(q(el.a),q(el.b),el.r0*scale,el.r1*scale,colors[el.ink],5);
  });
}