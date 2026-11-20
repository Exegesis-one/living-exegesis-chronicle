import type { EcologicalNode } from './descent-types';
import { bodyParts, bodyBubbles } from './body-parts';
import { growCells } from './body-cells';
import { polyPath, voronoi } from './unified-substrate';
import { organismExpression } from './organism-expression';
import { organismDrawing } from './organism-drawing';
import type { PhenotypeWorld } from './organism-phenotype';

// Read-only illustration work: retain every inherited part, but never block resident controls.
let byId = new Map<string, EcologicalNode>();
const completed = new Set<string>();
let world: PhenotypeWorld | undefined;
self.onmessage = (event: MessageEvent<{ nodes?: EcologicalNode[]; ids?: string[]; world?: PhenotypeWorld }>) => {
  if(event.data.world) world=event.data.world;
  if (event.data.nodes) { byId = new Map(event.data.nodes.map(n => [n.id, n])); completed.clear(); }
  for (const id of event.data.ids ?? []) {
    if (completed.has(id)) continue;
    const node = byId.get(id); if (!node) continue;
    const expression=world&&organismExpression(world,id);
    if(expression) {completed.add(id);self.postMessage({id,cells:[],paths:[],drawing:organismDrawing(expression)});continue;}
    const parts = bodyParts(node, byId), cells = growCells(bodyBubbles(node, parts), parts, 36);
    const paths = cells.map((a, i) => {
      let poly = Array.from({ length: 8 }, (_, k) => ({ x: a.x + Math.cos(k * Math.PI / 4) * a.r * 1.3, y: a.y + Math.sin(k * Math.PI / 4) * a.r * 1.3 }));
      for (let j = 0; j < cells.length && poly.length; j++) {
        const b = cells[j]; if (j === i || !b || Math.hypot(b.x - a.x, b.y - a.y) > (a.r + b.r) * 1.3) continue;
        poly = voronoi([{ x: a.x, y: a.y }, { x: b.x, y: b.y }], poly)[0] ?? [];
      }
      return polyPath(poly);
    });
    completed.add(id); self.postMessage({ id, cells, paths });
  }
};