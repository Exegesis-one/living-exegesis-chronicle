import { useEffect, useMemo, useRef, useState } from 'react';
import type { FirstCells } from '@/lib/first-cell';
import type { TrackRow } from '@/lib/world-canvas';
import { FirstCellScene } from './FirstCellScene';
import { OrganismPlate } from './OrganismPlate';
import { CulturePlate, Humanoid, isCulture, strandOf } from './CulturePlate';
import type { GenesisFrame } from '@/lib/genesis-history';
import type { PositedBody } from '@/lib/sapient-body';
import type { EcologicalNode } from '@/lib/descent-types';

/** How elaborate a lineage is: how much its traits add up to and how many genes it carries (drives how large it is drawn). */
const complexity = (n: TrackRow['node']) => Math.min(1, (Object.values(n.traits).reduce((a, v) => a + v, 0) / 6 + (n.genome?.length ?? 10) / 60) / 1.6);

/**
 * The split screen, with no words: first the first cells (LUCA, then the host that takes a partner in, LECA), straight from the model's gene events;
 * then every lineage that has stood, in the order it appeared, drawn from its own traits and genes and larger as it gets more elaborate.
 */
export function BiologyPane({ cells, tracked, speed, paused, resetKey, frames = [], index = 0, body, lineages, sapient }: { cells?: FirstCells | undefined; tracked: TrackRow[]; speed: number; paused: boolean; resetKey: number; frames?: GenesisFrame[]; index?: number; body?: PositedBody | undefined; lineages?: readonly EcologicalNode[] | undefined; sapient?: EcologicalNode | undefined }) {
  const [cellsDone, setCellsDone] = useState(!cells), end = useRef<HTMLDivElement>(null);
  useEffect(() => setCellsDone(!cells), [cells, resetKey]);
  // Lineages still standing (and the freshly gone) in the order they appeared; once many have come, the long-extinct drop out.
  const rows = useMemo(() => { const all = [...tracked].reverse(), live = all.filter(t => !t.gone || t.fresh); return (all.length > 24 ? live : all).slice(-40); }, [tracked]);
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [rows.length]);
  // Once the descent reaches a body that can make and mean, the panel turns from life to culture: the body itself, then what its people make, in the order the record gives it.
  const culture = useMemo(() => frames.slice(0, index + 1).some(isCulture), [frames, index]), made = useMemo(() => culture ? (() => { const all = frames.slice(0, index + 1).filter(f => strandOf(f)), seen = new Map<string, number>(), keep = new Set<string>();
    // No one strand fills the panel: each keeps its latest handful, so tools, signs, words, dwellings and accounts all show.
    for (const f of [...all].reverse()) { const k = strandOf(f)!, n = seen.get(k) ?? 0; seen.set(k, n + 1); if (n < 7) keep.add(f.id); }
    return all.filter(f => keep.has(f.id)); })() : [], [culture, frames, index]);
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [made.length]);
  if (culture) return <aside className="genesis-bio genesis-bio-culture" aria-label="Emerging culture">
    <div className="genesis-bio-grid">
      {(sapient || body) && <div className="culture-body">{sapient ? <OrganismPlate node={sapient} nodes={lineages} upright animate budget={170} ms={5000} className="culture-humanoid" /> : body ? <Humanoid body={body} /> : null}</div>}
      {made.slice(-48).map((f, i, a) => <div key={f.id} className={`genesis-bio-plate culture${i === a.length - 1 ? ' fresh' : ''}`} style={{ width: 64, height: 64 }}><CulturePlate frame={f} /></div>)}
      <div ref={end} />
    </div>
  </aside>;
  return <aside className="genesis-bio" aria-label="Emerging life">
    {!cellsDone && cells ? <div className="genesis-bio-cells"><FirstCellScene cells={cells} speed={speed} paused={paused} bare onDone={() => setCellsDone(true)} /></div>
      : <div className="genesis-bio-grid">
        {rows.map(t => { const c = complexity(t.node), px = Math.round(40 + 60 * c);
          return <div key={t.id} className={`genesis-bio-plate${t.fresh ? ' fresh' : ''}${t.gone ? ' gone' : ''}`} style={{ width: px, height: px }}><OrganismPlate node={t.node} nodes={lineages} animate={t.fresh} /></div>; })}
        <div ref={end} />
      </div>}
  </aside>;
}
