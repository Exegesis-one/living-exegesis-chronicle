// Illustrations of lineages, drawn from their traits and genes, on a -50..50 square. Not Earth taxa:
// a maker is a stalk with as many branches as its branching, leaves as large as its harvest, and
// small round bodies in the leaves when it carries a captured maker module; an eater is a body with
// as many limbs as its mobility, eyes as its sensing, a mouth as its ingestion and arms as its
// manipulation; a recycler is a spreading mat with spore stalks; a microbe is a cell with beads for
// genes. Deterministic in the lineage. Visual only.
import type { EcologicalNode } from './descent-types';
import { hash } from './library';
import { lineageColor } from './world-palette';
import type { PhenotypeWorld } from './organism-phenotype';
import { organismExpression } from './organism-expression';
import { organismDrawing } from './organism-drawing';

export type Shape = { t: 'path'; d: string; fill?: string; stroke?: string; w?: number } | { t: 'circle'; cx: number; cy: number; r: number; fill?: string; stroke?: string; w?: number };
const f = (x: number) => x.toFixed(1);

export function organismArt(n: EcologicalNode, world?: PhenotypeWorld): Shape[] {
  const e=world&&organismExpression(world,n.id);
  if(e) return organismDrawing(e).cuts.map(c=>({t:'path',d:c.d,fill:c.ink==='eye'?'var(--ink)':'var(--organism-body, var(--indigo))',stroke:'var(--ink)',w:.38}));
  const t = n.traits, col = lineageColor(n), h = hash(`art:${n.id}`), out: Shape[] = [];
  const captured = n.genome?.some(g => g.origin.startsWith('capture')) ?? false, genes = n.genome?.length ?? Math.round(8 + t.size * 6);
  const wob = (k: number) => (((h >>> (k % 24)) & 15) - 7.5) / 7.5;
  if (n.niche === 'harvester') {
    const stalkH = 22 + t.size * 24, arms = 1 + Math.round(t.branching * 4), leaf = 6 + t.harvest * 12;
    out.push({ t: 'path', d: `M 0 46 Q ${f(wob(1) * 6)} ${f(46 - stalkH / 2)} 0 ${f(46 - stalkH)}`, stroke: col.stroke, w: 2.4 });
    for (let k = 0; k < arms; k++) {
      const y = 46 - stalkH * (0.25 + 0.7 * (k + 1) / (arms + 1)), side = k % 2 ? 1 : -1, len = leaf * (0.8 + 0.4 * ((k + 2) % 3) / 2);
      out.push({ t: 'path', d: `M 0 ${f(y)} Q ${f(side * len * 0.6)} ${f(y - len * 0.7)} ${f(side * len)} ${f(y - len * 0.2)} Q ${f(side * len * 0.5)} ${f(y + len * 0.1)} 0 ${f(y)} Z`, fill: col.fill, stroke: col.stroke, w: 1.2 });
      if (captured) out.push({ t: 'circle', cx: side * len * 0.55, cy: y - len * 0.25, r: 1.6, fill: col.stroke });
    }
    out.push({ t: 'path', d: `M 0 ${f(46 - stalkH)} q -4 -6 0 -${f(6 + leaf * 0.4)} q 4 6 0 ${f(6 + leaf * 0.4)} Z`, fill: col.fill, stroke: col.stroke, w: 1.2 });
    out.push({ t: 'path', d: `M -10 46 L 10 46 M -5 48 L 5 48`, stroke: col.stroke, w: 1.2 });
  } else if (n.niche === 'ingestor') {
    const bw = 12 + t.size * 14 + t.cohesion * 6, bh = 8 + t.size * 8, legs = Math.round(t.mobility * 6), eyes = Math.round(t.sensing * 3), arms = Math.round(t.manipulation * 3), segs = 1 + Math.round(t.cohesion * 2);
    for (let s = 0; s < segs; s++) out.push({ t: 'path', d: `M ${f(-bw + s * 2 * bw / segs)} 0 a ${f(bw / segs)} ${f(bh)} 0 1 1 ${f(2 * bw / segs)} 0 a ${f(bw / segs)} ${f(bh)} 0 1 1 ${f(-2 * bw / segs)} 0 Z`, fill: col.fill, stroke: col.stroke, w: 1.4 });
    for (let k = 0; k < legs; k++) { const x = -bw * 0.7 + (1.4 * bw * k) / Math.max(1, legs - 1); out.push({ t: 'path', d: `M ${f(x)} ${f(bh * 0.8)} l ${f(wob(k) * 3)} ${f(8 + t.mobility * 8)}`, stroke: col.stroke, w: 1.6 }); }
    for (let k = 0; k < arms; k++) out.push({ t: 'path', d: `M ${f(bw * 0.7)} ${f(-bh * 0.2 + k * 3)} l ${f(7 + k * 2)} ${f(-4 + k * 3)} l 3 -2`, stroke: col.stroke, w: 1.3 });
    for (let k = 0; k < eyes; k++) out.push({ t: 'circle', cx: -bw + 4 + k * 4, cy: -bh * 0.35, r: 1.7, fill: '#fff', stroke: col.stroke, w: 0.8 });
    if (t.ingestion > 0.3) out.push({ t: 'path', d: `M ${f(-bw - 1)} 0 l -${f(3 + t.ingestion * 5)} -3 M ${f(-bw - 1)} 0 l -${f(3 + t.ingestion * 5)} 3`, stroke: col.stroke, w: 1.6 });
  } else if (n.niche === 'recycler') {
    for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2 + wob(k) * 0.3, r1 = 14 + t.size * 14 + wob(k + 3) * 4; out.push({ t: 'path', d: `M 0 6 Q ${f(Math.cos(a) * r1 * 0.5)} ${f(6 + Math.sin(a) * r1 * 0.3 - 4)} ${f(Math.cos(a) * r1)} ${f(6 + Math.sin(a) * r1 * 0.5)}`, stroke: col.stroke, w: 1.1 }); }
    for (let k = 0; k < 3 + Math.round(genes / 8); k++) out.push({ t: 'path', d: `M ${f(-14 + k * 7)} 8 l ${f(wob(k))} -${f(6 + (k % 3) * 3)}`, stroke: col.stroke, w: 1.2 }), out.push({ t: 'circle', cx: -14 + k * 7 + wob(k), cy: 8 - (6 + (k % 3) * 3), r: 1.7, fill: col.stroke });
  } else {
    out.push({ t: 'circle', cx: 0, cy: 0, r: 18 + t.flexibility * 6, fill: col.fill, stroke: col.stroke, w: 1.6 });
    out.push({ t: 'circle', cx: wob(2) * 5, cy: wob(5) * 5, r: 5, stroke: col.stroke, w: 1.1 });
    for (let k = 0; k < Math.min(14, genes); k++) { const a = (k / Math.min(14, genes)) * Math.PI * 2; out.push({ t: 'circle', cx: Math.cos(a) * 11, cy: Math.sin(a) * 11, r: 1.1, fill: col.stroke }); }
  }
  return out;
}
