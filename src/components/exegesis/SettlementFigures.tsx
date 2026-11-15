import type { NativeCivilization } from '@/lib/native-civilization';
import { useMemo } from 'react';
import { attireOf, dwellingsOf, type Dwelling } from '@/lib/settlement-scene';
import { settlementTiles, plantOf, bodyFoam, type BodyCell } from '@/lib/extended-phenotype';
import { polyPath, shrink, type Pt } from '@/lib/unified-substrate';

/** One dwelling drawn as an isometric box with a roof that follows its material. */
export function House({ d, x, y, R }: { d: Dwelling; x: number; y: number; R: number }) {
  const w = d.w * R, h = d.h * R, cx = x + d.dx * R, cy = y + d.dy * R, k = w * 0.5;
  const walls = `M ${cx - w} ${cy} L ${cx} ${cy + k} L ${cx + w} ${cy} L ${cx + w} ${cy - h} L ${cx} ${cy - h + k} L ${cx - w} ${cy - h} Z`;
  const roof = d.roof === 'dome' ? `M ${cx - w} ${cy - h} Q ${cx} ${cy - h - w * 1.3} ${cx + w} ${cy - h} L ${cx} ${cy - h + k} Z`
    : d.roof === 'gable' ? `M ${cx - w * 1.1} ${cy - h} L ${cx} ${cy - h - w * 1.1} L ${cx + w * 1.1} ${cy - h} L ${cx} ${cy - h + k} Z`
    : `M ${cx - w} ${cy - h} L ${cx} ${cy - h - k} L ${cx + w} ${cy - h} L ${cx} ${cy - h + k} Z`;
  return <g data-material={d.material}><path d={walls} className={`settle-wall settle-${d.material}`} style={{ strokeWidth: R * 0.06 }} /><path d={`M ${cx} ${cy + k} L ${cx} ${cy - h + k}`} className="settle-edge" style={{ strokeWidth: R * 0.05 }} />
    <path d={roof} className={`settle-roof${d.workshop ? ' settle-workshop' : ''}`} style={{ strokeWidth: R * 0.06 }} />
    <rect x={cx + w * 0.2} y={cy - h * 0.55} width={w * 0.3} height={h * 0.5} className="settle-door" /></g>;
}

