import { useId, useMemo } from 'react';
import { bodyBubbles, bodyParts } from '@/lib/body-parts';
import type { EcologicalNode } from '@/lib/descent-types';

/** One bounded SVG plate. Geometry follows inherited chunks; print patterns add no anatomy. */
export function WoodblockSpecimen({ node, nodes, name }: { node: EcologicalNode; nodes: readonly EcologicalNode[]; name: string }) {
  const uid = useId().replace(/:/g, '');
  const { bubbles, bounds } = useMemo(() => {
    const parts = bodyParts(node, new Map(nodes.map(n => [n.id, n])));
    const bubbles = bodyBubbles(node, parts);
    const minX = Math.min(-25, ...bubbles.map(b => b.x - b.r)), maxX = Math.max(25, ...bubbles.map(b => b.x + b.r));
    const minY = Math.min(-25, ...bubbles.map(b => b.y - b.r)), maxY = Math.max(25, ...bubbles.map(b => b.y + b.r));
    const side = Math.max(maxX - minX, maxY - minY) + 20;
    return { bubbles, bounds: `${(minX + maxX - side) / 2} ${(minY + maxY - side) / 2} ${side} ${side}` };
  }, [node, nodes]);
  const solid = `${uid}-solid`, seigaiha = `${uid}-waves`, hemp = `${uid}-hemp`, grain = `${uid}-grain`;
  const shapes = bubbles.filter(b => !b.inner);
  return <svg viewBox={bounds} role="img" aria-label={`Woodblock illustration of ${name}`} className="aspect-square w-full max-w-[480px] text-ink">
    <defs>
      <pattern id={seigaiha} width="8" height="5" patternUnits="userSpaceOnUse"><path d="M-4 5a4 4 0 0 1 8 0M4 5a4 4 0 0 1 8 0M-2 5a2 2 0 0 1 4 0M6 5a2 2 0 0 1 4 0" fill="none" className="stroke-indigo" strokeWidth=".35" /></pattern>
      <pattern id={hemp} width="8" height="7" patternUnits="userSpaceOnUse"><path d="M0 0L4 3.5L8 0M0 7L4 3.5L8 7M4 0V7M0 3.5H8" fill="none" className="stroke-ink" strokeWidth=".3" /></pattern>
      <pattern id={grain} width="17" height="9" patternUnits="userSpaceOnUse"><path d="M0 2q5 -1 17 0M0 7q9 1 17 0" fill="none" className="stroke-ink" strokeWidth=".18" opacity=".25" /></pattern>
      <g id={solid}>{shapes.map((b, i) => <circle key={i} cx={b.x} cy={b.y} r={b.r} />)}</g>
      <clipPath id={`${uid}-clip`}>{shapes.map((b, i) => <circle key={i} cx={b.x} cy={b.y} r={b.r} />)}</clipPath>
    </defs>
    {/* Outline as a single print pass, then flat pigment: internal cell seams disappear. */}
    <use href={`#${solid}`} className="fill-ink stroke-ink" strokeWidth="1.6" strokeLinejoin="round" />
    <use href={`#${solid}`} className="fill-paper-deep" />
    <g clipPath={`url(#${uid}-clip)`}>
      {shapes.map((b, i) => <circle key={i} cx={b.x} cy={b.y} r={b.r} fill={`url(#${['leaf', 'lobe', 'crown', 'envelope'].includes(b.kind) ? seigaiha : hemp})`} />)}
      <use href={`#${solid}`} transform="translate(.45 .25)" className="fill-indigo" opacity=".08" />
      <use href={`#${solid}`} fill={`url(#${grain})`} />
    </g>
    {bubbles.filter(b => b.inner && ['eye', 'mouth', 'module'].includes(b.kind)).map((b, i) => <circle key={i} cx={b.x} cy={b.y} r={b.r} className={b.kind === 'eye' ? 'fill-paper stroke-ink' : 'fill-vermilion stroke-ink'} strokeWidth=".5" />)}
  </svg>;
}