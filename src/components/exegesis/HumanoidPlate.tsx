import { useId, useMemo } from 'react';
import type { NativeCivilization, NativePerson } from '@/lib/native-civilization';
import { nativePortraitOf } from '@/lib/native-portrait';
import { motifsOf, traditionOf } from '@/lib/cellular-patterns';
import { polyPath } from '@/lib/unified-substrate';

export function HumanoidPlate({ world, person }: { world: NativeCivilization; person: NativePerson }) {
  const id = `portrait${useId().replace(/:/g,'')}`;
  const plate = useMemo(()=>nativePortraitOf(world,person),[world,person]);
  const motifs = motifsOf(world.descent.seed), tradition = traditionOf(world.descent.seed);
  const hx = plate.breadth + 22 + 18 * plate.reach;
  return <svg className="humanoid-plate" viewBox="-110 -110 220 310" role="img" aria-label={`Portrait of ${person.name}`} data-person={person.id} data-tradition={tradition.tradition}>
    <title>{person.name} · {tradition.tradition}. {plate.attire.why.join('; ')} {plate.reproduction?.why}</title>
    <desc>{plate.reproduction ? `${plate.reproduction.organ}; ${plate.reproduction.care}. ${plate.reproduction.why}` : 'Reproductive anatomy unrecorded.'}</desc>
    <defs>{Object.values(motifs).map(m=><pattern key={m.system} id={`${id}-${m.system}`} width={m.size*1.6} height={m.size*1.6} patternUnits="userSpaceOnUse" viewBox={`0 0 ${m.base ?? m.size} ${m.base ?? m.size}`}>
      {m.strokes.map((s,i)=><path key={i} d={s.d} fill={s.fill?`var(--${s.ink})`:'none'} stroke={`var(--${s.ink})`} strokeWidth={s.w??.4}/>)}</pattern>)}</defs>
    <path d="M-87 174 L82 174 M-87 178 L20 178" className="portrait-contour"/>
    {plate.parts.map(part=><g key={part.name} data-part={part.name}>
      <path d={polyPath(part.poly)} className={part.name==='garment'?`portrait-garment portrait-${plate.attire.garment}`:'portrait-flesh'}/>
      {part.cells.map((c,i)=><path key={i} d={polyPath(c)} className="portrait-cell"/>) }
      <path d={polyPath(part.poly)} fill={`url(#${id}-${part.system})`} opacity={part.name==='garment'?.65:.22}/>
      <path d={polyPath(part.poly)} className="portrait-contour"/>
    </g>)}
    <path d={`M-9 ${plate.shoulder-31} l5 -1 M5 ${plate.shoulder-32} l5 1 M0 ${plate.shoulder-30} l-2 8 5 0 M-5 ${plate.shoulder-17} l9 0`} className="portrait-contour"/>
    {plate.attire.scarred&&<path d={`M-10 ${plate.shoulder-24} l9 7`} className="portrait-scar"/>}
    {plate.attire.carried==='probe'&&<path d={`M${hx} -18 L${hx} 158 l-8 12 16 0 -8 -12 M${hx-8} -18 h16`} className="portrait-tool"/>}
    {plate.attire.carried==='edge'&&<path d={`M${hx-5} 29 l25 -13 -6 22 -19 -9Z`} className="portrait-tool"/>}
    {plate.attire.carried==='container'&&<path d="M-40 27 l-12 6 1 26 17 3 5 -25Z M-47 28 l6 -12 7 13" className="portrait-tool"/>}
  </svg>;
}