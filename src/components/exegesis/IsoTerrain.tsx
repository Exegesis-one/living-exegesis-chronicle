import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';

/** The world's tile map (scripts/bake-worlds.ts, ALL=1 writes /worlds/map-<seed>.json), drawn isometrically. Read-only: nothing here is evidence, it is a view of the baked ground. */
interface Snap { w: number; h: number; seaLevel: number; covers: string[]; layers: string[]; height: number[]; cover: number[]; river: number[]; cliff: number[]; strata: number[]; sea: number[]; wet: number[]; temp: number[]; rain: number[];
  sites: { id: string; tx: number; ty: number; name?: string }[]; people: { id: string; site: string; tx: number; ty: number }[] }
const COL: Record<string, [number, number, number]> = { sea: [40, 84, 140], ice: [235, 240, 245], tundra: [150, 160, 140], boreal: [40, 90, 70], forest: [50, 120, 55], grass: [130, 170, 70], steppe: [180, 170, 95], shrub: [150, 140, 80], savanna: [190, 170, 70], rainforest: [15, 90, 40], desert: [220, 195, 130], saltflat: [235, 230, 220], rock: [120, 115, 110], alpine: [190, 190, 200], wetland: [70, 130, 150], barrens: [70, 60, 60] };
const shade = (c: [number, number, number], k: number) => `rgb(${Math.min(255, c[0] * k) | 0},${Math.min(255, c[1] * k) | 0},${Math.min(255, c[2] * k) | 0})`;

export function useWorldMap(seed: number) {
  const [map, setMap] = useState<Snap | null>(null);
  useEffect(() => { let live = true; fetch(`/worlds/map-${seed}.json`).then(r => r.ok ? r.json() : null).then(j => { if (live) setMap(j as Snap | null); }).catch(() => {}); return () => { live = false; }; }, [seed]);
  return map;
}

