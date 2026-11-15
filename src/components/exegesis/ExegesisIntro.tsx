import { useEffect, useMemo, useState } from 'react';
import { hash } from '@/lib/library';
import { geometryOf } from '@/lib/polyhedral-substrate';
import { polyPath } from '@/lib/unified-substrate';

// Latin skeletons with brush terminals, enclosure radicals and reed/column strokes.
const glyphs: Record<string,string[]> = {
 E:['M70 8H16V112H72 M16 57H60','M6 18L23 5L35 12 M9 107L26 117','M30 26H64 M30 82H61'],
 X:['M12 9L70 112 M70 9L12 112','M28 28L58 56 M28 82L57 55','M4 5L23 10 M57 111L78 117'],
 G:['M73 24Q56 2 28 14Q4 29 12 82Q23 121 67 109L68 65H45','M26 29Q49 12 63 32 M8 87L22 100','M46 83Q60 74 59 95L47 100'],
 S:['M69 22Q30 -4 14 27Q2 48 42 60Q84 75 63 101Q42 124 11 99','M61 7L73 22L60 34 M18 87L5 101','M26 48Q55 35 58 52 M26 80Q10 67 24 61'],
 I:['M40 12V108 M14 10H66 M14 110H66','M30 19V99 M50 19V99','M40 5Q17 32 33 52 M40 5Q64 31 48 51'],
};
export function ExegesisIntro({seed=23,onDone}:{seed?:number;onDone?:()=>void}) {
 const [done,setDone]=useState(false);
 useEffect(()=>{ const timer=setTimeout(()=>{setDone(true);onDone?.();},2800);return ()=>clearTimeout(timer);},[onDone]);
 const cells=useMemo(()=>geometryOf(seed,undefined,90).cells.slice(0,8),[seed]);
 if(done) return null;
 return <div className="exegesis-intro" role="status" aria-label="EXEGESIS — opening the world" data-incipit-seed={seed}>
   <svg viewBox="0 0 800 240" className="incipit-plate" role="img" aria-label="Exegesis">
    <g className="incipit-rule"><path d="M16 24H784 M16 215H784 M20 33V207 M780 33V207" />{[24,776].map(x=><path key={x} d={`M${x} 14l10 10 -10 10 -10 -10Z M${x} 205l10 10 -10 10 -10 -10Z`} />)}</g>
    {'EXEGESIS'.split('').map((letter,i)=>{const h=hash(`${seed}:incipit:${i}`),cell=cells[i],cx=400+(cell?.c.x ?? 0)*.5,cy=120+(cell?.c.y ?? 0)*.3;return <g key={i} transform={`translate(${32+i*94} 58)`}>
      <g className={`incipit-glyph incipit-pigment-${i%3}`} style={{'--collapse-x':`${cx-(32+i*94)-40}px`,'--collapse-y':`${cy-118}px`,'--collapse-turn':`${(h%160)-80}deg`,'--collapse-delay':`${(h%220)/1000}s`} as React.CSSProperties}>
       {glyphs[letter]?.map((d,k)=><path key={k} d={d} className={k===0?'incipit-main':'incipit-brush'} />)}
       <path d={`M${12+h%20} 39l25 -3 M${24+h%19} 92l29 -2`} className="incipit-scrape" />
       {cell && <path d={polyPath(cell.poly.map(p=>({x:40+(p.x-cell.c.x)*.6,y:60+(p.y-cell.c.y)*.6})))} className="incipit-cell" />}
      </g></g>;})}
   </svg>
 </div>;
}
