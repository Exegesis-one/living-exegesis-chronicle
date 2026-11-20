import { useId, type CSSProperties } from 'react';
import type { WoodblockPlate } from '@/lib/person-woodblock';

/** Each feature is a separate planar block, pressed wash first, key lines last. */
export function PersonWoodblock({ plate, label, className }: { plate: WoodblockPlate; label?: string; className?: string }) {
  const id=useId().replace(/:/g,'');
  const style = { '--print-hue':plate.hue, '--print-chroma':`${35+plate.saturation*45}%`, '--print-light':`${79-plate.pigment*28}%`, '--print-tone': `${40+plate.tone*45}%`, '--block-mark': plate.paint==='white ash'?'var(--paper)':plate.paint==='red clay'?'var(--vermilion)':'var(--ink)', '--block-garment':plate.wear?.includes('woven')?'var(--indigo)':'var(--illumination-gold)' } as CSSProperties;
  return <svg width={plate.width} height={plate.height} style={style} viewBox={`0 0 ${plate.width} ${plate.height}`} role={label?'img':undefined} aria-label={label} aria-hidden={label?undefined:true} className={`person-woodblock ${className??''}`}>
    <defs>
      <clipPath id={`${id}-body`}><path d={plate.blocks.find(b=>b.feature==='body')?.cuts[0]?.d} /></clipPath>
      <filter id={`${id}-bleed`} x="-8%" y="-8%" width="116%" height="116%"><feGaussianBlur stdDeviation=".7" /></filter>
      <filter id={`${id}-wash`} x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="3" seed="7" result="grain" />
        <feDisplacementMap in="SourceGraphic" in2="grain" scale="1.2" xChannelSelector="R" yChannelSelector="G" result="stamp" />
        <feColorMatrix in="grain" type="matrix" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .28 .64" result="damp" />
        <feComposite in="stamp" in2="damp" operator="in" />
      </filter>
      {(['flesh','coat','garment','tool','mark','ink','paper'] as const).map(ink=><linearGradient key={ink} id={`${id}-${ink}`} x1="0" y1="0" x2="1" y2=".7">
        <stop offset="0" stopColor={`var(--block-${ink})`} stopOpacity=".56" />
        <stop offset=".42" stopColor={`var(--block-${ink})`} stopOpacity=".95" />
        <stop offset=".66" stopColor={`var(--block-${ink})`} stopOpacity=".65" />
        <stop offset="1" stopColor={`var(--block-${ink})`} stopOpacity=".85" />
      </linearGradient>)}
    </defs>
    {plate.blocks.map((b,i)=><g key={i} data-print-block={b.feature} transform={`translate(${b.x} ${b.y}) scale(${b.scale})`}>
      {b.feature==='clothing'&&<defs><clipPath id={`${id}-cloth-${i}`}><path d={b.cuts[0]?.d} /></clipPath></defs>}
      <g clipPath={b.feature==='clothing'?`url(#${id}-cloth-${i})`:b.feature==='body-covering'||b.feature==='body-shell'?`url(#${id}-body)`:undefined}>
      {b.cuts.map((c,j)=><g key={j}>
        {c.fill&&<>
          <path d={c.d} className={`print-${c.ink}`} stroke="none" opacity={c.opacity*.38} transform="translate(1.1 -.6)" filter={`url(#${id}-bleed)`} />
          <path d={c.d} fill={`url(#${id}-${c.ink})`} opacity={c.opacity} filter={`url(#${id}-wash)`} />
        </>}
        {c.line>0&&<>
          <path d={c.d} fill="none" stroke={c.fill?'var(--ink)':`var(--block-${c.ink})`} strokeWidth={c.line+.65} opacity={c.opacity*.28} filter={`url(#${id}-bleed)`} />
          <path d={c.d} fill="none" stroke={c.fill?'var(--ink)':`var(--block-${c.ink})`} strokeWidth={c.line} opacity={c.opacity} />
        </>}
      </g>)}
      </g>
    </g>)}
  </svg>;
}