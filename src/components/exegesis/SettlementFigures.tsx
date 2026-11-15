import type { NativeCivilization } from '@/lib/native-civilization';
import { attireOf, dwellingsOf, type Dwelling } from '@/lib/settlement-scene';

/** One dwelling drawn as an isometric box with a roof that follows its material. */
function House({ d, x, y, R }: { d: Dwelling; x: number; y: number; R: number }) {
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
function Person({ p, x, y, R, on }: { p: NativeCivilization['people'][number]; x: number; y: number; R: number; on: boolean }) {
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

export function SettlementFigures({ world, siteId, x, y, R, time, ground, personId, onPerson }: { world: NativeCivilization; siteId: string; x: number; y: number; R: number; time: number; ground: { moist: number; elev: number; rock?: string }; personId?: string; onPerson?: (id: string) => void }) {
  const houses = dwellingsOf(world, siteId, ground), here = world.people.filter(p => p.siteId === siteId && p.diedAt === undefined);
  const items = [
    ...houses.map(d => ({ key: d.id, depth: d.dy, el: <House key={d.id} d={d} x={x} y={y} R={R} /> })),
    ...here.map((p, i) => { const a = (i / Math.max(1, here.length)) * Math.PI * 2 + time * 0.04, px = x + Math.cos(a) * R * 2.6, py = y + Math.sin(a) * R * 1.7;
      return { key: p.id, depth: (py - y) / R, el: <g key={p.id} {...(onPerson ? { style: { cursor: 'pointer' }, role: 'button', onClick: () => onPerson(p.id) } : {})}><Person p={p} x={px} y={py} R={R} on={personId === p.id} /></g> }; }),
  ].sort((a, b) => a.depth - b.depth);
  return <g className="settlement">{items.map(i => i.el)}</g>;
}