/** A resident at street level: stature and reach from genes, garment and carried tool from their own life. */
export function Person({ p, x, y, R, on }: { p: NativeCivilization['people'][number]; x: number; y: number; R: number; on: boolean }) {
  const a = attireOf(p), s = R * 0.55 * a.stature, head = s * 0.22, sw = R * 0.05;
  const body = { 'interlaced-vest': 'settle-vest', 'patterned-mantle': 'settle-mantle', 'torn-wrap': 'settle-wrap', 'plain-tunic': 'settle-tunic' }[a.garment];
  const hx = x + s * 0.35 * a.reach, hy = y - s * 0.75;
  return <g>
    <title>{a.why.join('; ')}</title>
    <path d={`M ${x - s * 0.12} ${y} L ${x - s * 0.08} ${y - s * 0.45} M ${x + s * 0.12} ${y} L ${x + s * 0.08} ${y - s * 0.45}`} className="settle-limb" style={{ strokeWidth: sw }} />
    <path d={a.garment === 'patterned-mantle' ? `M ${x - s * 0.3} ${y - s * 0.3} L ${x} ${y - s * 1.05} L ${x + s * 0.3} ${y - s * 0.3} Z` : a.garment === 'torn-wrap' ? `M ${x - s * 0.2} ${y - s * 0.4} L ${x - s * 0.16} ${y - s} L ${x + s * 0.16} ${y - s} L ${x + s * 0.22} ${y - s * 0.4} L ${x + s * 0.05} ${y - s * 0.5} L ${x - s * 0.05} ${y - s * 0.38} Z` : `M ${x - s * 0.2} ${y - s * 0.42} L ${x - s * 0.17} ${y - s} L ${x + s * 0.17} ${y - s} L ${x + s * 0.2} ${y - s * 0.42} Z`} className={`settle-garment ${body}`} style={{ strokeWidth: sw }} />
    {a.garment === 'interlaced-vest' && <path d={`M ${x - s * 0.17} ${y - s * 0.55} L ${x + s * 0.17} ${y - s * 0.85} M ${x - s * 0.17} ${y - s * 0.85} L ${x + s * 0.17} ${y - s * 0.55}`} className="settle-lace" style={{ strokeWidth: sw * 0.7 }} />}
    <path d={`M ${x + s * 0.17} ${y - s * 0.95} L ${hx} ${hy}`} className="settle-limb" style={{ strokeWidth: sw }} />
    {a.carried === 'probe' && <path d={`M ${hx} ${hy - s * 0.5} L ${hx} ${y + s * 0.05} M ${hx - s * 0.08} ${y + s * 0.05} L ${hx + s * 0.08} ${y + s * 0.05}`} className="settle-tool" style={{ strokeWidth: sw * 1.1 }} />}
    {a.carried === 'edge' && <path d={`M ${hx} ${hy} L ${hx + s * 0.25} ${hy + s * 0.12}`} className="settle-tool settle-edge-tool" style={{ strokeWidth: sw * 1.6 }} />}
    {a.carried === 'container' && <ellipse cx={x - s * 0.24} cy={y - s * 0.55} rx={s * 0.1} ry={s * 0.13} className="settle-pouch" style={{ strokeWidth: sw * 0.7 }} />}
    <circle cx={x} cy={y - s - head} r={head} className="settle-head" style={{ strokeWidth: sw }} />
    {a.scarred && <path d={`M ${x - s * 0.1} ${y - s * 0.7} l ${s * 0.15} ${s * 0.08}`} className="settle-scar" style={{ strokeWidth: sw * 0.8 }} />}
    {on && <circle cx={x} cy={y - s * 0.6} r={s * 0.9} className="world-person-halo" />}
  </g>;
}

const lift = (q: Pt[], x: number, y: number, R: number, z = 0) => q.map(a => ({ x: x + a.x * R, y: y + a.y * R * 0.58 - z }));

/** A body drawn as its own Voronoi foam (extended-phenotype.ts); garment cells take the resident's garment pigment. */
function Foam({ cells, x, y, s, garment, sw }: { cells: BodyCell[]; x: number; y: number; s: number; garment: string; sw: number }) {
  return <g>{cells.map((c, i) => <path key={i} d={polyPath(c.poly.map(a => ({ x: x + a.x * s, y: y + a.y * s })))} className={c.part === 'garment' ? `settle-garment ${garment}` : c.part === 'head' ? 'settle-head' : 'pheno-flesh'} style={{ strokeWidth: sw }} />)}</g>;
}