export function IsoTerrain({ map }: { map: Snap }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [view, setView] = useState({ rot: 0, zoom: 1, ox: 0, oy: 0 }), [tip, setTip] = useState('');
  const drag = useRef<{ x: number; y: number } | null>(null);
  const n = map.w, TW = 14, TH = 7, Z = 110;
  // Zoom 1 fits the whole map in the canvas; the base of the map's diamond sits so the tallest ground is just inside the top.
  const frame = (W: number, H: number, zoom: number) => { const fit = Math.min(W / (n * TW * 1.04), H / ((n * TH + Z) * 1.04)), k = fit * zoom; return { k, top: (H - (n * TH + Z) * k) / 2 + Z * k }; };
  // Rotating by quarter turns changes which tile is drawn where; (i, j) are screen-grid coordinates, (x, y) the map's.
  const toMap = (i: number, j: number, rot: number): [number, number] => rot === 0 ? [i, j] : rot === 1 ? [j, n - 1 - i] : rot === 2 ? [n - 1 - i, n - 1 - j] : [n - 1 - j, i];
  const toGrid = (x: number, y: number, rot: number): [number, number] => rot === 0 ? [x, y] : rot === 1 ? [n - 1 - y, x] : rot === 2 ? [n - 1 - x, n - 1 - y] : [y, n - 1 - x];
  useEffect(() => {
    const cv = ref.current; if (!cv) return; const ctx = cv.getContext('2d'); if (!ctx) return;
    const dpr = window.devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#12161e'; ctx.fillRect(0, 0, W, H);
    const { k, top } = frame(W, H, view.zoom), px = (i: number, j: number, z: number): [number, number] => [W / 2 + view.ox + (i - j) * TW / 2 * k, top + view.oy + ((i + j) * TH / 2 - z) * k];
    const ground = (idx: number) => map.sea[idx] ? 0.1 * Z : map.height[idx]! * Z;
    for (let s = 0; s < 2 * n - 1; s++) for (let j = 0; j < n; j++) {
      const i = s - j; if (i < 0 || i >= n) continue;
      const [mx, my] = toMap(i, j, view.rot), idx = my * n + mx, z = ground(idx), c = COL[map.covers[map.cover[idx]!]!] ?? [90, 90, 90], lit = 0.78 + 0.45 * map.height[idx]!;
      const [x, y] = px(i, j, z), [, yb] = px(i, j, 0), hw = TW / 2 * k, hh = TH / 2 * k;
      ctx.fillStyle = shade(c, lit * 0.55); ctx.beginPath(); ctx.moveTo(x - hw, y + hh); ctx.lineTo(x, y + 2 * hh); ctx.lineTo(x, yb + 2 * hh); ctx.lineTo(x - hw, yb + hh); ctx.fill();
      ctx.fillStyle = shade(c, lit * 0.72); ctx.beginPath(); ctx.moveTo(x + hw, y + hh); ctx.lineTo(x, y + 2 * hh); ctx.lineTo(x, yb + 2 * hh); ctx.lineTo(x + hw, yb + hh); ctx.fill();
      ctx.fillStyle = map.river[idx] && !map.sea[idx] ? shade([70, 130, 200], 1) : shade(c, lit); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + hw, y + hh); ctx.lineTo(x, y + 2 * hh); ctx.lineTo(x - hw, y + hh); ctx.fill();
      if (map.cliff[idx] && !map.sea[idx]) { ctx.strokeStyle = 'rgba(20,20,24,.55)'; ctx.lineWidth = 1; ctx.stroke(); }
    }
    const mark = (tx: number, ty: number, r: number, fill: string) => { const [i, j] = toGrid(tx, ty, view.rot), [x, y] = px(i, j, ground(ty * n + tx) + 6), h = TH / 2 * k; ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(x, y + h, r * k, 0, 7); ctx.fill(); };
    for (const s of map.sites) mark(s.tx, s.ty, 4.5, '#f05a4a');
    for (const p of map.people) mark(p.tx, p.ty, 2, '#ffe35a');
  }, [map, view]);
  const pick = (e: React.MouseEvent) => {
    const cv = ref.current; if (!cv) return; const r = cv.getBoundingClientRect(), W = r.width, H = r.height, { k, top } = frame(W, H, view.zoom);
    const sx = e.clientX - r.left - W / 2 - view.ox, sy = e.clientY - r.top - top - view.oy; let best = '', bd = 1e9;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const [mx, my] = toMap(i, j, view.rot), idx = my * n + mx, z = map.sea[idx] ? 0.1 * Z : map.height[idx]! * Z, x = (i - j) * TW / 2 * k, y = ((i + j) * TH / 2 - z) * k + TH / 2 * k, d = (x - sx) ** 2 + (y - sy) ** 2 * 4;
      if (d < bd) { bd = d; best = `${map.covers[map.cover[idx]!]}${map.river[idx] && !map.sea[idx] ? ' · river' : ''}${map.cliff[idx] ? ' · cliff' : ''} · ${map.layers[map.strata[idx]!] ?? ''} · height ${(map.height[idx]! * 100) | 0}`; } }
    setTip(best);
  };
  return <div className="w-full">
    <canvas ref={ref} aria-label="Isometric terrain" className="h-[34rem] w-full touch-none cursor-grab rounded border border-ink bg-[#12161e]"
      onPointerDown={e => { drag.current = { x: e.clientX, y: e.clientY }; (e.target as HTMLElement).setPointerCapture(e.pointerId); }}
      onPointerMove={e => { if (drag.current) { const d = drag.current; drag.current = { x: e.clientX, y: e.clientY }; setView(v => ({ ...v, ox: v.ox + e.clientX - d.x, oy: v.oy + e.clientY - d.y })); } else pick(e); }}
      onPointerUp={() => { drag.current = null; }}
      onWheel={e => setView(v => ({ ...v, zoom: Math.min(6, Math.max(0.6, v.zoom * (e.deltaY < 0 ? 1.1 : 0.9))) }))} />
    <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
      <Button variant="ghost" onClick={() => setView(v => ({ ...v, rot: (v.rot + 3) % 4 }))}>Turn left</Button>
      <Button variant="ghost" onClick={() => setView(v => ({ ...v, rot: (v.rot + 1) % 4 }))}>Turn right</Button>
      <Button variant="ghost" onClick={() => setView({ rot: 0, zoom: 1, ox: 0, oy: 0 })}>Reset</Button>
      <span className="min-w-0 truncate opacity-80">{tip}</span>
    </div>
  </div>;
}
