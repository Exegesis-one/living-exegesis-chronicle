import { useEffect, useRef, useState } from 'react';
import type { FirstCells, Fn } from '@/lib/first-cell';
import { sceneAt, sceneLength, type Scene } from '@/lib/first-cell-scene';

import { fibonacciSeeds, voronoi, polyPath } from '@/lib/unified-substrate';
const FUNCTIONS: Fn[] = ['copy','build','catalyse','repair','envelope','exchange','harvest','regulate'];
const colour = (f: Fn) => f === 'harvest' || f === 'catalyse' ? 'var(--vermilion)' : f === 'exchange' || f === 'copy' ? 'var(--indigo)' : 'var(--ink)';
const boundary = (x: number,y: number,r: number,salt: number) => fibonacciSeeds(7,r*.3,2.39996323,String(salt),.5).map((p,i)=>{const a=i/7*Math.PI*2; return {x:x+Math.cos(a)*(r+p.x*.2),y:y+Math.sin(a)*(r+p.y*.2)};});
/** The first cells, drawn from the model's own gene events (first-cell-scene.ts). Calls onDone when the last event has been shown. */
export function FirstCellScene({ cells, speed, paused, onDone, onCaption, from = 0, bare = false }: { from?: number; bare?: boolean; cells: FirstCells; speed: number; paused: boolean; onDone: () => void; onCaption?: (c: string) => void }) {
  const [scene, setScene] = useState<Scene>(() => sceneAt(cells, from)), t = useRef(from), done = useRef(false), last = useRef('');
  useEffect(() => {
    let raf = 0, prev: number | undefined;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches, end = sceneLength(cells);
    const tick = (now: number) => {
      const dt = prev === undefined ? 0 : (now - prev) / 1000; prev = now;
      if (!paused) t.current += dt * speed * (reduced ? 4 : 1);
      const s = sceneAt(cells, t.current); setScene(s);
      const label = `${s.heading === 'between' ? '' : s.heading + ' · '}${s.caption.replace(/^(LUCA|LECA): /, '')}`;
      if (label !== last.current) { last.current = label; onCaption?.(label); }
      if (t.current >= end && !done.current) { done.current = true; onDone(); return; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf);
  }, [cells, speed, paused, onDone, onCaption]);
  const legend = FUNCTIONS;
  return <svg className="first-cell-scene" viewBox={bare ? '190 90 620 480' : '0 0 1000 660'} role="img" aria-label={`${scene.heading}: the first cells, drawn from the model's gene events`} preserveAspectRatio="xMidYMid meet">
    {scene.cells.map((c, i) => <g key={c.role}>
      <path d={polyPath(boundary(c.x,c.y,c.r,i+1))} className={`fc-cell fc-${c.role}`} />
      {voronoi(c.genes.map(g=>({x:g.x,y:g.y})),boundary(c.x,c.y,c.r,i+1)).map((poly,k)=><path key={c.genes[k]?.key ?? k} d={polyPath(poly)} fill={colour(c.genes[k]?.fn ?? 'build')} fillOpacity={.2} className="fc-inner" />)}
      {!bare && <text x={c.x} y={c.role === 'organelle' ? c.y - c.r - 8 : c.y + c.r + 22} fontSize={c.role === 'organelle' ? 12 : undefined} textAnchor="middle" className="fc-label">{c.role === 'host' ? (scene.heading === 'LECA' ? 'LECA · host' : 'LUCA') : c.role === 'partner' ? 'specialist partner' : 'organelle'} · {c.genes.length} genes</text>}
    </g>)}
    {!bare && <g transform="translate(24 640)" className="fc-legend">{legend.map((f, i) => <g key={f} transform={`translate(${i * 118} 0)`}><path d="M-5 -4 L4 -5 L5 4 L-4 5Z" fill={colour(f)} /><text x="10" y="4">{f}</text></g>)}</g>}
  </svg>;
}
