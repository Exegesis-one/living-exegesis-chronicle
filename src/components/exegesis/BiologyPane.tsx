import { useEffect, useMemo, useRef, useState } from 'react';
import type { FirstCells } from '@/lib/first-cell';
import type { TrackRow } from '@/lib/world-canvas';
import { FirstCellScene } from './FirstCellScene';
import { OrganismPlate } from './OrganismPlate';
import { CulturePlate, Humanoid, isCulture, strandOf } from './CulturePlate';
import type { GenesisFrame } from '@/lib/genesis-history';
import type { PositedBody } from '@/lib/sapient-body';
import type { EcologicalNode } from '@/lib/descent-types';
import type { PlanetaryAffordanceVector } from '@/lib/planetary-affordance';
import { geometryOf } from '@/lib/polyhedral-substrate';
import { placeLineages, settlePolyhedral } from '@/lib/world-canvas';
import { lineageCues } from '@/lib/polyhedral-tessellation';
import type { PhenotypeWorld } from '@/lib/organism-phenotype';

/** How elaborate a lineage is: how much its traits add up to and how many genes it carries (drives how large it is drawn). */
const complexity = (n: TrackRow['node']) => Math.min(1, (Object.values(n.traits).reduce((a, v) => a + v, 0) / 6 + (n.genome?.length ?? 10) / 60) / 1.6);

/**
 * The split screen, with no words: first the first cells (LUCA, then the host that takes a partner in, LECA), straight from the model's gene events;
 * then every lineage that has stood, in the order it appeared, drawn from its own traits and genes and larger as it gets more elaborate.
 */
export function BiologyPane({ cells, tracked, speed, paused, resetKey, frames = [], index = 0, body, lineages, sapient, seed, pav, world }: { world?: PhenotypeWorld | undefined; pav?: PlanetaryAffordanceVector | undefined; seed?: number | undefined; cells?: FirstCells | undefined; tracked: TrackRow[]; speed: number; paused: boolean; resetKey: number; frames?: GenesisFrame[]; index?: number; body?: PositedBody | undefined; lineages?: readonly EcologicalNode[] | undefined; sapient?: EcologicalNode | undefined }) {
  // Each lineage reads the ground cell it stands on (same placement as the world canvas): Murray exponent, sphericity, twist, rigidity.
  const cues = useMemo(() => { if (seed === undefined || !lineages?.length) return undefined;
    const placed = placeLineages(settlePolyhedral(geometryOf(seed, pav, 90)), lineages.filter(n => n.niche !== 'virus'), seed);
    return lineageCues(seed, pav, [...placed].map(([id, p]) => [id, { x: p.x, y: p.y }] as [string, { x: number; y: number }]), `${lineages.length}:${pav?.fluidMedium}:${pav?.mineralPrecipitation}`); }, [seed, pav, lineages]);
  const [cellsDone, setCellsDone] = useState(!cells), end = useRef<HTMLDivElement>(null);
  useEffect(() => setCellsDone(!cells), [cells, resetKey]);
  // Everything that has evolved stays in the list, in the order it appeared (the extinct fade but are kept); the list scrolls.
  // Every lineage stays in the scrolling list. Only the most recent window is drawn as a full cellular plate (hundreds at once froze the opening); earlier ones keep their place as the cheap sign each lineage already carries.
  const rows = useMemo(() => [...tracked].reverse(), [tracked]);
  const FULL = 60;
  // Once the descent reaches a body that can make and mean, culture is added below the life, never in place of it.
  const culture = useMemo(() => frames.slice(0, index + 1).some(isCulture), [frames, index]);
  const made = useMemo(() => culture ? frames.slice(0, index + 1).filter(f => strandOf(f)) : [], [culture, frames, index]);
  // Follow new arrivals only while the reader is at the bottom; a reader who has scrolled up is left alone.
  const grid = useRef<HTMLDivElement>(null), atEnd = useRef(true);
  const onScroll = () => { const g = grid.current; if (g) atEnd.current = g.scrollHeight - g.scrollTop - g.clientHeight < 60; };
  useEffect(() => { if (atEnd.current) end.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [rows.length, made.length, cellsDone]);
  return <aside className={`genesis-bio${culture ? ' genesis-bio-culture' : ''}`} aria-label={culture ? 'Emerging life and culture' : 'Emerging life'}>
    {!cellsDone && cells ? <div className="genesis-bio-cells"><FirstCellScene cells={cells} speed={speed} paused={paused} bare onDone={() => setCellsDone(true)} /></div>
      : <div className="genesis-bio-grid" ref={grid} onScroll={onScroll}>
        {rows.map((t, i) => { const c = complexity(t.node), px = Math.round(40 + 60 * c);
          if (i < rows.length - FULL && !t.fresh) return <div key={t.id} className={`genesis-bio-plate${t.gone ? ' gone' : ''}`} style={{ width: 28, height: 28 }}><svg viewBox="-1 -1 2 2" aria-hidden><path d={t.sign} fill="none" stroke="currentColor" strokeWidth="0.12" strokeLinecap="round" /></svg></div>;
          return <div key={t.id} className={`genesis-bio-plate${t.fresh ? ' fresh' : ''}${t.gone ? ' gone' : ''}`} style={{ width: px, height: px }}><OrganismPlate world={world} seed={seed} cues={cues?.get(t.node.id)} node={t.node} nodes={lineages} animate={t.fresh} /></div>; })}
        {culture && <>
          <hr className="genesis-bio-rule" />
          {(sapient || body) && <div className="culture-body">{sapient ? <OrganismPlate world={world} seed={seed} cues={cues?.get(sapient.id)} node={sapient} nodes={lineages} upright animate budget={170} ms={5000} className="culture-humanoid" /> : body ? <Humanoid body={body} /> : null}</div>}
          {made.map((f, i, a) => <div key={f.id} className={`genesis-bio-plate culture${i === a.length - 1 ? ' fresh' : ''}`} style={{ width: 64, height: 64 }}><CulturePlate frame={f} /></div>)}
        </>}
        <div ref={end} />
      </div>}
  </aside>;
}
