import { useId, useMemo } from 'react';
import type { EcologicalNode } from '@/lib/descent-types';
import { reproductiveTiles, specimenTiles } from '@/lib/specimen-tiles';
import { motifsOf, traditionOf, type StructuralSystem } from '@/lib/cellular-patterns';
import { polyPath } from '@/lib/unified-substrate';

const SYSTEMS: StructuralSystem[] = ['support', 'vascular', 'exchange', 'growth'];
const TINT: Record<StructuralSystem, string> = { support: 'var(--wstructure, var(--paper-deep))', vascular: 'var(--wflow, var(--indigo))', exchange: 'var(--wenergy, var(--vermilion))', growth: 'var(--paper-deep)' };
// Motion per system: plants bend passively (support sway, slow growth on branches, leaf flutter); animals undulate, step and snap.
const MOTION = (plant: boolean, s: StructuralSystem) => plant ? { support: 'spec-sway', vascular: 'spec-grow', exchange: 'spec-flutter', growth: 'spec-track' }[s] : { support: 'spec-wave', vascular: 'spec-rig', exchange: 'spec-breathe', growth: 'spec-gaze' }[s];

/** A lineage drawn as one irregular planar tiling; each structural system is printed in the motif this world's substrate yields. */
export function TiledSpecimen({ node, nodes, seed, upright = false, budget = 90, animate = false, className, label }: { node: EcologicalNode; nodes: readonly EcologicalNode[]; seed: number; upright?: boolean; budget?: number; animate?: boolean; className?: string; label?: string }) {
  const uid = useId().replace(/:/g, '');
  const { tiles, box } = useMemo(() => specimenTiles(node, nodes, upright, budget), [node, nodes, upright, budget]);
  const repro = useMemo(() => reproductiveTiles(node, box), [node, box]);
  const motifs = motifsOf(seed), plant = node.niche === 'harvester';
  return <svg viewBox={box.join(' ')} className={className} role="img" aria-label={label ?? `${node.niche} lineage, ${traditionOf(seed).tradition} cells`}>
    <defs>{SYSTEMS.map(sys => { const m = motifs[sys]; return <pattern key={sys} id={`${uid}-${sys}`} patternUnits="userSpaceOnUse" width={m.size / 2} height={m.size / 2} viewBox={`0 0 ${m.base ?? m.size} ${m.base ?? m.size}`}><title>{m.name}</title>{m.strokes.map((st, i) => <path key={i} d={st.d} fill={st.fill ? `var(--${st.ink})` : 'none'} stroke={`var(--${st.ink})`} strokeWidth={st.w ?? 0.4} />)}</pattern>; })}</defs>
    {SYSTEMS.map(sys => <g key={sys} className={animate ? MOTION(plant, sys) : undefined}>
      {tiles.filter(t => t.system === sys && !t.inner).map((t, i) => <g key={i}><path d={polyPath(t.poly)} fill={TINT[sys]} fillOpacity={0.55} stroke="var(--ink)" strokeWidth={0.35} strokeLinejoin="round" /><path d={polyPath(t.poly)} fill={`url(#${uid}-${sys})`} stroke="none"><title>{`${t.kind} · ${sys} · ${motifs[sys].name}`}</title></path></g>)}
    </g>)}
    {repro.length > 0 && <g className={animate ? (plant ? 'spec-flutter' : 'spec-breathe') : undefined}>{repro.map((t, i) => <path key={`r${i}`} d={polyPath(t.poly)} fill={`var(--${t.ink})`} fillOpacity={t.ink === 'paper-deep' ? 0.7 : 0.45} stroke="var(--ink)" strokeWidth={0.3} strokeLinejoin="round"><title>{`${t.label} · ${node.mating?.why ?? ''}`}</title></path>)}</g>}
    {tiles.filter(t => t.inner).map((t, i) => <path key={`i${i}`} d={polyPath(t.poly)} fill={t.kind === 'eye' ? 'var(--paper)' : 'var(--ink)'} stroke="var(--ink)" strokeWidth={0.4} />)}
  </svg>;
}
