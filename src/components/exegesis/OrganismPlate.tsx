import type { EcologicalNode } from '@/lib/descent-types';
import { TiledSpecimen } from './TiledSpecimen';
import type { BiologicalMorphologyCues } from '@/lib/polyhedral-tessellation';

/** One lineage as an irregular planar tiling of its parts, each structural system printed in this world's substrate motif. */
export function OrganismPlate({ node, nodes, upright = false, animate = false, budget = 110, className, seed, cues }: { cues?: BiologicalMorphologyCues | undefined; seed?: number | undefined; node: EcologicalNode; nodes?: readonly EcologicalNode[] | undefined; upright?: boolean; animate?: boolean; ms?: number; budget?: number; className?: string }) {
  return <TiledSpecimen node={node} nodes={nodes ?? [node]} seed={seed ?? 0} upright={upright} animate={animate} budget={Math.min(budget, 90)} cues={cues} {...(className ? { className } : {})} />;
}
