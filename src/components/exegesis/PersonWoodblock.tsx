import { useId, type CSSProperties } from 'react';
import type { WoodblockPlate } from '@/lib/person-woodblock';

/** Each feature is a separate planar block, pressed wash first, key lines last. */
export function PersonWoodblock({ plate, label, className }: { plate: WoodblockPlate; label?: string; className?: string }) {
  const id=useId().replace(/:/g,'');
  const style = { '--print-pigment': `${12+plate.pigment*40}%`, '--print-tone': `${40+plate.tone*45}%`, '--block-mark': plate.paint==='white ash'?'var(--paper)':plate.paint==='red clay'?'var(--vermilion)':'var(--ink)', '--block-garment':plate.wear?.includes('woven')?'var(--indigo)':'var(--ink)' } as CSSProperties;
  return <svg width={plate.width} height={plate.height} style={style} viewBox={`0 0 ${plate.width} ${plate.height}`} role={label?'img':undefined} aria-label={label} aria-hidden={label?undefined:true} className={`person-woodblock ${className??''}`}>
    <defs><filter id={`${id}-bleed`} x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation=".35" /></filter></defs>
    {plate.blocks.map((b,i)=><g key={i} data-print-block={b.feature} transform={`translate(${b.x} ${b.y}) scale(${b.scale})`}>
      {b.cuts.map((c,j)=><g key={j}>
        {c.fill&&<path d={c.d} className={`print-${c.ink}`} stroke="none" opacity={c.opacity*.2} transform="translate(.6 -.35)" filter={`url(#${id}-bleed)`} />}
        <path d={c.d} className={`print-${c.ink}${c.fill?'':' print-incision'}`} fill={c.fill?undefined:'none'} stroke={c.line>0?(c.fill?'var(--ink)':`var(--block-${c.ink})`):undefined} strokeWidth={c.line} opacity={c.opacity} />
      </g>)}
    </g>)}
  </svg>;
}