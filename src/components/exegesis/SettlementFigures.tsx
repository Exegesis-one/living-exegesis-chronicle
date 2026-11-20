import type { NativeCivilization } from '@/lib/native-civilization';
import { useMemo } from 'react';
import { attireOf, dwellingsOf } from '@/lib/settlement-scene';
import { settlementTiles, plantOf, bodyFoam, type BodyCell } from '@/lib/extended-phenotype';
import { polyPath, shrink, type Pt } from '@/lib/unified-substrate';
import { nativePortraitOf } from '@/lib/native-portrait';

const lift = (q: Pt[], x: number, y: number, R: number, z = 0) => q.map(a => ({ x: x + a.x * R, y: y + a.y * R * 0.58 - z }));

/** A body drawn as its own Voronoi foam (extended-phenotype.ts); garment cells take the resident's garment pigment. */
function Foam({ cells, x, y, s, garment, sw }: { cells: BodyCell[]; x: number; y: number; s: number; garment: string; sw: number }) {
  return <g>{cells.map((c, i) => <path key={i} d={polyPath(c.poly.map(a => ({ x: x + a.x * s, y: y + a.y * s })))} className={c.part === 'garment' ? `settle-garment ${garment}` : c.part === 'head' ? 'settle-head' : 'pheno-flesh'} style={{ strokeWidth: sw }} />)}</g>;
}

