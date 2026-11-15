import React, { useMemo } from 'react';
import { polyPath } from '@/lib/unified-substrate';
import { geometryOf, murrayTree, phaseOf } from '@/lib/polyhedral-substrate';
import type { PlanetaryAffordanceVector } from '@/lib/planetary-affordance';
import type { Terrain } from '@/lib/world-canvas';
import { shrink } from '@/lib/unified-substrate';

// Ground-plane offset that reads as straight up under the iso matrix (project(): sy = (x+y)HK - zC).
export const UP = Math.cos(Math.atan(Math.SQRT1_2)) / (2 * Math.SQRT1_2 * Math.sin(Math.atan(Math.SQRT1_2)));
const LIGHT = { x: -0.6, y: 0.8 };

/** The opening's first matter as 3D columns: each cell a polyhedral prism with lit side faces, drawn back to front. */
export const SubstrateField = React.memo(function SubstrateField({ seed, pav, t, cx, cy, R, sw, pid, terrain, visible, walls = true }: { walls?: boolean; seed: number; pav?: PlanetaryAffordanceVector | undefined; t: number; cx: number; cy: number; R: number; sw: number; pid: string; terrain?: Terrain | undefined; visible?: (x: number, y: number, r: number) => boolean }) {
  const g = useMemo(() => geometryOf(seed, pav, R), [seed, pav, R]);
  const energy = pav?.energyFlux === 'chaotic-flaring' ? 1.25 : pav?.energyFlux === 'low-geothermal' ? 0.75 : 1;
  const q = Math.round(t * 60);
  // Paths and vascular branches change only at material beats, never on camera refreshes.
  const plates = useMemo(() => {
    const ph = phaseOf(g, q / 60, energy);
    return g.cells.map(cl => {
      const cell = terrain?.cells[cl.id], poly = cell?.poly ?? cl.poly;
      const h = Math.max(0.25, cell ? cell.elev * 10 : ph.height[cl.id] ?? 0) * UP;
      const top = poly.map(p => ({ x: p.x - h, y: p.y - h }));
      const x = cell?.x ?? cl.c.x, y = cell?.y ?? cl.c.y;
      const sides = !walls ? [] : poly.flatMap((a, k) => {
        const b = poly[(k + 1) % poly.length], ta = top[k], tb = top[(k + 1) % top.length];
        if (!b || !ta || !tb) return [];
        const nx = b.y - a.y, ny = a.x - b.x, len = Math.hypot(nx, ny) || 1;
        if (nx + ny <= 0) return [];
        return [{ d: polyPath([a, b, tb, ta]), light: 0.35 + 0.5 * Math.max(0, (nx * LIGHT.x + ny * LIGHT.y) / len) }];
      });
      const st = ph.state[cl.id] ?? 0;
      // Mountains are terraces of this exact face, not a separate mountain icon.
      const relief = cell && !cell.sea && (cell.elev > .45 || cell.rock === 'volcano') ? Math.max(0, cell.elev - .35) * 5 : 0;
      const terraces = relief > 0 ? [0,1,2].map(level => {
        const lower = shrink(top, 1-level*.2).map(p=>({x:p.x-relief*level*UP*.5,y:p.y-relief*level*UP*.5}));
        const upper = shrink(top, .8-level*.2).map(p=>({x:p.x-relief*(level+1)*UP*.5,y:p.y-relief*(level+1)*UP*.5}));
        return { cap:polyPath(upper), faces:lower.flatMap((a,k)=>{const b=lower[(k+1)%lower.length],ta=upper[k],tb=upper[(k+1)%upper.length];return b && ta && tb ? [polyPath([a,b,tb,ta])] : [];}) };
      }) : [];
      return { cl, cell, x, y, h, st, d: polyPath(top), sides, terraces,
        vessels: cl.kind === 'bio' && st >= 1 ? murrayTree({ x: x - h, y: y - h }, cell?.r ?? 3, g.murray, 2) : [] };
    }).sort((a, b) => a.x + a.y - b.x - b.y);
  }, [g, terrain, q, energy, walls]);
  const byId = useMemo(() => new Map(plates.map(p => [p.cl.id, p])), [plates]);
  return <g transform={`translate(${cx.toFixed(2)} ${cy.toFixed(2)})`} className={`substrate substrate-${g.regime}`}>
    {plates.map(p => {
      if (visible && !visible(p.x - p.h, p.y - p.h, (p.cell?.r ?? 15) * 3)) return null;
      const band = Math.max(0, Math.min(3, Math.floor((p.cell?.elev ?? 0) * 3)));
      return <g key={p.cl.id} data-ground-tile={p.cl.id} data-domain={p.cl.kind}>
        {p.sides.map((s, k) => <path key={k} d={s.d} className={`poly-side poly-${p.cl.kind}`} opacity={s.light} strokeWidth={sw * .5} />)}
        <path d={p.d} className={p.cell ? `world-ground world-ground-${band}` : `poly-top poly-${p.cl.kind}`} strokeWidth={sw * .6} />
        <path d={p.d} fill={`url(#${pid}-${p.cell?.sea ? 'exchange' : p.cl.kind === 'bio' ? 'growth' : 'support'})`} opacity={.22} />
        {p.cell?.sea && <path d={p.d} className="world-sea" opacity={.85} />}
        {!p.cell?.sea && (p.cell?.surfaceWater ?? 0) > .3 && <path d={p.d} className="world-pool" opacity={Math.min(.7, p.cell?.surfaceWater ?? 0)} />}
        {p.terraces.map((t,i)=><g key={i} data-mountain-cell={p.cl.id}>{t.faces.map((d,k)=><path key={k} d={d} className="mountain-facet" opacity={.3+(k%3)*.13} strokeWidth={sw*.5} />)}<path d={t.cap} className={p.cell?.rock === 'volcano' && i === 2 ? 'mountain-cap mountain-crater' : 'mountain-cap'} strokeWidth={sw*.5} /><path d={t.cap} fill={`url(#${pid}-support)`} opacity={.2} /></g>)}
        {p.vessels.map((s, k) => <line key={k} x1={s[0]} y1={s[1]} x2={s[2]} y2={s[3]} className="poly-vessel" strokeWidth={sw * 1.6 * (s[4] ?? 1)} />)}
        {(p.cell?.evaporation ?? 0) > .025 && p.cl.id % 3 === 0 && <path d={`M ${p.x-p.h} ${p.y-p.h} q -2 -4 0 -7 t 0 -7`} className="water-evaporation" />}
        {(p.cell?.rain ?? 0) > .004 && p.cl.id % 2 === 0 && <g className="water-rain"><path d={`M ${p.x-p.h+2} ${p.y-p.h-12} l -3 6 m 5 -6 l -3 6`} /><path d={`M ${p.x-p.h-4} ${p.y-p.h-14} l 3 -2 l 6 1 l 3 2 Z`} className="water-cloud" /></g>}
      </g>;
    })}
    {(terrain?.edges ?? []).map(edge => {
      const a = byId.get(edge.from), b = byId.get(edge.to);
      if (!a || !b || (visible && !visible(a.x, a.y, 20))) return null;
      return <line key={`w${edge.from}`} x1={a.x-a.h} y1={a.y-a.h} x2={b.x-b.h} y2={b.y-b.h} className="poly-channel" strokeWidth={sw * Math.pow(edge.acc, 1 / g.murray) * 1.4} />;
    })}
  </g>;
});
