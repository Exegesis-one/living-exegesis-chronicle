import type { EcologicalNode } from '@/lib/descent-types';
import { TiledSpecimen } from './TiledSpecimen';

/** One bounded plate: inherited parts as shared-edge cells; ornament follows the world's substrate and adds no anatomy. */
export function WoodblockSpecimen({ node, nodes, name, seed = 0 }: { node: EcologicalNode; nodes: readonly EcologicalNode[]; name: string; seed?: number }) {
  return <TiledSpecimen node={node} nodes={nodes} seed={seed} budget={160} animate className="aspect-square w-full max-w-[480px]" label={`Illustration of ${name}`} />;
}
