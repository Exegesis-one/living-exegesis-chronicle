import { memo, useMemo } from 'react';
import { groundPolygons, polyPath } from '@/lib/unified-substrate';
import type { InkSnapshot } from '@/lib/ink-ecology';
import type { Terrain } from '@/lib/world-canvas';
import { hash } from '@/lib/library';

/** Only on-camera marks are animated. The full ecology already advanced deterministically. */
export const InkEcology = memo(function InkEcology({ snapshot, terrain, visible, filterId }: {
  snapshot: InkSnapshot; terrain: Terrain; visible: (x: number, y: number, r?: number) => boolean; filterId: string;
}) {
  const tiles = useMemo(()=>terrain.cells.every(c => c.poly) ? terrain.cells.map(c => polyPath(c.poly ?? [])) : groundPolygons(terrain.cells).map(polyPath),[terrain]);
  // One pigment wash per face: many coexisting lineages must not multiply the same face to opaque black.
  const washes = useMemo(() => {
    const byCell = new Map<number, InkSnapshot['patches'][number]>();
    for (const p of snapshot.patches) { const held = byCell.get(p.cell); if (!held || p.cover > held.cover) byCell.set(p.cell, p); }
    return [...byCell.values()];
  }, [snapshot]);
  return <g className="ink-ecology" data-generation={snapshot.generation}>
    {terrain.cells.filter(c => visible(c.x, c.y, c.r * 2) && (snapshot.sediment[c.id] ?? 0) > 0.005).map(c => <path key={`soil:${c.id}`} d={tiles[c.id]} className="ink-sediment" opacity={Math.min(.78,(snapshot.sediment[c.id] ?? 0)/(1+(snapshot.sediment[c.id] ?? 0)))} />)}
    {washes.filter(p => { const c = terrain.cells[p.cell]; return c && p.cover > 0.008 && visible(c.x, c.y, c.r * 2); }).map(p => {
      const c = terrain.cells[p.cell]; if (!c) return null;
      const h = hash(p.id), angle = (h % 628) / 100, r = c.r * (0.15 + Math.sqrt(p.cover) * 0.9);
      const x = c.x + Math.cos(angle) * c.r * 0.22, y = c.y + Math.sin(angle) * c.r * 0.22;
      const neighbours = c.near.flatMap(i => terrain.cells[i] ? [terrain.cells[i]] : []).slice(0, 3);
      return <g key={p.id} className={`ink-colony bloom-${p.chemistry}`} data-lineage={p.lineageId}>
        <g className="ink-wash">
          <path d={tiles[c.id]} opacity={.12+Math.min(.2,p.cover)} />
          {neighbours.map(n => <path key={n.id} d={`M ${x} ${y} Q ${(x + n.x) / 2} ${y} ${x + (n.x - x) * Math.min(0.55, p.cover)} ${y + (n.y - y) * Math.min(0.55, p.cover)}`} strokeWidth={r * 0.22} className="ink-capillary" opacity={0.3} />)}
        </g>
        <path d={`M ${x - r * 0.7} ${y} Q ${x} ${y - r * 0.6} ${x + r * 0.7} ${y + r * 0.15}`} className="ink-pooling-edge" opacity={Math.min(0.7, p.cover + 0.15)} />
      </g>;
    })}
    {snapshot.tracks.map(t => { const a = terrain.cells[t.from], b = terrain.cells[t.to]; if (!a || !b || !visible(a.x, a.y, a.r * 2) || t.wear < 0.01) return null;
      return <path key={`${t.from}:${t.to}`} d={`M ${a.x} ${a.y} Q ${(a.x + b.x) / 2} ${a.y} ${b.x} ${b.y}`} className="ink-track" strokeWidth={a.r * (0.025 + t.wear * 0.12)} opacity={Math.min(0.65, t.wear)} />;
    })}
  </g>;
});