export function SettlementFigures({ world, siteId, x, y, R, time, ground, personId, onPerson, boundary, groundCellId, pid, growth = 1 }: { world: NativeCivilization; siteId: string; x: number; y: number; R: number; time: number; ground: { moist: number; elev: number; rock?: string }; personId?: string; onPerson?: (id: string) => void; boundary?: Pt[]; groundCellId?: number; pid?: string; growth?: number }) {
  const houses = dwellingsOf(world, siteId, ground), here = world.people.filter(p => p.siteId === siteId && p.diedAt === undefined);
  const portraits = useMemo(() => new Map(world.people.filter(p => p.siteId === siteId && p.diedAt === undefined).map(p => [p.id, nativePortraitOf(world, p)])), [world, siteId]);
  // One loop: door anchors -> footpath flux over Fibonacci/Voronoi tiles -> shelters, paths, plants.
  const boundaryKey = JSON.stringify(boundary);
  const houseKey = JSON.stringify(houses);
  const tiles = useMemo(() => settlementTiles(`${siteId}:${world.descent.seed}`, houses.map(d => ({ x: d.dx, y: d.dy, h: d.h })), world.descent.pav, 4, 70, boundary), [siteId, houseKey, world.descent.seed, world.descent.pav, boundaryKey]);
  const sw = R * 0.04, items: { depth: number; el: React.ReactNode }[] = [];
  // Emergence order: tiles nearest the hearth first; each shelter rises from its footprint.
  const order = useMemo(() => new Map(tiles.map((tile, i) => ({ tile, i })).sort((a, b) => Math.hypot(a.tile.c.x, a.tile.c.y) - Math.hypot(b.tile.c.x, b.tile.c.y)).map(({ i }, r) => [i, r / Math.max(1, tiles.length)])), [tiles]);
  tiles.forEach((t0, i) => {
    const local = Math.max(0, Math.min(1, (growth * 1.25 - (order.get(i) ?? 0) * 0.9) / 0.35)); if (local <= 0) return;
    const t = { ...t0, height: t0.height * local };
    const top = lift(shrink(t.poly, 0.94), x, y, R, t.height * R), base = lift(shrink(t.poly, 0.94), x, y, R);
    if (t.role !== 'shelter') { items.push({ depth: -99, el: <path key={`t${i}`} d={polyPath(base)} className={`pheno-tile pheno-${t.role}`} style={{ strokeWidth: sw * 0.6 }} /> });
      if (t.role === 'plant') { const leaves = plantOf(t, 1); items.push({ depth: t.c.y, el: <g key={`p${i}`}>{leaves.map((l, k) => <path key={k} d={polyPath([{x:x+l.x*R-R*.04,y:y+l.y*R*.58},{x:x+l.x*R,y:y+l.y*R*.58-R*.1},{x:x+l.x*R+R*.04,y:y+l.y*R*.58},{x:x+l.x*R,y:y+l.y*R*.58+R*.03}])} className="pheno-leaf" />)}</g> }); }
      return; }
    const d = houses[t.anchor ?? 0], walls = base.map((a, k) => { const b = base[(k + 1) % base.length], ta = top[k], tb = top[(k + 1) % top.length]; if (!b || !ta || !tb) return ""; return b.y + a.y > 2 * y + (t.c.y * R * 0.58) * 2 - 1e9 ? `M ${a.x} ${a.y} L ${b.x} ${b.y} L ${tb.x} ${tb.y} L ${ta.x} ${ta.y} Z` : ''; }).join(' ');
    const roof = d?.roof === 'flat' ? top : lift(shrink(t.poly, d?.roof === 'dome' ? .58 : .4), x, y, R, (t.height + .3) * R);
    items.push({ depth: t.c.y, el: <g key={`h${i}`} data-material={d?.material}><path d={walls} className={`settle-wall settle-${d?.material ?? 'clay'}`} style={{ strokeWidth: sw }} />{d?.roof !== 'none' && <>{top.map((a,k)=>{ const b=top[(k+1)%top.length], ra=roof[k], rb=roof[(k+1)%roof.length]; return b && ra && rb ? <path key={k} d={polyPath([a,b,rb,ra])} className="settle-roof-facet" opacity={.35+(k%3)*.15} strokeWidth={sw*.6} /> : null; })}<path d={polyPath(roof)} className={`settle-roof${d?.workshop ? ' settle-workshop' : ''}`} style={{ strokeWidth: sw }} />{pid && <path d={polyPath(roof)} fill={`url(#${pid}-support)`} opacity={.45} />}</>}<path d={`M${x+t.c.x*R} ${y+t.c.y*R*.58} v${-t.height*R*.5}`} className="settle-doorway" strokeWidth={sw*3} /></g> });
  });
  const quiet = tiles.filter(t => t.role === 'plant');
  quiet.slice(0, growth < 0.6 ? 0 : Math.min(3, Math.floor(quiet.length / 5))).forEach((t, i) => { const gx = x + t.c.x * R + Math.sin(time * 0.05 + i) * R * 0.2, gy = y + t.c.y * R * 0.58;
    items.push({ depth: t.c.y + 0.01, el: <g key={`a${i}`}><Foam cells={bodyFoam(`${siteId}:beast${i}`, false)} x={gx} y={gy} s={R * 0.45} garment="" sw={sw * 0.6} /></g> }); });
  here.slice(0, Math.ceil(here.length * Math.max(0, (growth - 0.3) / 0.7))).forEach((p, i) => { const a = attireOf(p), ang = (i / Math.max(1, here.length)) * Math.PI * 2 + time * 0.04, px = x + Math.cos(ang) * R * 2.2, py = y + Math.sin(ang) * R * 1.3, s = R * 0.6;
    const g = { 'interlaced-vest': 'settle-vest', 'patterned-mantle': 'settle-mantle', 'torn-wrap': 'settle-wrap', 'plain-tunic': 'settle-tunic' }[a.garment], hx = px + s * 0.3 * a.reach, hy = py - s * 0.75;
    items.push({ depth: (py - y) / (R * 0.58), el: <g key={p.id} {...(onPerson ? { style: { cursor: 'pointer' }, role: 'button', tabIndex: 0, 'aria-label': p.name, onKeyDown: (e: React.KeyboardEvent) => { if(e.key === 'Enter' || e.key === ' ') {e.preventDefault(); onPerson(p.id);} }, onClick: () => onPerson(p.id) } : {})}><title>{a.why.join('; ')}</title>
      <g data-reproductive-person={p.id}>{portraits.get(p.id)?.parts.map(part => <path key={part.name} data-part={part.name} d={polyPath(part.poly.map(q => ({x:px+q.x*s/175,y:py+(q.y-135)*s/175})))} className={part.name === 'garment' ? `settle-garment ${g}` : 'pheno-flesh'} strokeWidth={sw*.7} />)}</g>
      {a.carried === 'probe' && <path d={`M ${hx} ${hy - s * 0.5} L ${hx} ${py + s * 0.05}`} className="settle-tool" style={{ strokeWidth: sw * 1.2 }} />}
      {a.carried === 'edge' && <path d={`M ${hx} ${hy} L ${hx + s * 0.25} ${hy + s * 0.12}`} className="settle-tool settle-edge-tool" style={{ strokeWidth: sw * 1.6 }} />}
      {a.carried === 'container' && <path d={`M${px-s*.34} ${py-s*.68} l${s*.2} 0 ${s*.03} ${s*.26} -${s*.22} 0Z`} className="settle-pouch" strokeWidth={sw*.7} />}
      {a.scarred && <path d={`M ${px - s * 0.1} ${py - s * 0.7} l ${s * 0.15} ${s * 0.08}`} className="settle-scar" style={{ strokeWidth: sw }} />}
      {personId === p.id && <path d={`M${px-s*.6} ${py+.1*s} h${s*1.2}`} className="world-person-halo" />}</g> }); });
  items.sort((a, b) => a.depth - b.depth);
  return <g className="settlement" data-settlement-cell={groundCellId}>{items.map(i => i.el)}</g>;
}
