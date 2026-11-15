import type { NativeCivilization, NativePerson } from './native-civilization';
import { disposition } from './native-temperament';
import { attireOf } from './settlement-scene';
import { fibonacciSeeds, voronoi, type Pt } from './unified-substrate';

/** Read-only anatomical drawing hypothesis: inherited loci and their lived expression alter
 * proportions, not the saved organism. No occupational costume or extra organs are assigned. */
export function nativePortraitOf(w: NativeCivilization, p: NativePerson) {
  const ancestor = w.descent.radiation.nodes.find(n => n.id === p.ancestorId);
  const size = disposition(p, 'size'), reach = disposition(p, 'manipulation');
  const stature = 0.8 + size * 0.4, breadth = 18 + disposition(p, 'cohesion') * 10;
  const head = 12 + disposition(p, 'sensing') * 5;
  const parts: { name: string; system: 'support' | 'vascular' | 'exchange' | 'growth'; poly: Pt[] }[] = [];
  const add = (name: string, system: typeof parts[number]['system'], poly: Pt[]) => parts.push({ name, system, poly });
  const foot = 135 * stature, shoulder = -25 * stature;
  add('left leg', 'support', [{x:-breadth*.7,y:35},{x:-3,y:35},{x:-7,y:foot},{x:-breadth,y:foot},{x:-breadth*.9,y:foot-10}]);
  add('right leg', 'support', [{x:3,y:35},{x:breadth*.7,y:35},{x:breadth*.9,y:foot-10},{x:breadth,y:foot},{x:7,y:foot}]);
  add('left arm', 'vascular', [{x:-breadth,y:shoulder},{x:-breadth-8,y:shoulder+8},{x:-breadth-18-12*reach,y:55},{x:-breadth-8,y:60}]);
  add('right arm', 'vascular', [{x:breadth,y:shoulder},{x:breadth+9,y:shoulder+5},{x:breadth+24+18*reach,y:25},{x:breadth+20+18*reach,y:36},{x:breadth-2,y:4}]);
  add('garment', 'exchange', [{x:-breadth,y:shoulder},{x:-8,y:shoulder-8},{x:8,y:shoulder-8},{x:breadth,y:shoulder},{x:breadth+5,y:58},{x:0,y:65},{x:-breadth-5,y:58}]);
  add('head', 'growth', [{x:-head*.7,y:shoulder-10},{x:-head,y:shoulder-31},{x:-head*.5,y:shoulder-51},{x:head*.6,y:shoulder-50},{x:head,y:shoulder-28},{x:head*.55,y:shoulder-10}]);
  const tiles = parts.map(part => {
    const c = part.poly.reduce((a,b)=>({x:a.x+b.x/part.poly.length,y:a.y+b.y/part.poly.length}),{x:0,y:0});
    const seeds = fibonacciSeeds(part.name === 'garment' ? 18 : 7, 5, 2.39996323, `${w.descent.seed}:${p.id}:${part.name}`, .7).map(q=>({x:c.x+q.x,y:c.y+q.y}));
    return {...part, cells:voronoi(seeds,part.poly).filter(q=>q.length>2)};
  });
  return { parts:tiles, attire:attireOf(p), stature, breadth, head, shoulder, reach, ancestorId:ancestor?.id ?? p.ancestorId };
}