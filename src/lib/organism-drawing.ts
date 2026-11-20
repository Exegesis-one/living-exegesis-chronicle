import { organismPigment, type OrganismExpression, type OrganismInk, type Point3 } from './organism-expression';
export interface OrganismCut { d: string; ink: OrganismInk; kind: string; part: string; origin: string }
export interface OrganismDrawing { id: string; cuts: OrganismCut[]; box: [number, number, number, number]; pigment: Point3; form: string; surface: string; support: string; length: number }
const f = (x: number) => x.toFixed(2);
const drawings=new WeakMap<OrganismExpression,OrganismDrawing>();
/** A side-on carved interpretation of the shared modules. Flat pigment cuts,
 * not a shaded 3D portrait; slight lateral separation keeps inherited repeats
 * legible. This projection does not change the body's biological reading. */
export function organismDrawing(e: OrganismExpression): OrganismDrawing {
  const hit=drawings.get(e);if(hit)return hit;
  const base = e.phenotype.niche === 'harvester' ? 46 : e.phenotype.niche === 'ingestor' ? 24 : 6;
  const project = (p: Point3): [number, number] => [(p[2] + p[0] * .65) * 10, base - p[1] * 10 + p[0] * 1.4];
  const points: [number, number][] = [];
  const cuts = e.elements.map(el => {
    let d: string;
    if (el.type === 'ellipsoid') {
      const [x, y] = project(el.at), rx = Math.max(.35, Math.hypot(el.radius[2], el.radius[0] * .65) * 10), ry = Math.max(.3, Math.hypot(el.radius[1], el.radius[0] * .14) * 10);
      d = `M${f(x-rx)} ${f(y)}a${f(rx)} ${f(ry)} 0 1 0 ${f(rx*2)} 0a${f(rx)} ${f(ry)} 0 1 0 ${f(-rx*2)} 0Z`;
      points.push([x-rx,y-ry],[x+rx,y+ry]);
    } else {
      const a = project(el.a), b = project(el.b), len = Math.hypot(b[0]-a[0], b[1]-a[1]) || 1, nx = -(b[1]-a[1])/len, ny = (b[0]-a[0])/len, r0 = el.r0*10, r1 = el.r1*10;
      const ps: [number,number][] = [[a[0]+nx*r0,a[1]+ny*r0],[b[0]+nx*r1,b[1]+ny*r1],[b[0]-nx*r1,b[1]-ny*r1],[a[0]-nx*r0,a[1]-ny*r0]];
      d = ps.map((p,i)=>`${i?'L':'M'}${f(p[0])} ${f(p[1])}`).join('')+'Z'; points.push(...ps);
    }
    return { d, ink: el.ink, kind: el.kind, part: el.part, origin: el.origin };
  });
  const xs = points.length?points.map(p=>p[0]):[0], ys = points.length?points.map(p=>p[1]):[0], x0 = Math.min(...xs)-4, y0 = Math.min(...ys)-4;
  const drawing:OrganismDrawing={ id:e.id,cuts,box:[x0,y0,Math.max(0,...xs)-x0+4,Math.max(base,...ys)-y0+4],pigment:organismPigment(e.phenotype),form:e.phenotype.s.form,surface:e.phenotype.s.surface,support:e.phenotype.s.support,length:e.phenotype.length };drawings.set(e,drawing);return drawing;
}