import type { PlanetaryAffordanceVector } from './planetary-affordance';
import type { Mesh } from './territory-models';
import type { Point3 } from './organism-expression';

export interface RockExpression { form: 'laminated' | 'columnar' | 'crystalline' | 'rounded' | 'fractured'; color: Point3; weathering: number; bands: number }
/** Read-time lithic illustration, not a new rock inventory. Chemical tint and
 * weathering come from IAS; deposition and exposed parent substrate decide
 * structure. Mappings are explicit uncalibrated engine hypotheses. */
export function rockExpression(pav: PlanetaryAffordanceVector, layer: string, moisture: number): RockExpression {
  const weathering = pav.dissipationRate === 'rapid-weathering' ? 1 : pav.dissipationRate === 'glass-static' ? .15 : .45;
  const chem = pav.mineralPrecipitation;
  const color: Point3 = chem === 'ferrous-alkaline' ? [156, 103, 83] : chem === 'silica-heavy' ? [164, 173, 178] : chem === 'evaporite-brine' ? [199, 194, 174] : [142, 138, 125];
  const form = layer === 'ash' ? 'columnar' : ['clay','sand','soil'].includes(layer) ? 'laminated' : layer === 'gravel' || moisture * weathering > .55 ? 'rounded' : chem === 'silica-heavy' || chem === 'evaporite-brine' ? 'crystalline' : 'fractured';
  return {form,color,weathering,bands:form === 'laminated' ? 7 : chem === 'ferrous-alkaline' ? 5 : 2};
}

/** Fine rings keep weathered faces smooth while retaining strata, fracture
 * planes and mineral axes. Different materials never share one stock blob. */
export function meshRock(m: Mesh, r: RockExpression, scale: number) {
  const sides=24,rings=14;
  const vertex=(row:number,col:number):Point3=>{
    const t=row/rings,a=col/sides*Math.PI*2;
    const rounded=Math.sin(Math.PI*t), column=r.form==='columnar', crystal=r.form==='crystalline';
    const radius=column?.7:crystal?Math.max(.04,1-Math.abs(t-.3)*1.35):Math.pow(Math.max(0,rounded),r.form==='laminated'?.35:.65);
    const fracture=r.form==='fractured'?.11*Math.sin(a*3+t*5):.025*Math.sin(a*4+t*3);
    const layers=r.form==='laminated'?.045*Math.sin(t*r.bands*Math.PI*2):0;
    return [Math.cos(a)*(radius+fracture+layers)*1.4*scale,t*(column?2.7:crystal?2.2:1.5)*scale,Math.sin(a)*(radius+fracture+layers)*1.1*scale];
  };
  const colour=(p:Point3):Point3=>{
    const t=p[1]/Math.max(.01,scale), band=.06*Math.sin(t*r.bands*3.1),k=.84+.12*t+band;
    return r.color.map(c=>c*k) as Point3;
  };
  m.centre(0,.7*scale,0);
  for(let row=0;row<rings;row++)for(let col=0;col<sides;col++) {
    const a=vertex(row,col),b=vertex(row,col+1),c=vertex(row+1,col+1),d=vertex(row+1,col);
    // Slope-derived normals preserve geological faces, unlike animal softness.
    m.triV(a,b,c,colour(a),colour(b),colour(c));m.triV(a,c,d,colour(a),colour(c),colour(d));
  }
}