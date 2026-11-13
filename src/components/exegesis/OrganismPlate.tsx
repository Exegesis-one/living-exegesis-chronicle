import { organismArt } from '@/lib/organism-art';
import type { EcologicalNode } from '@/lib/descent-types';

/** A drawing of one lineage, from its traits and genes (organism-art.ts). */
export function OrganismPlate({ node, className }: { node: EcologicalNode; className?: string }) {
  return <svg viewBox="-50 -50 100 100" className={className} role="img" aria-label={`${node.niche} lineage ${node.id}`}>
    {organismArt(node).map((s, i) => s.t === 'path'
      ? <path key={i} d={s.d} fill={s.fill ?? 'none'} stroke={s.stroke ?? 'none'} strokeWidth={s.w ?? 1} strokeLinecap="round" strokeLinejoin="round" />
      : <circle key={i} cx={s.cx} cy={s.cy} r={s.r} fill={s.fill ?? 'none'} stroke={s.stroke ?? 'none'} strokeWidth={s.w ?? 1} />)}
  </svg>;
}
