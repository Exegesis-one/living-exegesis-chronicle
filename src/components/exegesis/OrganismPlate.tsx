import { useEffect, useMemo, useState } from 'react';
import { bodyBubbles, bodyParts } from '@/lib/body-parts';
import { cellsAt, growCells } from '@/lib/body-cells';
import type { EcologicalNode } from '@/lib/descent-types';

/**
 * One lineage grown from cells: a single cell that buds, part by part in the order the lineage acquired them (body-cells.ts), until the
 * body stands. With `animate` the growth is shown once when the plate appears; otherwise the grown body is drawn. Hovering a cell names its
 * part and the ancestor the part first appeared in (body-parts.ts). `nodes` is the lineage's world, so origins can be found.
 */
export function OrganismPlate({ node, nodes, upright = false, animate = false, ms = 3200, budget = 110, className }: { node: EcologicalNode; nodes?: readonly EcologicalNode[] | undefined; upright?: boolean; animate?: boolean; ms?: number; budget?: number; className?: string }) {
  const { cells, why } = useMemo(() => { const byId = new Map((nodes ?? [node]).map(n => [n.id, n])), parts = bodyParts(node, byId); return { cells: growCells(bodyBubbles(node, parts, upright), parts, budget), why: new Map(parts.map(p => [p.id, p])) }; }, [node, nodes, upright, budget]);
  const [t, setT] = useState(animate ? 0 : 1);
  useEffect(() => {
    if (!animate) { setT(1); return; }
    // Advance by clamped frame steps, not wall time: a stall (a heavy frame elsewhere) must not skip the growth.
    let raf = 0, last = 0, u = 0; const step = (now: number) => { u = Math.min(1, u + Math.min(50, last ? now - last : 16) / ms); last = now; setT(u); if (u < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step); return () => cancelAnimationFrame(raf);
  }, [animate, ms, node.id]);
  return <svg viewBox={upright ? '-30 -46 60 96' : '-50 -50 100 100'} className={className} role="img" aria-label={`${node.niche} lineage ${node.id}`}>
    {cellsAt(cells, t).map(({ x, y, r, cell }, i) => { const p = why.get(cell.part);
      return <g key={i}><circle cx={x} cy={y} r={r} fill={cell.fill} stroke={cell.stroke} strokeWidth={cell.inner ? 0.5 : Math.max(0.3, r * 0.14)} fillOpacity={cell.kind === 'envelope' ? 0.5 : cell.inner ? 1 : 0.85}>{p && <title>{`${p.kind} ${p.index + 1} · from ${p.inherited ? p.origin : 'this lineage'}${p.gene ? ` · gene ${p.gene.id} (${p.gene.arose})` : ''}`}</title>}</circle>
        {!cell.inner && r > 1.6 && <circle cx={x - r * 0.3} cy={y - r * 0.33} r={r * 0.26} fill="#fff" fillOpacity={0.5} />}</g>; })}
  </svg>;
}
