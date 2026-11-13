import { useMemo } from 'react';
import { hash } from '@/lib/library';
import type { NativeCivilization, NativeConcept } from '@/lib/native-civilization';

// A 2.5D isometric slab of the recorded world. Pure projection of saved sites, people and contacts:
// heights are a display posit (seeded relief raised under each site), strata colours read the
// world's own planetary fields. Nothing here is saved or used as evidence.
const N = 12, TW = 64, TH = 32, ZH = 26, OX = 500, OY = 140;
const iso = (gx: number, gy: number, z: number) => ({ x: OX + (gx - gy) * TW / 2, y: OY + (gx + gy) * TH / 2 - z * ZH });
const pts = (p: { x: number; y: number }[]) => p.map(q => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(' ');

export function NativeDiorama({ world, personId, concepts, label, onPerson, onRecord }: {
  world: NativeCivilization; personId: string; concepts: Map<string, NativeConcept>; label: (t: string) => string;
  onPerson: (id: string) => void; onRecord: (id: string) => void;
}) {
  const pav = world.descent.pav, seed = world.descent.seed;
  const layout = useMemo(() => {
    const xs = world.sites.map(s => s.x), ys = world.sites.map(s => s.y);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const sites = world.sites.map(s => ({ s, gx: 1.5 + ((s.x - x0) / Math.max(1, x1 - x0)) * (N - 4), gy: 1.5 + ((s.y - y0) / Math.max(1, y1 - y0)) * (N - 4) }));
    const height = (gx: number, gy: number) => {
      let z = ((hash(`${seed}:dio:${gx}:${gy}`) % 1000) / 1000) * 0.5;
      for (const p of sites) z += 1.2 * Math.exp(-((gx - p.gx) ** 2 + (gy - p.gy) ** 2) / 3);
      return Math.round(z * 2) / 2;
    };
    const tiles: { gx: number; gy: number; z: number }[] = [];
    for (let gx = 0; gx < N; gx++) for (let gy = 0; gy < N; gy++) tiles.push({ gx, gy, z: height(gx, gy) });
    const zAt = (gx: number, gy: number) => tiles[Math.min(N - 1, Math.max(0, Math.floor(gx))) * N + Math.min(N - 1, Math.max(0, Math.floor(gy)))]?.z ?? 0;
    const counts = new Map<string, number>();
    for (const e of world.episodes) {
      const from = world.people.find(p => p.id === e.actor)?.siteId;
      if (e.visitSiteId && from && e.visitSiteId !== from) { const k = [from, e.visitSiteId].sort().join('|'); counts.set(k, (counts.get(k) ?? 0) + 1); }
    }
    return { sites, tiles, zAt, counts, maxPath: Math.max(1, ...counts.values()) };
  }, [world, seed]);
  const ground = (siteId: string) => [...concepts.values()].find(c => c.kind === 'ground' && c.siteIds.includes(siteId));
  // Painter's algorithm: everything sorted by gx+gy so nearer tiles, props and people draw last.
  type Item = { depth: number; key: string; el: React.ReactNode };
  const items: Item[] = layout.tiles.map(t => {
    const a = iso(t.gx, t.gy, t.z), b = iso(t.gx + 1, t.gy, t.z), c = iso(t.gx + 1, t.gy + 1, t.z), d = iso(t.gx, t.gy + 1, t.z);
    const wet = t.z < 0.5;
    return { depth: t.gx + t.gy, key: `t${t.gx}:${t.gy}`, el: <g key={`t${t.gx}:${t.gy}`}>
      <polygon points={pts([d, c, iso(t.gx + 1, t.gy + 1, -1), iso(t.gx, t.gy + 1, -1)])} className="dio-side-l" />
      <polygon points={pts([b, c, iso(t.gx + 1, t.gy + 1, -1), iso(t.gx + 1, t.gy, -1)])} className="dio-side-r" />
      <polygon points={pts([a, b, c, d])} className={wet ? 'dio-wet' : 'dio-top'} />
    </g> };
  });
  layout.sites.forEach(({ s, gx, gy }) => {
    const z = layout.zAt(gx, gy), c = iso(gx + 0.5, gy + 0.5, z), gr = ground(s.id), people = world.people.filter(p => p.diedAt === undefined && p.siteId === s.id);
    items.push({ depth: gx + gy + 1.01, key: s.id, el: <g key={s.id}>
      <g role="button" tabIndex={0} aria-label={`Ground at ${label(s.name)}`} className="dio-click" onClick={() => gr && onRecord(gr.id)} onKeyDown={e => e.key === 'Enter' && gr && onRecord(gr.id)}>
        <ellipse cx={c.x} cy={c.y + 12} rx={34} ry={12} className="dio-hearth" /><ellipse cx={c.x} cy={c.y + 14} rx={18} ry={5} className="dio-hearth-core" />
      </g>
      <text x={c.x} y={c.y - 70} textAnchor="middle" className="native-map-label">{label(s.name)}</text>
      {people.map((p, i) => { const q = { x: c.x + (i - (people.length - 1) / 2) * 22, y: c.y - 8 - (i % 2) * 6 }, on = p.id === personId;
        return <g key={p.id} role="button" tabIndex={0} aria-label={label(p.name)} className="dio-click" onClick={() => onPerson(p.id)} onKeyDown={e => e.key === 'Enter' && onPerson(p.id)}>
          <title>{label(p.name)}</title>
          <ellipse cx={q.x} cy={q.y} rx={7} ry={3} className="dio-shadow" />
          <path d={`M${q.x - 6} ${q.y} Q${q.x} ${q.y - 34} ${q.x + 6} ${q.y} Z`} className={on ? 'dio-person dio-on' : 'dio-person'} />
          <circle cx={q.x} cy={q.y - 30} r={4} className={on ? 'dio-person dio-on' : 'dio-person'} />
        </g>; })}
    </g> });
  });
  const paths = [...layout.counts].map(([k, n]) => {
    const [a, b] = k.split('|').map(id => layout.sites.find(x => x.s.id === id));
    if (!a || !b) return null;
    const p = iso(a.gx + 0.5, a.gy + 0.5, layout.zAt(a.gx, a.gy)), q = iso(b.gx + 0.5, b.gy + 0.5, layout.zAt(b.gx, b.gy));
    return <path key={k} d={`M${p.x} ${p.y} Q${(p.x + q.x) / 2} ${(p.y + q.y) / 2 + 30} ${q.x} ${q.y}`} className="dio-path" style={{ opacity: 0.25 + 0.6 * n / layout.maxPath }} />;
  });
  // Exposed strata under the slab: bedrock by mineral chemistry, mantle by energy driver.
  const L = iso(0, N, -1), F = iso(N, N, -1), R = iso(N, 0, -1), band = (dz: number, cls: string, key: string) =>
    <polygon key={key} points={pts([L, F, R, { x: R.x, y: R.y + dz }, { x: F.x, y: F.y + dz }, { x: L.x, y: L.y + dz }])} className={cls} />;
  const sorted = items.sort((a, b) => a.depth - b.depth);
  return <svg viewBox="80 60 840 640" role="img" aria-label="Isometric diorama of the inhabited land" data-mineral={pav.mineralPrecipitation} data-energy={pav.energyFlux}>
    {band(150, 'dio-mantle', 'mantle')}{band(90, 'dio-bedrock', 'bed')}{band(40, 'dio-soil', 'soil')}
    {pav.energyFlux === 'low-geothermal' || pav.energyFlux === 'chaotic-flaring' ? [0.2, 0.5, 0.8].map(f => <path key={f} d={`M${L.x + (F.x - L.x) * f} ${L.y + (F.y - L.y) * f + 140} l6 -40 l-8 -30 l5 -25`} className="dio-vent" />) : null}
    {sorted.filter(i => i.key.startsWith('t')).map(i => i.el)}
    {paths}
    {sorted.filter(i => !i.key.startsWith('t')).map(i => i.el)}
  </svg>;
}
