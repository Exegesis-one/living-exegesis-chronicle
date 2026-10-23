import type { Terrain } from '@/lib/naming';

/** Procedural four-ink woodblock glyph for a geographical feature, drawn around (x, y) at scale s. */
export function Landmark({ terrain = 'plain', x, y, s = 1, seed = 0 }: { terrain?: Terrain | undefined; x: number; y: number; s?: number; seed?: number }) {
  const j = (k: number) => ((seed >> k) % 5) / 10;
  const g = (d: React.ReactNode) => <g transform={`translate(${x} ${y}) scale(${s})`}>{d}</g>;
  switch (terrain) {
    case 'mountain': return g(<><path d="M-6 3 L-2 -5 L1 0 L3 -3 L7 3 Z" className="fill-ink" /><path d="M-2 -5 L-1 -3 L-3 -2 Z M3 -3 L4 -1.5 L2.5 -1 Z" className="fill-paper" /></>);
    case 'forest': return g(<>{[-4, 0, 4].map((dx, i) => <path key={i} d={`M${dx - 2} 3 L${dx} ${-4 - j(i)} L${dx + 2} 3 Z`} className="fill-ink" />)}<rect x={-0.3} y={3} width={0.6} height={1} className="fill-ink" /></>);
    case 'coast': return g(<><path d="M-7 0 Q-3 -3 0 0 T7 0 L7 3 L-7 3 Z" className="fill-indigo" /><path d="M-6 1.5 Q-4.5 0.5 -3 1.5 M1 1.5 Q2.5 0.5 4 1.5" className="stroke-paper" fill="none" strokeWidth={0.4} /><path d="M-7 0 Q-3 -3 0 0" className="stroke-ink" fill="none" strokeWidth={0.6} /></>);
    case 'lake': return g(<><ellipse rx={6} ry={3} className="fill-indigo" /><path d="M-3 0 H3 M-1.5 1.2 H1.5" className="stroke-paper" strokeWidth={0.35} /></>);
    case 'marsh': return g(<>{[-4, -1, 2, 5].map((dx, i) => <path key={i} d={`M${dx} 2 V${-1 - j(i) * 3} M${dx} 2 L${dx - 1} 0 M${dx} 2 L${dx + 1} 0`} className="stroke-ink" strokeWidth={0.4} />)}<path d="M-6 2.5 H6" className="stroke-indigo" strokeWidth={0.6} /></>);
    case 'river': return g(<path d="M-7 -3 Q-2 -3 -1 0 T7 3" className="stroke-indigo" fill="none" strokeWidth={1.4} />);
    case 'cave': return g(<><path d="M-6 3 Q-6 -5 0 -5 Q6 -5 6 3 Z" className="fill-ink" /><path d="M-2.5 3 Q-2.5 -1.5 0 -1.5 Q2.5 -1.5 2.5 3 Z" className="fill-vermilion" /></>);
    case 'island': return g(<><ellipse rx={6.5} ry={2.5} cy={1.5} className="fill-indigo" /><path d="M-3 1.5 L0 -3 L3 1.5 Z" className="fill-ink" /></>);
    case 'ruin': return g(<>{[-4, -1.5, 1, 3.5].map((dx, i) => <rect key={i} x={dx} y={-3 + (i % 2) * 2 + j(i)} width={1.4} height={6 - (i % 2) * 2} className="fill-ink" />)}<path d="M-5 3 H5" className="stroke-vermilion" strokeWidth={0.5} /></>);
    case 'tower': return g(<><rect x={-1.6} y={-5} width={3.2} height={8} className="fill-ink" /><path d="M-2.4 -5 L0 -7.5 L2.4 -5 Z" className="fill-vermilion" /><rect x={-0.5} y={-3} width={1} height={1.3} className="fill-paper" /></>);
    case 'shrine': return g(<><path d="M-5 -4 H5 M-4 -2.6 H4" className="stroke-vermilion" strokeWidth={0.9} /><path d="M-3 -4 V3 M3 -4 V3" className="stroke-vermilion" strokeWidth={0.9} /></>);
    default: return g(<><path d="M-6 2 H6" className="stroke-ink" strokeWidth={0.4} /><path d="M-3 1 h1 M1 0.5 h1.5 M3.5 1.4 h1" className="stroke-ink" strokeWidth={0.4} /><circle r={0.9} className="fill-vermilion" /></>);
  }
}

/** Standalone vignette for atlas cards. */
export function LandmarkVignette({ terrain, seed }: { terrain?: Terrain | undefined; seed: number }) {
  return <svg viewBox="-10 -9 20 14" className="h-16 w-24 shrink-0 border border-ink/40 bg-paper-deep" role="img" aria-label={`${terrain ?? 'plain'} landmark`}><Landmark terrain={terrain} x={0} y={0} s={1} seed={seed} /></svg>;
}
