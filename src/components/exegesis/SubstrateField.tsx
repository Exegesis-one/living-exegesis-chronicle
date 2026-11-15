import React, { useMemo } from 'react';
import { polyPath, shrink } from '@/lib/unified-substrate';
import { geometryOf, murrayTree, phaseOf } from '@/lib/polyhedral-substrate';
import type { PlanetaryAffordanceVector } from '@/lib/planetary-affordance';

// Ground-plane offset that reads as straight up under the iso matrix (project(): sy = (x+y)HK - zC).
const UP = Math.cos(Math.atan(Math.SQRT1_2)) / (2 * Math.SQRT1_2 * Math.sin(Math.atan(Math.SQRT1_2)));
const LIGHT = { x: -0.6, y: 0.8 };

/** The opening's first matter as 3D columns: each cell a polyhedral prism with lit side faces, drawn back to front. */
export const SubstrateField = React.memo(function SubstrateField({ seed, pav, t, cx, cy, R, sw, pid }: { seed: number; pav?: PlanetaryAffordanceVector | undefined; t: number; cx: number; cy: number; R: number; sw: number; pid: string }) {
  const g = useMemo(() => geometryOf(seed, pav, R), [seed, pav, R]);
  const energy = pav?.energyFlux === 'chaotic-flaring' ? 1.25 : pav?.energyFlux === 'low-geothermal' ? 0.75 : 1;
  const ph = phaseOf(g, t, energy);
  const order = useMemo(() => g.cells.map(c => c.id).sort((a, b) => (g.cells[a]!.c.x + g.cells[a]!.c.y) - (g.cells[b]!.c.x + g.cells[b]!.c.y)), [g]);
  return <g transform={`translate(${cx.toFixed(2)} ${cy.toFixed(2)})`} className={`substrate substrate-${g.regime}`}>
    {order.map(i => { const cl = g.cells[i]!, h = ph.height[i]! * UP, st = ph.state[i]!, top = cl.poly.map(p => ({ x: p.x - h, y: p.y - h }));
      const sides = cl.poly.map((a, k) => { const b = cl.poly[(k + 1) % cl.poly.length]!, nx = b.y - a.y, ny = a.x - b.x, L = Math.hypot(nx, ny) || 1;
        if (nx + ny <= 0) return null; const lit = 0.35 + 0.5 * Math.max(0, (nx * LIGHT.x + ny * LIGHT.y) / L);
        return <path key={k} d={polyPath([a, b, top[(k + 1) % top.length]!, top[k]!])} className={`poly-side poly-${cl.kind}`} style={{ opacity: lit, strokeWidth: sw * .5 }} />; });
      return <g key={i}>{sides}
        <path d={polyPath(top)} className={`poly-top poly-${cl.kind} poly-s${st}`} fill={cl.kind === 'mineral' ? `url(#${pid}-support)` : undefined} style={{ strokeWidth: sw * (cl.kind === 'mineral' ? 1.1 : .7) }} />
        {cl.kind === 'bio' && st >= 1 && murrayTree({ x: cl.c.x - h, y: cl.c.y - h }, (cl.poly[0] ? Math.hypot(cl.poly[0].x - cl.c.x, cl.poly[0].y - cl.c.y) * 0.5 : 1), g.murray, Math.min(3, st + 1)).map((s, k) => <line key={k} x1={s[0]} y1={s[1]} x2={s[2]} y2={s[3]} className="poly-vessel" style={{ strokeWidth: sw * 1.6 * s[4]! }} />)}
        {st >= 2 && <path d={polyPath(shrink(top, 0.45))} className="substrate-nucleus" style={{ strokeWidth: sw }} />}
      </g>; })}
    {g.cells.filter(c => c.down >= 0 && c.acc > 1.5).map(c => { const d = g.cells[c.down]!, ha = ph.height[c.id]! * UP, hb = ph.height[d.id]! * UP;
      return <line key={`w${c.id}`} x1={c.c.x - ha} y1={c.c.y - ha} x2={d.c.x - hb} y2={d.c.y - hb} className="poly-channel" style={{ strokeWidth: sw * Math.pow(c.acc, 1 / g.murray) * 1.4 }} />; })}
  </g>;
});