export function SettlementFigures({ world, siteId, x, y, R, time, ground, personId, onPerson }: { world: NativeCivilization; siteId: string; x: number; y: number; R: number; time: number; ground: { moist: number; elev: number; rock?: string }; personId?: string; onPerson?: (id: string) => void }) {
  const houses = dwellingsOf(world, siteId, ground), here = world.people.filter(p => p.siteId === siteId && p.diedAt === undefined);
  // One loop: door anchors -> footpath flux over Fibonacci/Voronoi tiles -> shelters, paths, plants.
  const tiles = useMemo(() => settlementTiles(`${siteId}:${world.descent.seed}`, houses.map(d => ({ x: d.dx, y: d.dy, h: d.h })), world.descent.pav, 4), [siteId, houses.length, world.descent.pav]);
  const sw = R * 0.04, items: { depth: number; el: React.ReactNode }[] = [];
  tiles.forEach((t, i) => {
    const top = lift(shrink(t.poly, 0.94), x, y, R, t.height * R), base = lift(shrink(t.poly, 0.94), x, y, R);
    if (t.role !== 'shelter') { items.push({ depth: -99, el: <path key={`t${i}`} d={polyPath(base)} className={`pheno-tile pheno-${t.role}`} style={{ strokeWidth: sw * 0.6 }} /> });
      if (t.role === 'plant') { const leaves = plantOf(t, 1); items.push({ depth: t.c.y, el: <g key={`p${i}`}>{leaves.map((l, k) => <circle key={k} cx={x + l.x * R} cy={y + l.y * R * 0.58 - k * R * 0.02} r={R * 0.045 * (1 - k / leaves.length * 0.5)} className="pheno-leaf" />)}</g> }); }
      return; }
    const d = houses[t.anchor ?? 0], walls = base.map((a, k) => { const b = base[(k + 1) % base.length]!, ta = top[k]!, tb = top[(k + 1) % top.length]!; return b.y + a.y > 2 * y + (t.c.y * R * 0.58) * 2 - 1e9 ? `M ${a.x} ${a.y} L ${b.x} ${b.y} L ${tb.x} ${tb.y} L ${ta.x} ${ta.y} Z` : ''; }).join(' ');
    items.push({ depth: t.c.y, el: <g key={`h${i}`} data-material={d?.material}><path d={walls} className={`settle-wall settle-${d?.material ?? 'clay'}`} style={{ strokeWidth: sw }} /><path d={polyPath(top)} className={`settle-roof${d?.workshop ? ' settle-workshop' : ''}`} style={{ strokeWidth: sw }} /></g> });
  });
  const quiet = tiles.filter(t => t.role === 'plant');
  quiet.slice(0, Math.min(3, Math.floor(quiet.length / 5))).forEach((t, i) => { const gx = x + t.c.x * R + Math.sin(time * 0.05 + i) * R * 0.2, gy = y + t.c.y * R * 0.58;
    items.push({ depth: t.c.y + 0.01, el: <g key={`a${i}`}><Foam cells={bodyFoam(`${siteId}:beast${i}`, false)} x={gx} y={gy} s={R * 0.45} garment="" sw={sw * 0.6} /></g> }); });
  here.forEach((p, i) => { const a = attireOf(p), ang = (i / Math.max(1, here.length)) * Math.PI * 2 + time * 0.04, px = x + Math.cos(ang) * R * 2.2, py = y + Math.sin(ang) * R * 1.3, s = R * 0.6;
    const g = { 'interlaced-vest': 'settle-vest', 'patterned-mantle': 'settle-mantle', 'torn-wrap': 'settle-wrap', 'plain-tunic': 'settle-tunic' }[a.garment], hx = px + s * 0.3 * a.reach, hy = py - s * 0.75;
    items.push({ depth: (py - y) / (R * 0.58), el: <g key={p.id} {...(onPerson ? { style: { cursor: 'pointer' }, role: 'button', onClick: () => onPerson(p.id) } : {})}><title>{a.why.join('; ')}</title>
      <Foam cells={bodyFoam(p.id, true, a.stature)} x={px} y={py} s={s} garment={g} sw={sw * 0.7} />
      {a.carried === 'probe' && <path d={`M ${hx} ${hy - s * 0.5} L ${hx} ${py + s * 0.05}`} className="settle-tool" style={{ strokeWidth: sw * 1.2 }} />}
      {a.carried === 'edge' && <path d={`M ${hx} ${hy} L ${hx + s * 0.25} ${hy + s * 0.12}`} className="settle-tool settle-edge-tool" style={{ strokeWidth: sw * 1.6 }} />}
      {a.carried === 'container' && <ellipse cx={px - s * 0.24} cy={py - s * 0.55} rx={s * 0.1} ry={s * 0.13} className="settle-pouch" style={{ strokeWidth: sw * 0.7 }} />}
      {a.scarred && <path d={`M ${px - s * 0.1} ${py - s * 0.7} l ${s * 0.15} ${s * 0.08}`} className="settle-scar" style={{ strokeWidth: sw }} />}
      {personId === p.id && <circle cx={px} cy={py - s * 0.6} r={s * 0.9} className="world-person-halo" />}</g> }); });
  items.sort((a, b) => a.depth - b.depth);
  return <g className="settlement">{items.map(i => i.el)}</g>;
}
