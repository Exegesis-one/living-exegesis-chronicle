import { useMemo } from 'react';
import { fibonacciSeeds, voronoi, polyPath } from '@/lib/unified-substrate';

/** Loading buffer: the word, a slow push into its X, the X's triangles diffuse to black, then the dark resolves into irregular tilings. */
export function ExegesisIntro() {
  const tiles = useMemo(() => {
    const fib = fibonacciSeeds(70, 5.2, 0.3, 'intro', 0.4).map(p => ({ x: 50 + p.x, y: 50 + p.y }));
    return voronoi(fib, [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }, { x: 0, y: 100 }]);
  }, []);
  // Penrose-like rhombi: a ring of 36°/72° rhombs (a fivefold rosette).
  const rhombs = useMemo(() => Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5, b = a + Math.PI / 5, r = 14; const p = [{ x: 50, y: 50 }, { x: 50 + r * Math.cos(a), y: 50 + r * Math.sin(a) }, { x: 50 + r * (Math.cos(a) + Math.cos(b)), y: 50 + r * (Math.sin(a) + Math.sin(b)) }, { x: 50 + r * Math.cos(b), y: 50 + r * Math.sin(b) }]; return polyPath(p); }), []);
  return <div className="exegesis-intro" role="status" aria-label="Opening the book">
    <svg viewBox="0 0 100 100" className="exegesis-intro-tiles" aria-hidden="true">
      {tiles.map((t, i) => <path key={i} d={polyPath(t)} style={{ animationDelay: `${4 + (i % 17) * 0.12}s` }} />)}
      {rhombs.map((d, i) => <path key={`r${i}`} className="rhomb" d={d} style={{ animationDelay: `${5 + i * 0.15}s` }} />)}
    </svg>
    <div className="exegesis-intro-word"><span>EXEGE</span><svg viewBox="0 0 40 40" className="exegesis-intro-x" aria-hidden="true">
      {['M2 2L20 20L38 2Z', 'M38 2L20 20L38 38Z', 'M38 38L20 20L2 38Z', 'M2 38L20 20L2 2Z'].map((d, i) => <path key={i} d={d} style={{ animationDelay: `${1.5 + i * 0.2}s` }} />)}
    </svg><span>SIS</span></div>
  </div>;
}
