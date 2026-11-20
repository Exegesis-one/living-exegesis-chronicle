import type { EcologicalNode } from '@/lib/descent-types';
import { TiledSpecimen } from './TiledSpecimen';
import type { BiologicalMorphologyCues } from '@/lib/polyhedral-tessellation';
import type { PhenotypeWorld } from '@/lib/organism-phenotype';
import { organismExpression } from '@/lib/organism-expression';
import { organismDrawing } from '@/lib/organism-drawing';
import { EvolvedOrganism } from './EvolvedOrganism';
import { useMemo } from 'react';

/** One lineage as an irregular planar tiling of its parts, each structural system printed in this world's substrate motif. */
export function OrganismPlate({ node, nodes, upright = false, animate = false, budget = 110, className, seed, cues, world }: { world?: PhenotypeWorld | undefined; cues?: BiologicalMorphologyCues | undefined; seed?: number | undefined; node: EcologicalNode; nodes?: readonly EcologicalNode[] | undefined; upright?: boolean; animate?: boolean; ms?: number; budget?: number; className?: string }) {
  const drawing=useMemo(()=>{const e=world&&organismExpression(world,node.id);return e?organismDrawing(e):undefined;},[world,node]);
  if(drawing) return <EvolvedOrganism drawing={drawing} label={`${node.niche} lineage`} className={className} animate={animate} />;
  return <TiledSpecimen node={node} nodes={nodes ?? [node]} seed={seed ?? 0} upright={upright} animate={animate} budget={Math.min(budget, 90)} cues={cues} {...(className ? { className } : {})} />;
}
