import { useEffect, useMemo, useRef, useState } from 'react';
import type { FirstCells } from '@/lib/first-cell';
import type { TrackRow } from '@/lib/world-canvas';
import { FirstCellScene } from './FirstCellScene';
import { OrganismPlate } from './OrganismPlate';

/** How elaborate a lineage is: how much its traits add up to and how many genes it carries (drives how large it is drawn). */
const complexity = (n: TrackRow['node']) => Math.min(1, (Object.values(n.traits).reduce((a, v) => a + v, 0) / 6 + (n.genome?.length ?? 10) / 60) / 1.6);

/**
 * The split screen, with no words: first the first cells (LUCA, then the host that takes a partner in, LECA), straight from the model's gene events;
 * then every lineage that has stood, in the order it appeared, drawn from its own traits and genes and larger as it gets more elaborate.
 */
export function BiologyPane({ cells, tracked, speed, paused, resetKey }: { cells?: FirstCells | undefined; tracked: TrackRow[]; speed: number; paused: boolean; resetKey: number }) {
  const [cellsDone, setCellsDone] = useState(!cells), end = useRef<HTMLDivElement>(null);
  useEffect(() => setCellsDone(!cells), [cells, resetKey]);
  // Lineages still standing (and the freshly gone) in the order they appeared; once many have come, the long-extinct drop out.
  const rows = useMemo(() => { const all = [...tracked].reverse(), live = all.filter(t => !t.gone || t.fresh); return (all.length > 24 ? live : all).slice(-40); }, [tracked]);
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [rows.length]);
  return <aside className="genesis-bio" aria-label="Emerging life">
    {!cellsDone && cells ? <div className="genesis-bio-cells"><FirstCellScene cells={cells} speed={speed} paused={paused} bare onDone={() => setCellsDone(true)} /></div>
      : <div className="genesis-bio-grid">
        {rows.map(t => { const c = complexity(t.node), px = Math.round(40 + 60 * c);
          return <div key={t.id} className={`genesis-bio-plate${t.fresh ? ' fresh' : ''}${t.gone ? ' gone' : ''}`} style={{ width: px, height: px }}><OrganismPlate node={t.node} /></div>; })}
        <div ref={end} />
      </div>}
  </aside>;
}
