import { useId, type CSSProperties } from 'react';
import type { OrganismDrawing } from '@/lib/organism-drawing';

/** Shared pigment and cuts for inspected plates, genesis and local landscape. */
export function OrganismCuts({ drawing }: { drawing: OrganismDrawing }) {
  const style = { '--organism-pigment': `rgb(${drawing.pigment.join(' ')})` } as CSSProperties;
  return <g className="organism-print" style={style} data-lineage={drawing.id} data-form={drawing.form} data-surface={drawing.surface} data-support={drawing.support}>
    {drawing.cuts.map((c,i)=><path key={i} d={c.d} className={`organism-cut organism-${c.ink}`} data-organ={c.kind} data-part={c.part} data-origin={c.origin} />)}
  </g>;
}
export function EvolvedOrganism({ drawing, label, className, animate = false }: { drawing: OrganismDrawing; label: string; className?: string | undefined; animate?: boolean }) {
  const uid=useId().replace(/:/g,'');
  return <svg viewBox={drawing.box.join(' ')} role="img" aria-label={label} className={className} data-phenotype={drawing.id}>
    <defs><filter id={uid} x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation=".28" /></filter></defs>
    <g className={animate ? 'spec-breathe' : undefined}>
      <g opacity=".13" filter={`url(#${uid})`} transform="translate(.4 -.25)"><OrganismCuts drawing={drawing}/></g>
      <OrganismCuts drawing={drawing}/>
    </g>
  </svg>;
}