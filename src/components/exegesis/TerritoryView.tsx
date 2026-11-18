import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { describeShelter } from '@/lib/native-shelter';
import { territoryOf, type Territory } from '@/lib/native-territory';
import { createTerritoryGL, shadeTerritory, ZV, type Cam } from '@/lib/territory-gl';
import { COL, drawPlaces, type Folk, type Stand, type Snap } from './IsoTerrain';
import { TerritoryRay } from './TerritoryRay';
import type { NativeCivilization } from '@/lib/native-civilization';

/** One territory seen from the ground up: made when you arrive (native-territory.ts, in a worker), drawn as a 3D mesh on the graphics card (territory-gl.ts) with the people and shelters standing on it.
 * One finger turns the view round the place, up and down tilts it, pinch or wheel moves in and out. Without WebGL the older CPU view (TerritoryRay) is used. */
interface Props { map: Snap; world?: NativeCivilization; tx: number; ty: number; stands: Stand[]; folk: Folk[]; personId?: string; onPerson?: (id: string) => void; onBack: () => void }

export function TerritoryView(p: Props) {
  const ok = useMemo(() => { try { return !!document.createElement('canvas').getContext('webgl'); } catch { return false; } }, []);
  return ok ? <TerritoryGL {...p} /> : <TerritoryRay {...p} />;
}

