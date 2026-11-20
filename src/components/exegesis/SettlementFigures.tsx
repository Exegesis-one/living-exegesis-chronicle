import type { NativeCivilization } from '@/lib/native-civilization';
import { useMemo } from 'react';
import { dwellingsOf } from '@/lib/settlement-scene';
import { settlementTiles } from '@/lib/extended-phenotype';
import { polyPath, shrink, type Pt } from '@/lib/unified-substrate';
import { personPlateOf } from '@/lib/native-person-plate';
import { looksOf } from '@/lib/native-appearance';
import { NativePrintFigure } from './NativePrintFigure';
import { nativeConcepts } from '@/lib/native-civilization';
import { organismExpression } from '@/lib/organism-expression';
import { organismDrawing } from '@/lib/organism-drawing';
import { OrganismCuts } from './EvolvedOrganism';

const lift = (q: Pt[], x: number, y: number, R: number, z = 0) => q.map(a => ({ x: x + a.x * R, y: y + a.y * R * 0.58 - z }));

export function SettlementFigures({ world, siteId, x, y, R, time, ground, personId, onPerson, boundary, groundCellId, pid, growth = 1 }: { world: NativeCivilization; siteId: string; x: number; y: number; R: number; time: number; ground: { moist: number; elev: number; rock?: string }; personId?: string; onPerson?: (id: string) => void; boundary?: Pt[]; groundCellId?: number; pid?: string; growth?: number }) {
  const houses = dwellingsOf(world, siteId, ground), here = world.people.filter(p => p.siteId === siteId && p.diedAt === undefined);
  const portraits = useMemo(() => { const looks = looksOf(world); return new Map(world.people.filter(p => p.siteId === siteId && p.diedAt === undefined).map(p => [p.id, personPlateOf(world, p, looks.get(p.id))])); }, [world, siteId]);
  const organisms=useMemo(()=>{const site=world.sites.find(s=>s.id===siteId),ids=new Set([...nativeConcepts(world).values()].filter(c=>c.kind==='organism'&&(c.siteIds.includes(siteId)||c.siteIds.includes(site?.ecologyId??''))).map(c=>c.id));return world.descent.radiation.nodes.filter(n=>ids.has(n.id)&&n.extinctAt===undefined&&n.id!==world.descent.radiation.sapientId).flatMap(n=>{const e=organismExpression(world,n.id);return e?[{n,d:organismDrawing(e)}]:[];});},[world,siteId]);
  const plants=organisms.filter(o=>o.n.niche==='harvester'),animals=organisms.filter(o=>o.n.niche==='ingestor');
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
      if (t.role === 'plant') { const plant=plants[i%Math.max(1,plants.length)];if(plant) items.push({depth:t.c.y,el:<g key={`p${i}`} transform={`translate(${x+t.c.x*R} ${y+t.c.y*R*.58}) scale(${R*.025}) translate(0 -46)`}><OrganismCuts drawing={plant.d}/></g>}); }
      return; }
    const d = houses[t.anchor ?? 0], walls = base.map((a, k) => { const b = base[(k + 1) % base.length], ta = top[k], tb = top[(k + 1) % top.length]; if (!b || !ta || !tb) return ""; return b.y + a.y > 2 * y + (t.c.y * R * 0.58) * 2 - 1e9 ? `M ${a.x} ${a.y} L ${b.x} ${b.y} L ${tb.x} ${tb.y} L ${ta.x} ${ta.y} Z` : ''; }).join(' ');
    const roof = d?.roof === 'flat' ? top : lift(shrink(t.poly, d?.roof === 'dome' ? .58 : .4), x, y, R, (t.height + .3) * R);
    items.push({ depth: t.c.y, el: <g key={`h${i}`} data-material={d?.material}><path d={walls} className={`settle-wall settle-${d?.material ?? 'clay'}`} style={{ strokeWidth: sw }} />{d?.roof !== 'none' && <>{top.map((a,k)=>{ const b=top[(k+1)%top.length], ra=roof[k], rb=roof[(k+1)%roof.length]; return b && ra && rb ? <path key={k} d={polyPath([a,b,rb,ra])} className="settle-roof-facet" opacity={.35+(k%3)*.15} strokeWidth={sw*.6} /> : null; })}<path d={polyPath(roof)} className={`settle-roof${d?.workshop ? ' settle-workshop' : ''}`} style={{ strokeWidth: sw }} />{pid && <path d={polyPath(roof)} fill={`url(#${pid}-support)`} opacity={.45} />}</>}<path d={`M${x+t.c.x*R} ${y+t.c.y*R*.58} v${-t.height*R*.5}`} className="settle-doorway" strokeWidth={sw*3} /></g> });
  });
  const quiet = tiles.filter(t => t.role === 'plant');
  quiet.slice(0, growth < 0.6 ? 0 : Math.min(3,animals.length,Math.floor(quiet.length / 5))).forEach((t, i) => { const gx = x + t.c.x * R + Math.sin(time * 0.05 + i) * R * 0.2, gy = y + t.c.y * R * 0.58,animal=animals[i];if(!animal)return;
    items.push({ depth: t.c.y + 0.01, el: <g key={`a${i}`} transform={`translate(${gx} ${gy}) scale(${R*.025}) translate(0 -24)`}><OrganismCuts drawing={animal.d}/></g> }); });
  here.slice(0, Math.ceil(here.length * Math.max(0, (growth - 0.3) / 0.7))).forEach((p, i) => { const ang = (i / Math.max(1, here.length)) * Math.PI * 2 + time * 0.04, px = x + Math.cos(ang) * R * 2.2, py = y + Math.sin(ang) * R * 1.3, s = R * 0.6;
    items.push({ depth: (py - y) / (R * 0.58), el: <g key={p.id} {...(onPerson ? { style: { cursor: 'pointer' }, role: 'button', tabIndex: 0, 'aria-label': p.name, onKeyDown: (e: React.KeyboardEvent) => { if(e.key === 'Enter' || e.key === ' ') {e.preventDefault(); onPerson(p.id);} }, onClick: () => onPerson(p.id) } : {})}><title>{p.name}</title>
      <g data-reproductive-person={p.id}><NativePrintFigure plate={portraits.get(p.id)} x={px} y={py} size={s} /></g>
      {personId === p.id && <path d={`M${px-s*.6} ${py+.1*s} h${s*1.2}`} className="world-person-halo" />}</g> }); });
  items.sort((a, b) => a.depth - b.depth);
  return <g className="settlement" data-settlement-cell={groundCellId}>{items.map(i => i.el)}</g>;
}
