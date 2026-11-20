import type { EcologicalNode } from '@/lib/descent-types';
import { TiledSpecimen } from './TiledSpecimen';
import type { PhenotypeWorld } from '@/lib/organism-phenotype';
import { organismExpression } from '@/lib/organism-expression';
import { organismDrawing } from '@/lib/organism-drawing';
import { EvolvedOrganism } from './EvolvedOrganism';
import { useMemo } from 'react';

/** One bounded plate: inherited parts as shared-edge cells; ornament follows the world's substrate and adds no anatomy. */
export function WoodblockSpecimen({ node, nodes, name, seed = 0, world }: { node: EcologicalNode; nodes: readonly EcologicalNode[]; name: string; seed?: number; world?: PhenotypeWorld }) {
  const drawing=useMemo(()=>{const e=world&&organismExpression(world,node.id);return e?organismDrawing(e):undefined;},[world,node]);
  if(drawing) return <EvolvedOrganism drawing={drawing} label={`Illustration of ${name}`} className="aspect-square w-full max-w-[480px]" />;
  return <TiledSpecimen node={node} nodes={nodes} seed={seed} budget={160} animate className="aspect-square w-full max-w-[480px]" label={`Illustration of ${name}`} />;
}
