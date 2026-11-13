import { useEffect, useRef, useState } from 'react';
import type { FirstCells, Fn } from '@/lib/first-cell';
import { sceneAt, sceneLength, type Scene } from '@/lib/first-cell-scene';

// One hue per function class (copy, build, catalyse, repair, envelope, exchange, harvest, regulate).
const HUE: Record<Fn, number> = { copy: 265, build: 300, catalyse: 25, repair: 190, envelope: 230, exchange: 60, harvest: 140, regulate: 340 };
const colour = (f: Fn) => `oklch(0.68 0.16 ${HUE[f]})`;
const blob = (x: number, y: number, r: number, seed: number) => {
  const pts = Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2, w = 1 + 0.035 * Math.sin(a * 3 + seed) + 0.02 * Math.sin(a * 5 + seed * 2); return [x + Math.cos(a) * r * w, y + Math.sin(a) * r * w] as const; });
  return `M ${pts.map(p => p.map(v => v.toFixed(1)).join(' ')).join(' L ')} Z`;
};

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
  const legend = (Object.keys(HUE) as Fn[]);
  return <svg className="first-cell-scene" viewBox={bare ? '190 90 620 480' : '0 0 1000 660'} role="img" aria-label={`${scene.heading}: the first cells, drawn from the model's gene events`} preserveAspectRatio="xMidYMid meet">
    {scene.cells.map((c, i) => <g key={c.role}>
      <path d={blob(c.x, c.y, c.r, i + 1)} className={`fc-cell fc-${c.role}`} />
      {Array.from({ length: c.inner }, (_, k) => <ellipse key={k} className="fc-inner" cx={c.x + Math.cos(k * 2.1) * c.r * 0.5} cy={c.y + Math.sin(k * 2.1) * c.r * 0.45} rx={c.r * 0.2} ry={c.r * 0.15} />)}
      {c.genes.map(g => <circle key={g.key} cx={g.x} cy={g.y} r={g.fresh ? 7 : 4.2} fill={colour(g.fn)} className={g.fresh ? 'fc-gene fresh' : 'fc-gene'} />)}
      {!bare && <text x={c.x} y={c.role === 'organelle' ? c.y - c.r - 8 : c.y + c.r + 22} fontSize={c.role === 'organelle' ? 12 : undefined} textAnchor="middle" className="fc-label">{c.role === 'host' ? (scene.heading === 'LECA' ? 'LECA · host' : 'LUCA') : c.role === 'partner' ? 'specialist partner' : 'organelle'} · {c.genes.length} genes</text>}
    </g>)}
    {!bare && <g transform="translate(24 640)" className="fc-legend">{legend.map((f, i) => <g key={f} transform={`translate(${i * 118} 0)`}><circle r="5" fill={colour(f)} /><text x="10" y="4">{f}</text></g>)}</g>}
  </svg>;
}
