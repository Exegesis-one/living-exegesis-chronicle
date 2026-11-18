import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { describeShelter } from '@/lib/native-shelter';
import { COL, SPR, drawPlaces, shade, type TerrainProps } from './IsoTerrain';

/** The world's tile map wrapped on a sphere (columns are longitude, rows latitude) and turned by hand. Read-only: a view of the baked ground.
 * One finger turns the globe, two fingers pinch to zoom, the wheel zooms; the people and shelters stand on it as they do on the flat view. */
interface View { yaw: number; pitch: number; zoom: number }
const TAU = Math.PI * 2, HEIGHT = 0.07;

export function GlobeTerrain({ map, world, personId, onPerson, stands, folk }: TerrainProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [view, setView] = useState<View>({ yaw: 0, pitch: 0.35, zoom: 1 }), [tip, setTip] = useState('');
  const pointers = useRef(new Map<number, { x: number; y: number }>()), pinch = useRef(0), moved = useRef(0);
  const n = map.w, m = map.h;

  // A tile corner (cx, cy in tile units) on the unit sphere, raised by the ground's height, turned by the view.
  const point = (cx: number, cy: number, rad: number, v: View): [number, number, number] => {
    const lon = (cx / n) * TAU - Math.PI, lat = Math.PI / 2 - (cy / m) * Math.PI, cl = Math.cos(lat);
    const x0 = cl * Math.sin(lon - v.yaw), y0 = Math.sin(lat), z0 = cl * Math.cos(lon - v.yaw);
    const cp = Math.cos(v.pitch), sp = Math.sin(v.pitch);
    return [rad * x0, rad * (y0 * cp - z0 * sp), rad * (y0 * sp + z0 * cp)];
  };
  const radiusAt = (idx: number) => 1 + (map.sea[idx] ? 0.004 : 0.012 + map.height[idx]! * HEIGHT);
  const geometry = (W: number, H: number, v: View) => { const R = Math.min(W, H) * 0.46 * v.zoom; return { R, cx: W / 2, cy: H / 2 }; };

  useEffect(() => {
    const cv = ref.current; if (!cv) return; const ctx = cv.getContext('2d'); if (!ctx) return;
    const dpr = window.devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#0c0f16'; ctx.fillRect(0, 0, W, H);
    const { R, cx, cy } = geometry(W, H, view), P = (x: number, y: number, z: number): [number, number] => [cx + x * R, cy - y * R];
    // The sea-level ball, so the globe has a body wherever the ground is thin.
    ctx.fillStyle = shade(COL['sea'] ?? [40, 84, 140], 0.55); ctx.beginPath(); ctx.arc(cx, cy, R * 1.004, 0, 7); ctx.fill();
    const tiles: { z: number; i: number }[] = [];
    for (let ty = 0; ty < m; ty++) for (let tx = 0; tx < n; tx++) { const i = ty * n + tx, c = point(tx + 0.5, ty + 0.5, 1, view); if (c[2] > -0.05) tiles.push({ z: c[2], i }); }
    tiles.sort((a, b) => a.z - b.z);
    for (const { i } of tiles) {
      const tx = i % n, ty = (i / n) | 0, r = radiusAt(i), c = COL[map.covers[map.cover[i]!]!] ?? [90, 90, 90];
      const a = point(tx, ty, r, view), b = point(tx + 1, ty, r, view), d = point(tx + 1, ty + 1, r, view), e = point(tx, ty + 1, r, view), mid = point(tx + 0.5, ty + 0.5, 1, view);
      const lit = 0.55 + 0.65 * Math.max(0, mid[2]) * (0.8 + 0.4 * map.height[i]!);
      ctx.fillStyle = map.river[i] && !map.sea[i] ? shade([70, 130, 200], lit) : shade(c, lit);
      ctx.beginPath(); const [x1, y1] = P(...a), [x2, y2] = P(...b), [x3, y3] = P(...d), [x4, y4] = P(...e);
      ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4); ctx.fill();
      // Seams between neighbouring tiles are closed by stroking in the fill colour.
      ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 0.6; ctx.stroke();
      if (map.cliff[i] && !map.sea[i]) { ctx.strokeStyle = 'rgba(20,20,24,.5)'; ctx.stroke(); }
    }
    // Places and people: only those on the near side, standing upright on the ground at their tile.
    const base = (tx: number, ty: number): [number, number] => { const p = point(tx + 0.5, ty + 0.5, radiusAt(ty * n + tx), view); return P(...p); };
    const near = (q: { tx: number; ty: number }) => point(q.tx + 0.5, q.ty + 0.5, 1, view)[2] > 0.08;
    const tilePx = R * TAU / n; // one tile at the middle of the globe
    drawPlaces(ctx, stands.filter(x => near(x.shelter)), folk.filter(near), personId, base, tilePx / 14, (tx, ty) => point(tx + 0.5, ty + 0.5, 1, view)[2]);
  }, [map, view, world, stands, folk, personId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Turn the globe to face the people, close enough to read them.
  const faceFolk = () => {
    const pts = [...folk, ...stands.map(x => x.shelter)]; if (!pts.length) { setView({ yaw: 0, pitch: 0.35, zoom: 1 }); return; }
    // Average on the sphere so a settlement straddling the seam still lands in the right place.
    let sx = 0, sy = 0, sz = 0; for (const q of pts) { const lon = ((q.tx + 0.5) / n) * TAU - Math.PI, lat = Math.PI / 2 - ((q.ty + 0.5) / m) * Math.PI; sx += Math.cos(lat) * Math.sin(lon); sy += Math.sin(lat); sz += Math.cos(lat) * Math.cos(lon); }
    setView({ yaw: Math.atan2(sx, sz), pitch: Math.atan2(sy, Math.hypot(sx, sz)), zoom: 3.5 });
  };
  const focused = useRef('');
  useEffect(() => { if (world && folk.length && focused.current !== `${map.w}`) { focused.current = `${map.w}`; faceFolk(); } }, [world, folk.length, map]); // eslint-disable-line react-hooks/exhaustive-deps

  const tap = (e: React.PointerEvent) => {
    const cv = ref.current; if (!cv || !world) return; const r = cv.getBoundingClientRect(), { R, cx, cy } = geometry(r.width, r.height, view), sx = e.clientX - r.left, sy = e.clientY - r.top, u = (R * TAU / n / 14) * SPR;
    const spot = (tx: number, ty: number): [number, number] => { const p = point(tx + 0.5, ty + 0.5, radiusAt(ty * n + tx), view); return [cx + p[0] * R, cy - p[1] * R]; };
    const seen = new Map<string, number>(); let bestP = '', bd = 18 ** 2;
    for (const q of folk) { if (point(q.tx + 0.5, q.ty + 0.5, 1, view)[2] < 0.08) continue; const key = `${q.tx}:${q.ty}`, c = seen.get(key) ?? 0; seen.set(key, c + 1); const [x0, y0] = spot(q.tx, q.ty), x = x0 + (c % 4 - 1.5) * 3 * u, y = y0 + 2.2 * u + Math.floor(c / 4) * 2.4 * u - 2.6 * u, d = (x - sx) ** 2 + (y - sy) ** 2; if (d < bd) { bd = d; bestP = q.id; } }
    if (bestP) { onPerson?.(bestP); const q = folk.find(x => x.id === bestP); setTip(`${q?.name ?? ''}${q?.home ? ` · lives in a ${describeShelter(q.home)}` : ''}`); return; }
    let best: (typeof stands)[number] | undefined, bs = 22 ** 2; for (const st of stands) { if (point(st.shelter.tx + 0.5, st.shelter.ty + 0.5, 1, view)[2] < 0.08) continue; const [x, y] = spot(st.shelter.tx, st.shelter.ty), d = (x - sx) ** 2 + (y - 4 * u - sy) ** 2; if (d < bs) { bs = d; best = st; } }
    if (best) { const live = folk.filter(q => q.home?.id === best!.shelter.id).map(q => q.name); setTip(`${describeShelter({ ...best.shelter, features: best.features })} · since ${best.shelter.since}${live.length ? ` · ${live.join(', ')}` : ''}`); }
  };

  const dist = () => { const [a, b] = [...pointers.current.values()]; return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0; };
  return <div className="w-full">
    <canvas ref={ref} aria-label="Globe" className="h-[34rem] w-full touch-none cursor-grab rounded border border-ink bg-[#0c0f16]"
      onPointerDown={e => { (e.target as HTMLElement).setPointerCapture(e.pointerId); pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved.current = 0; pinch.current = dist(); }}
      onPointerMove={e => {
        const last = pointers.current.get(e.pointerId); if (!last) return;
        pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); const cv = ref.current; if (!cv) return;
        if (pointers.current.size >= 2) { const d = dist(); if (pinch.current > 0 && d > 0) { const f = d / pinch.current; setView(v => ({ ...v, zoom: Math.min(30, Math.max(0.7, v.zoom * f)) })); } pinch.current = d; moved.current += 99; return; }
        const { R } = geometry(cv.clientWidth, cv.clientHeight, view), dx = e.clientX - last.x, dy = e.clientY - last.y; moved.current += Math.abs(dx) + Math.abs(dy);
        // Dragging moves the surface under the finger: the grab point follows it.
        setView(v => ({ ...v, yaw: v.yaw - dx / R / Math.max(0.2, Math.cos(v.pitch)), pitch: Math.max(-1.45, Math.min(1.45, v.pitch + dy / R)) }));
      }}
      onPointerUp={e => { const was = pointers.current.size; pointers.current.delete(e.pointerId); pinch.current = 0; if (was === 1 && moved.current < 6) tap(e); }}
      onPointerCancel={e => { pointers.current.delete(e.pointerId); pinch.current = 0; }}
      onWheel={e => setView(v => ({ ...v, zoom: Math.min(30, Math.max(0.7, v.zoom * (e.deltaY < 0 ? 1.12 : 0.89))) }))} />
    <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
      <Button variant="ghost" onClick={() => setView({ yaw: view.yaw, pitch: 0.35, zoom: 1 })}>Whole globe</Button>
      {world && <Button variant="ghost" onClick={faceFolk}>People</Button>}
      <span className="min-w-0 truncate opacity-80">{tip || 'Drag to turn · pinch to zoom'}</span>
    </div>
  </div>;
}
