import { memo } from 'react';
import type { InkSnapshot } from '@/lib/ink-ecology';
import type { Terrain } from '@/lib/world-canvas';
import { hash } from '@/lib/library';

/** Only on-camera marks are animated. The full ecology already advanced deterministically. */
export const InkEcology = memo(function InkEcology({ snapshot, terrain, visible, filterId }: {
  snapshot: InkSnapshot; terrain: Terrain; visible: (x: number, y: number, r?: number) => boolean; filterId: string;
}) {
  return <g className="ink-ecology" data-generation={snapshot.generation}>
    {terrain.cells.filter(c => visible(c.x, c.y, c.r * 2) && (snapshot.sediment[c.id] ?? 0) > 0.005).map(c => <ellipse key={`soil:${c.id}`} cx={c.x} cy={c.y} rx={c.r * 0.92} ry={c.r * 0.75} className="ink-sediment" opacity={Math.min(0.78, (snapshot.sediment[c.id] ?? 0) / (1 + (snapshot.sediment[c.id] ?? 0)))} filter={`url(#${filterId})`} />)}
    {snapshot.patches.filter(p => { const c = terrain.cells[p.cell]; return c && p.cover > 0.008 && visible(c.x, c.y, c.r * 2); }).map(p => {
      const c = terrain.cells[p.cell]; if (!c) return null;
      const h = hash(p.id), angle = (h % 628) / 100, r = c.r * (0.15 + Math.sqrt(p.cover) * 0.9);
      const x = c.x + Math.cos(angle) * c.r * 0.22, y = c.y + Math.sin(angle) * c.r * 0.22;
      const neighbours = c.near.flatMap(i => terrain.cells[i] ? [terrain.cells[i]] : []).slice(0, 3);
      return <g key={p.id} className={`ink-colony bloom-${p.chemistry}`} data-lineage={p.lineageId}>
        <g filter={`url(#${filterId})`} className="ink-wash">
          <ellipse cx={x} cy={y} rx={r} ry={r * 0.72} opacity={0.25 + Math.min(0.38, p.cover)} />
          <ellipse cx={x - r * 0.15} cy={y + r * 0.1} rx={r * 0.72} ry={r * 0.55} opacity={0.3} />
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