function TerritoryGL({ map, world, tx, ty, stands, folk, personId, onPerson, onBack }: Props) {
  const glRef = useRef<HTMLCanvasElement>(null), overlay = useRef<HTMLCanvasElement>(null), renderer = useRef<ReturnType<typeof createTerritoryGL>>(null);
  const [t, setT] = useState<Territory | null>(null), [cam, setCam] = useState<Cam>({ yaw: 0.6, tilt: 0.62, dist: 210 }), [tip, setTip] = useState(''), [busy, setBusy] = useState(true), [size, setSize] = useState(0);
  const seed = world?.descent.seed ?? 0, pointers = useRef(new Map<number, { x: number; y: number }>()), pinch = useRef(0), moved = useRef(0), shapes = useRef<{ id: string; x: number; y: number }[]>([]);

  // The ground to make: wide enough to hold the people who live round the place that was chosen (they spread over several coarse tiles), centred on them.
  const frame = useMemo(() => {
    let x0 = tx, x1 = tx, y0 = ty, y1 = ty; const near = (a: { tx: number; ty: number }) => Math.abs(a.tx - tx) <= 7 && Math.abs(a.ty - ty) <= 7;
    for (const q of folk) if (near(q)) { x0 = Math.min(x0, q.tx); x1 = Math.max(x1, q.tx); y0 = Math.min(y0, q.ty); y1 = Math.max(y1, q.ty); }
    for (const q of stands) if (near(q.shelter)) { x0 = Math.min(x0, q.shelter.tx); x1 = Math.max(x1, q.shelter.tx); y0 = Math.min(y0, q.shelter.ty); y1 = Math.max(y1, q.shelter.ty); }
    return { cx: Math.round((x0 + x1) / 2), cy: Math.round((y0 + y1) / 2), span: Math.max(4, Math.min(10, Math.max(x1 - x0, y1 - y0) + 3)) };
  }, [tx, ty]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    let live = true; setBusy(true); setT(null);
    const coarse = { w: map.w, h: map.h, seaLevel: map.seaLevel, covers: map.covers, layers: map.layers, height: map.height, cover: map.cover, river: map.river, cliff: map.cliff, strata: map.strata, sea: map.sea, temp: (map as unknown as { temp: number[] }).temp, rain: (map as unknown as { rain: number[] }).rain };
    const done = (x: Territory) => { if (live) { setT(x); setBusy(false); } };
    if (typeof Worker === 'undefined') { setTimeout(() => done(territoryOf(coarse, seed, frame.cx, frame.cy, { n: 256, span: frame.span })), 0); return () => { live = false; }; }
    let w: Worker; try { w = new Worker(new URL('../../lib/territory-worker.ts', import.meta.url), { type: 'module' }); } catch { setTimeout(() => done(territoryOf(coarse, seed, frame.cx, frame.cy, { n: 256, span: frame.span })), 0); return () => { live = false; }; }
    w.onmessage = (e: MessageEvent<{ t: Territory }>) => { done(e.data.t); w.terminate(); };
    w.onerror = () => { w.terminate(); setTimeout(() => done(territoryOf(coarse, seed, frame.cx, frame.cy, { n: 256, span: frame.span })), 0); };
    w.postMessage({ id: 1, coarse, seed, cx: frame.cx, cy: frame.cy, span: frame.span, n: 256 });
    return () => { live = false; w.terminate(); };
  }, [map, seed, frame]);

  // Size the canvases to the box, now and when it changes.
  useEffect(() => { const el = glRef.current; if (!el) return; const ro = new ResizeObserver(() => setSize(el.clientWidth * 1000 + el.clientHeight)); ro.observe(el); setSize(el.clientWidth * 1000 + el.clientHeight); return () => ro.disconnect(); }, []);

  // The mesh and its colours, once per territory.
  useEffect(() => {
    const cv = glRef.current; if (!cv || !t) return; if (!renderer.current) renderer.current = createTerritoryGL(cv); renderer.current?.load(t, shadeTerritory(t, COL));
    setCam(c => ({ ...c })); // draw it
  }, [t]);

  useEffect(() => {
    const cv = glRef.current, ov = overlay.current, R = renderer.current; if (!cv || !ov || !t || !R) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2), W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    if (ov.width !== Math.round(W * dpr) || ov.height !== Math.round(H * dpr)) { ov.width = Math.round(W * dpr); ov.height = Math.round(H * dpr); }
    const view = R.draw(cam, W, H), ctx = ov.getContext('2d'); if (!view || !ctx) return; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    const n = t.n, ground = (gx: number, gz: number) => Math.max(t.height[Math.max(0, Math.min(n - 1, Math.round(gz))) * n + Math.max(0, Math.min(n - 1, Math.round(gx)))]!, t.seaLevel) * ZV;
    const at = (a: { tx: number; ty: number }) => { const gx = (a.tx + 0.5 - t.x0) * t.S, gz = (a.ty + 0.5 - t.y0) * t.S; return gx < 1 || gz < 1 || gx >= n - 1 || gz >= n - 1 ? null : { gx, gz }; };
    const keep = (a: { tx: number; ty: number }) => { const g = at(a); return !!g && view.visible(g.gx, g.gz); };
    const base = (x: number, y: number): [number, number] => { const g = at({ tx: x, ty: y }); const q = g && view.project(g.gx, ground(g.gx, g.gz), g.gz); return q ? [q[0], q[1]] : [-99, -99]; };
    const depth = (x: number, y: number) => { const g = at({ tx: x, ty: y }); const q = g && view.project(g.gx, ground(g.gx, g.gz), g.gz); return q ? -q[2] : 0; };
    const k = Math.max(0.2, 0.8 * (W / 1100) * (200 / view.eyeDist));
    const mine = folk.filter(keep); shapes.current = mine.map(q => { const b = base(q.tx, q.ty); return { id: q.id, x: b[0], y: b[1] }; });
    drawPlaces(ctx, stands.filter(s => keep(s.shelter)), mine, personId, base, k, depth);
  }, [t, cam, stands, folk, personId, size]);

  const dist = () => { const [a, b] = [...pointers.current.values()]; return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0; };
  return <div className="w-full">
    <div className="relative h-[34rem] w-full touch-none cursor-grab overflow-hidden rounded border border-ink bg-[#d6e2f0]"
      onPointerDown={e => { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved.current = 0; pinch.current = dist(); }}
      onPointerMove={e => { const last = pointers.current.get(e.pointerId); if (!last) return; pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pointers.current.size >= 2) { const d = dist(); if (pinch.current > 0 && d > 0) { const f = d / pinch.current; setCam(c => ({ ...c, dist: Math.min(420, Math.max(25, c.dist / f)) })); } pinch.current = d; moved.current += 99; return; }
        const dx = e.clientX - last.x, dy = e.clientY - last.y; moved.current += Math.abs(dx) + Math.abs(dy); setCam(c => ({ ...c, yaw: c.yaw - dx * 0.006, tilt: Math.max(0.04, Math.min(1.45, c.tilt + dy * 0.004)) })); }}
      onPointerUp={e => { const was = pointers.current.size; pointers.current.delete(e.pointerId); pinch.current = 0;
        if (was === 1 && moved.current < 6) { const r = e.currentTarget.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let best = '', bd = 26 ** 2; for (const s of shapes.current) { const d = (s.x - x) ** 2 + (s.y - 6 - y) ** 2; if (d < bd) { bd = d; best = s.id; } }
          if (best) { onPerson?.(best); const q = folk.find(f => f.id === best); setTip(`${q?.name ?? ''}${q?.home ? ` · lives in a ${describeShelter(q.home)}` : ''}`); } } }}
      onPointerCancel={e => { pointers.current.delete(e.pointerId); pinch.current = 0; }}
      onWheel={e => setCam(c => ({ ...c, dist: Math.min(420, Math.max(25, c.dist * (e.deltaY < 0 ? 0.9 : 1.1))) }))}>
      <canvas ref={glRef} aria-label="Territory" className="absolute inset-0 h-full w-full" />
      <canvas ref={overlay} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />
    </div>
    <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
      <Button variant="ghost" onClick={onBack}>Back to the globe</Button>
      <span className="min-w-0 truncate opacity-80">{busy ? 'Making this ground…' : tip || 'Drag to turn · up and down to tilt · pinch to move in and out'}</span>
    </div>
  </div>;
}
