import { useMemo } from 'react';
import { bodyBubbles, bodyParts } from '@/lib/body-parts';
import type { EcologicalNode } from '@/lib/descent-types';

/**
 * One lineage drawn as bubbles, one group of bubbles per body part in its ledger (body-parts.ts). Hovering a bubble names the part and the
 * ancestor it first appeared in. `nodes` is the lineage's world, so a part's origin can be found; without it the lineage stands alone.
 */
export function OrganismPlate({ node, nodes, upright = false, className }: { node: EcologicalNode; nodes?: readonly EcologicalNode[] | undefined; upright?: boolean; className?: string }) {
  const bubbles = useMemo(() => { const byId = new Map((nodes ?? [node]).map(n => [n.id, n])); const parts = bodyParts(node, byId), why = new Map(parts.map(p => [p.id, p])); return bodyBubbles(node, parts, upright).map(b => ({ b, p: why.get(b.part) })); }, [node, nodes, upright]);
  return <svg viewBox="-50 -50 100 100" className={className} role="img" aria-label={`${node.niche} lineage ${node.id}`}>
    {bubbles.map(({ b, p }, i) => <g key={i}>
      <circle cx={b.x} cy={b.y} r={b.r} fill={b.fill} stroke={b.stroke} strokeWidth={b.inner ? 0.6 : 1} fillOpacity={b.kind === 'envelope' ? 0.5 : b.inner ? 1 : 0.85}>{p && <title>{`${p.kind} ${p.index + 1} · from ${p.inherited ? p.origin : 'this lineage'}${p.gene ? ` · gene ${p.gene.id} (${p.gene.arose})` : ''}`}</title>}</circle>
      {!b.inner && b.r > 2.5 && <circle cx={b.x - b.r * 0.3} cy={b.y - b.r * 0.33} r={b.r * 0.26} fill="#fff" fillOpacity={0.55} />}
    </g>)}
  </svg>;
}
