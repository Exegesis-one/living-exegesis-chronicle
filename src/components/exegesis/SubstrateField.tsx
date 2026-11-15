import React, { useMemo } from 'react';
import { polyPath, shrink, substrateAt } from '@/lib/unified-substrate';
import type { PlanetaryAffordanceVector } from '@/lib/planetary-affordance';

/** The opening's first matter: Voronoi tiles from Fibonacci seeds, pushed by the negative space between them. Drawn inside the iso matrix. */
export const SubstrateField = React.memo(function SubstrateField({ seed, pav, t, cx, cy, R, sw, pid }: { seed: number; pav?: PlanetaryAffordanceVector | undefined; t: number; cx: number; cy: number; R: number; sw: number; pid: string }) {
  const q = Math.round(t * 48) / 48;
  const sub = useMemo(() => substrateAt(seed, pav, q, R), [seed, pav, q, R]);
  return <g transform={`translate(${cx.toFixed(2)} ${cy.toFixed(2)})`} className={`substrate substrate-${sub.regime}`}>
    {sub.vents.map((v, i) => <circle key={`v${i}`} cx={v.x} cy={v.y} r={R * 0.35} className="substrate-flux" />)}
    {sub.tiles.map(tl => { const d = polyPath(tl.poly);
      if (tl.state === 0) return <g key={tl.id}><path d={polyPath(shrink(tl.poly, 0.9))} className="substrate-pore" style={{ strokeWidth: sw, strokeDasharray: `${(sw * 6).toFixed(2)} ${(sw * 3).toFixed(2)}`, opacity: 0.4 + tl.flux * 0.6 }} /></g>;
      if (tl.state === 1) return <g key={tl.id}><path d={polyPath(shrink(tl.poly, 0.88))} className="substrate-luca" style={{ strokeWidth: sw * 2.4 }} />
        <path d={polyPath(shrink(tl.poly, 0.45))} fill={`url(#${pid}-exchange)`} className="substrate-core" /></g>;
      return <g key={tl.id}><path d={polyPath(shrink(tl.poly, 0.94))} className={tl.state === 3 ? 'substrate-tissue' : 'substrate-leca'} fill={`url(#${pid}-support)`} style={{ strokeWidth: sw * 1.8 }} />
        {tl.nested.map((n, k) => <path key={k} d={polyPath(shrink(n, 0.8))} className={k === 0 ? 'substrate-nucleus' : 'substrate-organelle'} style={{ strokeWidth: sw }} />)}</g>;
      void d; })}
  </g>;
});
